import { Router } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import { db } from '../db/connection';
import { authMiddleware, AuthRequest, requireRole } from '../middleware/auth';
import { sseManager } from '../services/sse';
import { NotificationService } from '../services/notificationService';
import {
  Trip,
  DEMO_ROUTE_POLYLINE,
  calculateHaversineDistance,
  POLICE_NOTICE_DISCLAIMER
} from '@emergency-pass/shared';

const router = Router();

const StartTripSchema = z.object({
  vehicleId: z.string().min(1, 'Vehicle is required'),
  hospitalId: z.string().min(1, 'Destination hospital is required'),
  idempotencyKey: z.string().min(1, 'Idempotency key is required'),
  isDemo: z.boolean().optional().default(false),
  startLatitude: z.number().optional(),
  startLongitude: z.number().optional()
});

const UpdateLocationSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  heading: z.number().optional(),
  speed: z.number().optional(),
  waypointIndex: z.number().int().min(0).optional(),
  etaSeconds: z.number().optional()
});

const CancelTripSchema = z.object({
  reason: z.string().trim().optional()
});

function parseTripRow(row: any): Trip {
  return {
    id: row.id,
    driverId: row.driver_id,
    vehicleId: row.vehicle_id,
    hospitalId: row.hospital_id,
    status: row.status,
    hospitalStatus: row.hospital_status,
    idempotencyKey: row.idempotency_key,
    startLatitude: row.start_latitude,
    startLongitude: row.start_longitude,
    currentLatitude: row.current_latitude,
    currentLongitude: row.current_longitude,
    currentHeading: row.current_heading ?? undefined,
    currentSpeed: row.current_speed ?? undefined,
    destinationLatitude: row.destination_latitude,
    destinationLongitude: row.destination_longitude,
    routePolyline: JSON.parse(row.route_polyline_json),
    currentWaypointIndex: row.current_waypoint_index,
    estimatedEtaSeconds: row.estimated_eta_seconds,
    isDemo: Boolean(row.is_demo),
    lastLocationUpdatedAt: row.last_location_updated_at,
    createdAt: row.created_at,
    endedAt: row.ended_at ?? null,
    cancelReason: row.cancel_reason ?? null
  };
}

// POST /api/trips/start - Start a new emergency trip
router.post('/start', authMiddleware, requireRole('driver'), (req: AuthRequest, res) => {
  const result = StartTripSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({
      error: 'Validation error',
      details: result.error.errors.map(e => e.message)
    });
  }

  const { vehicleId, hospitalId, idempotencyKey, isDemo, startLatitude, startLongitude } = result.data;
  const driverId = req.user!.id;

  // 1. Verify vehicle exists, belongs to driver, and is verified
  const vehicle = db.prepare(`
    SELECT id, user_id, status FROM vehicles WHERE id = ?
  `).get(vehicleId) as any;

  if (!vehicle) {
    return res.status(404).json({ error: 'Vehicle not found' });
  }

  if (vehicle.user_id !== driverId) {
    return res.status(403).json({ error: 'Vehicle does not belong to driver' });
  }

  if (vehicle.status !== 'verified') {
    return res.status(400).json({
      error: `Cannot start trip: vehicle status is '${vehicle.status}'. Vehicle must be verified by admin before starting an emergency trip.`
    });
  }

  // 2. Verify hospital exists
  const hospital = db.prepare(`
    SELECT id, latitude, longitude FROM hospitals WHERE id = ?
  `).get(hospitalId) as any;

  if (!hospital) {
    return res.status(404).json({ error: 'Destination hospital not found' });
  }

  const routePolyline = DEMO_ROUTE_POLYLINE;
  const startLat = startLatitude ?? routePolyline[0][0];
  const startLng = startLongitude ?? routePolyline[0][1];
  const destLat = hospital.latitude;
  const destLng = hospital.longitude;
  const now = new Date().toISOString();
  const tripId = `trip-${crypto.randomUUID()}`;

  // Execute in immediate transaction: check idempotency and ensure only one active trip per driver
  const runTransaction = db.transaction(() => {
    // Check idempotency key first
    const existingByIdempotency = db.prepare(`
      SELECT * FROM trips WHERE idempotency_key = ?
    `).get(idempotencyKey) as any;

    if (existingByIdempotency) {
      return { duplicate: true, trip: parseTripRow(existingByIdempotency) };
    }

    // Check if driver already has an active trip
    const activeTrip = db.prepare(`
      SELECT * FROM trips WHERE driver_id = ? AND status = 'active'
    `).get(driverId) as any;

    if (activeTrip) {
      throw new Error('DRIVER_HAS_ACTIVE_TRIP');
    }

    // Insert new trip
    db.prepare(`
      INSERT INTO trips (
        id, driver_id, vehicle_id, hospital_id, status, hospital_status, idempotency_key,
        start_latitude, start_longitude, current_latitude, current_longitude,
        destination_latitude, destination_longitude, route_polyline_json,
        current_waypoint_index, estimated_eta_seconds, is_demo, last_location_updated_at, created_at
      ) VALUES (?, ?, ?, ?, 'active', 'requested', ?, ?, ?, ?, ?, ?, ?, ?, 0, 720, ?, ?, ?)
    `).run(
      tripId,
      driverId,
      vehicleId,
      hospitalId,
      idempotencyKey,
      startLat,
      startLng,
      startLat,
      startLng,
      destLat,
      destLng,
      JSON.stringify(routePolyline),
      isDemo ? 1 : 0,
      now,
      now
    );

    const createdRow = db.prepare('SELECT * FROM trips WHERE id = ?').get(tripId);
    return { duplicate: false, trip: parseTripRow(createdRow) };
  });

  try {
    const { duplicate, trip } = runTransaction();

    if (duplicate) {
      return res.status(200).json({ trip, message: 'Existing trip returned for idempotency key' });
    }

    // Audit log
    db.prepare(`
      INSERT INTO audit_log (id, actor_id, actor_role, action, target_type, target_id, metadata, timestamp)
      VALUES (?, ?, ?, 'START_TRIP', 'trip', ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      driverId,
      'driver',
      trip.id,
      JSON.stringify({ hospitalId, vehicleId, isDemo }),
      now
    );

    // Step 5: Notify police stations within 3000m
    NotificationService.notifyPoliceOnTripStart(trip);

    // Notify destination hospital
    sseManager.sendToHospital(hospitalId, 'HOSPITAL_TRIP_REQUESTED', trip);
    sseManager.broadcast('TRIP_STARTED', trip);

    // Auto-flag check for 3+ activations in 24 hours
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const activationCount = db.prepare(`
      SELECT count(*) as c FROM trips WHERE driver_id = ? AND created_at >= ?
    `).get(driverId, dayAgo) as any;

    if (activationCount && activationCount.c >= 3) {
      db.prepare(`
        INSERT INTO incidents (id, user_id, trip_id, reason, status, created_at)
        VALUES (?, ?, ?, ?, 'pending', ?)
      `).run(
        `inc-${crypto.randomUUID()}`,
        driverId,
        trip.id,
        `Auto-flag: Driver initiated ${activationCount.c} trip activations in a 24-hour window`,
        now
      );
    }

    return res.status(201).json({ trip, message: 'Emergency trip started successfully' });
  } catch (err: any) {
    if (err.message === 'DRIVER_HAS_ACTIVE_TRIP') {
      return res.status(409).json({ error: 'Driver already has an active emergency trip' });
    }
    return res.status(500).json({ error: 'Failed to start emergency trip', details: err.message });
  }
});

// POST /api/trips/:id/location - Update current vehicle location
router.post('/:id/location', authMiddleware, requireRole('driver'), (req: AuthRequest, res) => {
  const result = UpdateLocationSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({
      error: 'Validation error',
      details: result.error.errors.map(e => e.message)
    });
  }

  const tripRow = db.prepare('SELECT * FROM trips WHERE id = ?').get(req.params.id) as any;
  if (!tripRow) {
    return res.status(404).json({ error: 'Trip not found' });
  }

  if (tripRow.driver_id !== req.user!.id) {
    return res.status(403).json({ error: 'Forbidden: not your trip' });
  }

  // "only active can change, terminal states are final, late location updates are ignored"
  if (tripRow.status !== 'active') {
    return res.status(200).json({
      ignored: true,
      status: tripRow.status,
      message: `Trip is currently in terminal state '${tripRow.status}'. Location update was ignored.`
    });
  }

  const { latitude, longitude, heading, speed, waypointIndex, etaSeconds } = result.data;
  const now = new Date().toISOString();
  const routePolyline = JSON.parse(tripRow.route_polyline_json) as [number, number][];

  // Calculate or use supplied waypoint index and ETA
  const currentIdx = waypointIndex !== undefined ? waypointIndex : tripRow.current_waypoint_index;
  const remainingPoints = Math.max(0, routePolyline.length - 1 - currentIdx);
  const calculatedEta = etaSeconds !== undefined ? etaSeconds : remainingPoints * 25; // 25s per waypoint

  db.prepare(`
    UPDATE trips
    SET current_latitude = ?,
        current_longitude = ?,
        current_heading = ?,
        current_speed = ?,
        current_waypoint_index = ?,
        estimated_eta_seconds = ?,
        last_location_updated_at = ?
    WHERE id = ?
  `).run(
    latitude,
    longitude,
    heading ?? tripRow.current_heading,
    speed ?? tripRow.current_speed,
    currentIdx,
    calculatedEta,
    now,
    tripRow.id
  );

  const updatedTrip = parseTripRow(db.prepare('SELECT * FROM trips WHERE id = ?').get(tripRow.id));

  // Run alert and police notification checks
  NotificationService.updateNotificationsOnLocation(updatedTrip);

  // Broadcast location update
  sseManager.broadcast('TRIP_LOCATION_UPDATED', updatedTrip);

  return res.json({ trip: updatedTrip, ignored: false });
});

// POST /api/trips/:id/cancel - Cancel active trip
router.post('/:id/cancel', authMiddleware, requireRole('driver', 'admin'), (req: AuthRequest, res) => {
  const result = CancelTripSchema.safeParse(req.body);
  const reason = result.success && result.data.reason ? result.data.reason : 'Cancelled by driver';

  const tripRow = db.prepare('SELECT * FROM trips WHERE id = ?').get(req.params.id) as any;
  if (!tripRow) {
    return res.status(404).json({ error: 'Trip not found' });
  }

  if (req.user!.role !== 'admin' && tripRow.driver_id !== req.user!.id) {
    return res.status(403).json({ error: 'Forbidden: not your trip' });
  }

  // "only active can change, terminal states are final"
  if (tripRow.status !== 'active') {
    return res.status(400).json({
      error: `Trip is already in terminal state '${tripRow.status}'`
    });
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE trips
    SET status = 'cancelled',
        ended_at = ?,
        cancel_reason = ?
    WHERE id = ?
  `).run(now, reason, tripRow.id);

  const updatedTrip = parseTripRow(db.prepare('SELECT * FROM trips WHERE id = ?').get(tripRow.id));

  // Step 5: Expire all alerts and police notifications
  NotificationService.expireAllOnTripTerminal(tripRow.id);

  // Audit log
  db.prepare(`
    INSERT INTO audit_log (id, actor_id, actor_role, action, target_type, target_id, metadata, timestamp)
    VALUES (?, ?, ?, 'CANCEL_TRIP', 'trip', ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    req.user!.id,
    req.user!.role,
    tripRow.id,
    JSON.stringify({ reason }),
    now
  );

  sseManager.sendToHospital(tripRow.hospital_id, 'HOSPITAL_TRIP_CANCELLED', updatedTrip);
  sseManager.broadcast('TRIP_CANCELLED', updatedTrip);

  // Auto-flag check for 3+ cancellations in 24 hours
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const cancelCount = db.prepare(`
    SELECT count(*) as c FROM trips WHERE driver_id = ? AND status = 'cancelled' AND ended_at >= ?
  `).get(tripRow.driver_id, dayAgo) as any;

  if (cancelCount && cancelCount.c >= 3) {
    db.prepare(`
      INSERT INTO incidents (id, user_id, trip_id, reason, status, created_at)
      VALUES (?, ?, ?, ?, 'pending', ?)
    `).run(
      `inc-${crypto.randomUUID()}`,
      tripRow.driver_id,
      tripRow.id,
      `Auto-flag: Driver accumulated ${cancelCount.c} cancellations in a 24-hour window`,
      now
    );
  }

  return res.json({ trip: updatedTrip, message: 'Trip successfully cancelled' });
});

// POST /api/trips/:id/complete - Complete active trip
router.post('/:id/complete', authMiddleware, requireRole('driver', 'admin'), (req: AuthRequest, res) => {
  const tripRow = db.prepare('SELECT * FROM trips WHERE id = ?').get(req.params.id) as any;
  if (!tripRow) {
    return res.status(404).json({ error: 'Trip not found' });
  }

  if (req.user!.role !== 'admin' && tripRow.driver_id !== req.user!.id) {
    return res.status(403).json({ error: 'Forbidden: not your trip' });
  }

  if (tripRow.status !== 'active') {
    return res.status(400).json({
      error: `Trip is already in terminal state '${tripRow.status}'`
    });
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE trips
    SET status = 'completed',
        hospital_status = 'arrived',
        ended_at = ?
    WHERE id = ?
  `).run(now, tripRow.id);

  const updatedTrip = parseTripRow(db.prepare('SELECT * FROM trips WHERE id = ?').get(tripRow.id));

  // Expire all alerts and police notifications
  NotificationService.expireAllOnTripTerminal(tripRow.id);

  db.prepare(`
    INSERT INTO audit_log (id, actor_id, actor_role, action, target_type, target_id, metadata, timestamp)
    VALUES (?, ?, ?, 'COMPLETE_TRIP', 'trip', ?, NULL, ?)
  `).run(
    crypto.randomUUID(),
    req.user!.id,
    req.user!.role,
    tripRow.id,
    now
  );

  sseManager.sendToHospital(tripRow.hospital_id, 'HOSPITAL_TRIP_COMPLETED', updatedTrip);
  sseManager.broadcast('TRIP_COMPLETED', updatedTrip);

  return res.json({ trip: updatedTrip, message: 'Trip successfully completed' });
});

// GET /api/trips/active - Get current active trip
router.get('/active', authMiddleware, (req: AuthRequest, res) => {
  let query = 'SELECT * FROM trips WHERE status = ?';
  const params: any[] = ['active'];

  if (req.user!.role === 'driver') {
    query += ' AND driver_id = ?';
    params.push(req.user!.id);
  } else if (req.user!.role === 'hospital') {
    query += ' AND hospital_id = ?';
    params.push(req.user!.hospitalId);
  }

  const row = db.prepare(query).get(...params);
  if (!row) {
    return res.json({ trip: null });
  }

  return res.json({ trip: parseTripRow(row) });
});

// GET /api/trips/history - Get trip history
router.get('/history', authMiddleware, (req: AuthRequest, res) => {
  let rows: any[];
  if (req.user!.role === 'driver') {
    rows = db.prepare(`
      SELECT * FROM trips WHERE driver_id = ? ORDER BY created_at DESC LIMIT 50
    `).all(req.user!.id);
  } else if (req.user!.role === 'hospital') {
    rows = db.prepare(`
      SELECT * FROM trips WHERE hospital_id = ? ORDER BY created_at DESC LIMIT 50
    `).all(req.user!.hospitalId);
  } else {
    rows = db.prepare(`
      SELECT * FROM trips ORDER BY created_at DESC LIMIT 50
    `).all();
  }

  return res.json({ trips: rows.map(parseTripRow) });
});

// GET /api/trips/:id - Get specific trip details
router.get('/:id', authMiddleware, (req, res) => {
  const row = db.prepare('SELECT * FROM trips WHERE id = ?').get(req.params.id);
  if (!row) {
    return res.status(404).json({ error: 'Trip not found' });
  }

  return res.json({ trip: parseTripRow(row) });
});

export default router;
