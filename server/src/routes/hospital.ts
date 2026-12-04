import { Router } from 'express';
import crypto from 'crypto';
import { db } from '../db/connection';
import { authMiddleware, AuthRequest, requireRole } from '../middleware/auth';
import { sseManager } from '../services/sse';
import { NotificationService } from '../services/notificationService';

const router = Router();

// GET /api/hospital/trips - Hospital sees only trips assigned to its own hospital
router.get('/trips', authMiddleware, requireRole('hospital', 'admin'), (req: AuthRequest, res) => {
  const hospitalId = req.user!.role === 'admin' && req.query.hospitalId ? (req.query.hospitalId as string) : req.user!.hospitalId;

  if (!hospitalId && req.user!.role !== 'admin') {
    return res.status(403).json({ error: 'Hospital user is not linked to any hospital' });
  }

  let query = `
    SELECT t.*, v.license_plate as vehiclePlate, v.model as vehicleModel, v.color as vehicleColor,
           u.full_name as driverName, u.phone as driverPhone
    FROM trips t
    JOIN vehicles v ON t.vehicle_id = v.id
    JOIN users u ON t.driver_id = u.id
  `;
  const params: any[] = [];

  if (hospitalId) {
    query += ' WHERE t.hospital_id = ?';
    params.push(hospitalId);
  }
  query += ' ORDER BY t.created_at DESC LIMIT 50';

  const rows = db.prepare(query).all(...params) as any[];

  const trips = rows.map(r => ({
    id: r.id,
    driverId: r.driver_id,
    vehicleId: r.vehicle_id,
    hospitalId: r.hospital_id,
    status: r.status,
    hospitalStatus: r.hospital_status,
    idempotencyKey: r.idempotency_key,
    startLatitude: r.start_latitude,
    startLongitude: r.start_longitude,
    currentLatitude: r.current_latitude,
    currentLongitude: r.current_longitude,
    destinationLatitude: r.destination_latitude,
    destinationLongitude: r.destination_longitude,
    routePolyline: JSON.parse(r.route_polyline_json),
    currentWaypointIndex: r.current_waypoint_index,
    estimatedEtaSeconds: r.estimated_eta_seconds,
    isDemo: Boolean(r.is_demo),
    lastLocationUpdatedAt: r.last_location_updated_at,
    createdAt: r.created_at,
    endedAt: r.ended_at,
    vehicle: {
      licensePlate: r.vehiclePlate,
      model: r.vehicleModel,
      color: r.vehicleColor
    },
    driver: {
      name: r.driverName,
      phone: r.driverPhone
    }
  }));

  return res.json({ trips });
});

// POST /api/hospital/trips/:id/acknowledge - Hospital acknowledges incoming emergency
router.post('/trips/:id/acknowledge', authMiddleware, requireRole('hospital', 'admin'), (req: AuthRequest, res) => {
  const trip = db.prepare('SELECT * FROM trips WHERE id = ?').get(req.params.id) as any;
  if (!trip) {
    return res.status(404).json({ error: 'Trip not found' });
  }

  // Scoping check
  if (req.user!.role === 'hospital' && trip.hospital_id !== req.user!.hospitalId) {
    return res.status(403).json({ error: 'Forbidden: Cannot access another hospital trips' });
  }

  if (trip.status !== 'active') {
    return res.status(400).json({ error: `Cannot acknowledge trip in state '${trip.status}'` });
  }

  db.prepare(`
    UPDATE trips SET hospital_status = 'acknowledged' WHERE id = ?
  `).run(trip.id);

  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO audit_log (id, actor_id, actor_role, action, target_type, target_id, metadata, timestamp)
    VALUES (?, ?, ?, 'HOSPITAL_ACKNOWLEDGE', 'trip', ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    req.user!.id,
    req.user!.role,
    trip.id,
    JSON.stringify({ hospitalId: trip.hospital_id }),
    now
  );

  sseManager.broadcast('HOSPITAL_ACKNOWLEDGED', { tripId: trip.id, hospitalStatus: 'acknowledged' });

  return res.json({ message: 'Trip acknowledged by hospital', tripId: trip.id, hospitalStatus: 'acknowledged' });
});

// POST /api/hospital/trips/:id/arrive - Hospital marks patient arrived
router.post('/trips/:id/arrive', authMiddleware, requireRole('hospital', 'admin'), (req: AuthRequest, res) => {
  const trip = db.prepare('SELECT * FROM trips WHERE id = ?').get(req.params.id) as any;
  if (!trip) {
    return res.status(404).json({ error: 'Trip not found' });
  }

  // Scoping check
  if (req.user!.role === 'hospital' && trip.hospital_id !== req.user!.hospitalId) {
    return res.status(403).json({ error: 'Forbidden: Cannot access another hospital trips' });
  }

  if (trip.status !== 'active') {
    return res.status(400).json({ error: `Trip is already in terminal state '${trip.status}'` });
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE trips
    SET status = 'completed', hospital_status = 'arrived', ended_at = ?
    WHERE id = ?
  `).run(now, trip.id);

  // Expire all notifications and alerts
  NotificationService.expireAllOnTripTerminal(trip.id);

  db.prepare(`
    INSERT INTO audit_log (id, actor_id, actor_role, action, target_type, target_id, metadata, timestamp)
    VALUES (?, ?, ?, 'HOSPITAL_ARRIVED', 'trip', ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    req.user!.id,
    req.user!.role,
    trip.id,
    JSON.stringify({ hospitalId: trip.hospital_id }),
    now
  );

  sseManager.broadcast('HOSPITAL_ARRIVED', { tripId: trip.id, status: 'completed', hospitalStatus: 'arrived' });

  return res.json({ message: 'Trip marked arrived and completed', tripId: trip.id, hospitalStatus: 'arrived' });
});

export default router;
