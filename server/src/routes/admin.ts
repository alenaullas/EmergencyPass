import { Router } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import { db } from '../db/connection';
import { authMiddleware, AuthRequest, requireRole } from '../middleware/auth';
import { seedDatabase } from '../db/seed';
import { sseManager } from '../services/sse';
import { NotificationService } from '../services/notificationService';
import { DEMO_ROUTE_POLYLINE } from '@emergency-pass/shared';

const router = Router();

// Apply auth and admin requirement across ALL admin routes
router.use(authMiddleware, requireRole('admin'));

// GET /api/admin/vehicles - Vehicles verification queue
router.get('/vehicles', (_req, res) => {
  const rows = db.prepare(`
    SELECT v.*, u.full_name as driverName, u.email as driverEmail, u.phone as driverPhone
    FROM vehicles v
    JOIN users u ON v.user_id = u.id
    ORDER BY v.created_at DESC
  `).all();

  return res.json({ vehicles: rows });
});

// POST /api/admin/vehicles/:id/approve
router.post('/vehicles/:id/approve', (req: AuthRequest, res) => {
  const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(req.params.id) as any;
  if (!vehicle) {
    return res.status(404).json({ error: 'Vehicle not found' });
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE vehicles SET status = 'verified', rejection_reason = NULL, updated_at = ?
    WHERE id = ?
  `).run(now, vehicle.id);

  db.prepare(`
    INSERT INTO audit_log (id, actor_id, actor_role, action, target_type, target_id, metadata, timestamp)
    VALUES (?, ?, 'admin', 'APPROVE_VEHICLE', 'vehicle', ?, ?, ?)
  `).run(
    `aud-${crypto.randomUUID()}`,
    req.user!.id,
    vehicle.id,
    JSON.stringify({ licensePlate: vehicle.license_plate }),
    now
  );

  return res.json({ message: 'Vehicle successfully verified', id: vehicle.id, status: 'verified' });
});

// POST /api/admin/vehicles/:id/reject
const RejectVehicleSchema = z.object({
  reason: z.string().trim().min(3, 'Rejection reason is required')
});

router.post('/vehicles/:id/reject', (req: AuthRequest, res) => {
  const result = RejectVehicleSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: 'Validation error', details: result.error.errors.map(e => e.message) });
  }

  const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(req.params.id) as any;
  if (!vehicle) {
    return res.status(404).json({ error: 'Vehicle not found' });
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE vehicles SET status = 'rejected', rejection_reason = ?, updated_at = ?
    WHERE id = ?
  `).run(result.data.reason, now, vehicle.id);

  db.prepare(`
    INSERT INTO audit_log (id, actor_id, actor_role, action, target_type, target_id, metadata, timestamp)
    VALUES (?, ?, 'admin', 'REJECT_VEHICLE', 'vehicle', ?, ?, ?)
  `).run(
    `aud-${crypto.randomUUID()}`,
    req.user!.id,
    vehicle.id,
    JSON.stringify({ reason: result.data.reason, licensePlate: vehicle.license_plate }),
    now
  );

  return res.json({ message: 'Vehicle rejected', id: vehicle.id, status: 'rejected' });
});

// GET /api/admin/incidents
router.get('/incidents', (_req, res) => {
  const rows = db.prepare(`
    SELECT i.*, u.full_name as userName, u.email as userEmail, u.role as userRole,
           rb.full_name as reviewerName
    FROM incidents i
    JOIN users u ON i.user_id = u.id
    LEFT JOIN users rb ON i.reviewed_by = rb.id
    ORDER BY i.created_at DESC
  `).all();

  return res.json({ incidents: rows });
});

// POST /api/admin/incidents/:id/review
const ReviewIncidentSchema = z.object({
  status: z.enum(['reviewed', 'dismissed']),
  reviewNotes: z.string().trim().min(1, 'Review notes are required')
});

router.post('/incidents/:id/review', (req: AuthRequest, res) => {
  const result = ReviewIncidentSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: 'Validation error', details: result.error.errors.map(e => e.message) });
  }

  const inc = db.prepare('SELECT * FROM incidents WHERE id = ?').get(req.params.id) as any;
  if (!inc) {
    return res.status(404).json({ error: 'Incident not found' });
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE incidents
    SET status = ?, review_notes = ?, reviewed_by = ?, reviewed_at = ?
    WHERE id = ?
  `).run(result.data.status, result.data.reviewNotes, req.user!.id, now, inc.id);

  db.prepare(`
    INSERT INTO audit_log (id, actor_id, actor_role, action, target_type, target_id, metadata, timestamp)
    VALUES (?, ?, 'admin', 'REVIEW_INCIDENT', 'incident', ?, ?, ?)
  `).run(
    `aud-${crypto.randomUUID()}`,
    req.user!.id,
    inc.id,
    JSON.stringify({ status: result.data.status, notes: result.data.reviewNotes }),
    now
  );

  return res.json({ message: 'Incident reviewed successfully', id: inc.id, status: result.data.status });
});

// GET /api/admin/audit-log
router.get('/audit-log', (_req, res) => {
  const rows = db.prepare(`
    SELECT a.*, u.full_name as actorName, u.email as actorEmail
    FROM audit_log a
    LEFT JOIN users u ON a.actor_id = u.id
    ORDER BY a.timestamp DESC LIMIT 100
  `).all();

  return res.json({ auditLogs: rows });
});

// POST /api/admin/demo/start-trip - Start simulated trip
router.post('/demo/start-trip', (req: AuthRequest, res) => {
  const activeTrip = db.prepare(`SELECT id FROM trips WHERE driver_id = 'usr-driver-1' AND status = 'active'`).get();
  if (activeTrip) {
    return res.status(400).json({ error: 'Driver already has an active emergency trip' });
  }

  const tripId = `trip-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const routePolyline = DEMO_ROUTE_POLYLINE;

  db.prepare(`
    INSERT INTO trips (
      id, driver_id, vehicle_id, hospital_id, status, hospital_status, idempotency_key,
      start_latitude, start_longitude, current_latitude, current_longitude,
      destination_latitude, destination_longitude, route_polyline_json,
      current_waypoint_index, estimated_eta_seconds, is_demo, last_location_updated_at, created_at
    ) VALUES (?, 'usr-driver-1', 'veh-001', 'hosp-001', 'active', 'requested', ?, ?, ?, ?, ?, ?, ?, ?, 0, 720, 1, ?, ?)
  `).run(
    tripId,
    `demo-auto-${Date.now()}`,
    routePolyline[0][0],
    routePolyline[0][1],
    routePolyline[0][0],
    routePolyline[0][1],
    8.5241,
    76.9366,
    JSON.stringify(routePolyline),
    now,
    now
  );

  const trip = db.prepare('SELECT * FROM trips WHERE id = ?').get(tripId) as any;
  trip.routePolyline = JSON.parse(trip.route_polyline_json);

  NotificationService.notifyPoliceOnTripStart(trip);
  sseManager.broadcast('TRIP_STARTED', trip);

  db.prepare(`
    INSERT INTO audit_log (id, actor_id, actor_role, action, target_type, target_id, metadata, timestamp)
    VALUES (?, ?, 'admin', 'DEMO_START_TRIP', 'trip', ?, '{"demo": true}', ?)
  `).run(`aud-${crypto.randomUUID()}`, req.user!.id, tripId, now);

  return res.json({ message: 'Simulated demo trip started', tripId });
});

// POST /api/admin/demo/gps-failure - Simulate GPS failure
router.post('/demo/gps-failure', (req: AuthRequest, res) => {
  const now = new Date().toISOString();
  sseManager.broadcast('DEMO_GPS_FAILURE', {
    timestamp: now,
    message: 'DEMO SIMULATION: GPS signal lost on active emergency vehicle'
  });

  db.prepare(`
    INSERT INTO audit_log (id, actor_id, actor_role, action, target_type, target_id, metadata, timestamp)
    VALUES (?, ?, 'admin', 'DEMO_SIMULATE_GPS_FAILURE', 'system', 'gps', '{"demo": true}', ?)
  `).run(`aud-${crypto.randomUUID()}`, req.user!.id, now);

  return res.json({ message: 'GPS failure simulated' });
});

// POST /api/admin/demo/stale-location - Simulate stale location (>30s)
router.post('/demo/stale-location', (req: AuthRequest, res) => {
  const activeTrip = db.prepare(`SELECT id FROM trips WHERE status = 'active' ORDER BY created_at DESC LIMIT 1`).get() as any;
  if (!activeTrip) {
    return res.status(400).json({ error: 'No active trip to mark stale' });
  }

  // Set last_location_updated_at to 45 seconds ago
  const staleTime = new Date(Date.now() - 45 * 1000).toISOString();
  db.prepare(`
    UPDATE trips SET last_location_updated_at = ? WHERE id = ?
  `).run(staleTime, activeTrip.id);

  sseManager.broadcast('DEMO_STALE_LOCATION', {
    tripId: activeTrip.id,
    lastLocationUpdatedAt: staleTime,
    staleSeconds: 45
  });

  return res.json({ message: 'Trip location set to stale (>30s ago)', tripId: activeTrip.id });
});

// POST /api/admin/demo/failed-hospital-notification
router.post('/demo/failed-hospital-notification', (req: AuthRequest, res) => {
  const now = new Date().toISOString();
  sseManager.broadcast('DEMO_HOSPITAL_NOTIF_FAILURE', {
    timestamp: now,
    message: 'DEMO SIMULATION: Notification gateway timeout communicating with hospital'
  });

  db.prepare(`
    INSERT INTO audit_log (id, actor_id, actor_role, action, target_type, target_id, metadata, timestamp)
    VALUES (?, ?, 'admin', 'DEMO_FAILED_HOSPITAL_NOTIF', 'hospital', 'hosp-001', '{"demo": true}', ?)
  `).run(`aud-${crypto.randomUUID()}`, req.user!.id, now);

  return res.json({ message: 'Simulated hospital notification failure recorded' });
});

// POST /api/admin/demo/failed-police-notification
router.post('/demo/failed-police-notification', (req: AuthRequest, res) => {
  const now = new Date().toISOString();
  sseManager.broadcast('DEMO_POLICE_NOTIF_FAILURE', {
    timestamp: now,
    message: 'DEMO SIMULATION: Police station dispatch acknowledgment timeout'
  });

  db.prepare(`
    INSERT INTO audit_log (id, actor_id, actor_role, action, target_type, target_id, metadata, timestamp)
    VALUES (?, ?, 'admin', 'DEMO_FAILED_POLICE_NOTIF', 'police', 'ps-001', '{"demo": true}', ?)
  `).run(`aud-${crypto.randomUUID()}`, req.user!.id, now);

  return res.json({ message: 'Simulated police notification failure recorded' });
});

// POST /api/admin/demo/reset - Reset database to initial seed
router.post('/demo/reset', (req: AuthRequest, res) => {
  if (req.body.confirm !== true) {
    return res.status(400).json({ error: 'Reset requires explicit confirmation: { confirm: true }' });
  }

  // Clear tables
  db.exec(`
    DELETE FROM audit_log;
    DELETE FROM incidents;
    DELETE FROM alerts;
    DELETE FROM police_notifications;
    DELETE FROM trips;
    DELETE FROM vehicles;
    DELETE FROM users;
    DELETE FROM police_stations;
    DELETE FROM hospitals;
  `);

  // Re-seed
  seedDatabase();

  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO audit_log (id, actor_id, actor_role, action, target_type, target_id, metadata, timestamp)
    VALUES (?, ?, 'admin', 'DEMO_RESET_DATABASE', 'system', 'emergency_pass', '{"demo": true}', ?)
  `).run(`aud-${crypto.randomUUID()}`, req.user!.id, now);

  sseManager.broadcast('DEMO_DATABASE_RESET', { timestamp: now });

  return res.json({ message: 'Database reset to default seed state' });
});

export default router;
