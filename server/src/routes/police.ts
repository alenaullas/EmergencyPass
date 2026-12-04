import { Router } from 'express';
import crypto from 'crypto';
import { db } from '../db/connection';
import { authMiddleware, AuthRequest, requireRole } from '../middleware/auth';
import { sseManager } from '../services/sse';
import { PoliceNotification, POLICE_NOTICE_DISCLAIMER } from '@emergency-pass/shared';

const router = Router();

// GET /api/police/notifications - Get notifications for the logged-in officer's station
router.get('/notifications', authMiddleware, requireRole('police', 'admin'), (req: AuthRequest, res) => {
  const stationId = req.user!.role === 'admin' && req.query.stationId ? (req.query.stationId as string) : req.user!.policeStationId;

  if (!stationId && req.user!.role !== 'admin') {
    return res.status(403).json({ error: 'Officer is not linked to any police station' });
  }

  let query = `
    SELECT pn.id, pn.trip_id as tripId, pn.police_station_id as policeStationId, pn.status,
           pn.distance_to_route_meters as distanceToRouteMeters, pn.disclaimer,
           pn.created_at as createdAt, pn.expires_at as expiresAt,
           pn.acknowledged_at as acknowledgedAt, pn.cleared_at as clearedAt,
           t.current_latitude as tripLat, t.current_longitude as tripLng, t.estimated_eta_seconds as tripEta,
           t.status as tripStatus, t.is_demo as isDemo, t.route_polyline_json as routeJson,
           t.last_location_updated_at as lastLocationUpdatedAt,
           v.license_plate as vehiclePlate, v.model as vehicleModel, v.color as vehicleColor,
           ps.name as stationName
    FROM police_notifications pn
    JOIN trips t ON pn.trip_id = t.id
    JOIN vehicles v ON t.vehicle_id = v.id
    JOIN police_stations ps ON pn.police_station_id = ps.id
  `;

  const params: any[] = [];
  if (stationId) {
    query += ' WHERE pn.police_station_id = ?';
    params.push(stationId);
  }
  query += ' ORDER BY pn.created_at DESC LIMIT 50';

  const rows = db.prepare(query).all(...params) as any[];

  const notifications: PoliceNotification[] = rows.map(r => ({
    id: r.id,
    tripId: r.tripId,
    policeStationId: r.policeStationId,
    status: r.status,
    distanceToRouteMeters: r.distanceToRouteMeters,
    disclaimer: r.disclaimer || POLICE_NOTICE_DISCLAIMER,
    createdAt: r.createdAt,
    expiresAt: r.expiresAt,
    acknowledgedAt: r.acknowledgedAt,
    clearedAt: r.clearedAt,
    trip: {
      id: r.tripId,
      currentLatitude: r.tripLat,
      currentLongitude: r.tripLng,
      estimatedEtaSeconds: r.tripEta,
      status: r.tripStatus,
      isDemo: Boolean(r.isDemo),
      lastLocationUpdatedAt: r.lastLocationUpdatedAt,
      routePolyline: JSON.parse(r.routeJson)
    } as any,
    vehicle: {
      licensePlate: r.vehiclePlate,
      model: r.vehicleModel,
      color: r.vehicleColor
    } as any,
    policeStation: {
      id: r.policeStationId,
      name: r.stationName
    } as any
  }));

  return res.json({ notifications });
});

// POST /api/police/notifications/:id/acknowledge
router.post('/notifications/:id/acknowledge', authMiddleware, requireRole('police', 'admin'), (req: AuthRequest, res) => {
  const notif = db.prepare('SELECT * FROM police_notifications WHERE id = ?').get(req.params.id) as any;
  if (!notif) {
    return res.status(404).json({ error: 'Notification not found' });
  }

  // Station scoping check
  if (req.user!.role === 'police' && notif.police_station_id !== req.user!.policeStationId) {
    return res.status(403).json({ error: 'Forbidden: Cannot access another police station notifications' });
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE police_notifications
    SET status = 'acknowledged', acknowledged_at = ?
    WHERE id = ?
  `).run(now, notif.id);

  // Audit log privileged action
  db.prepare(`
    INSERT INTO audit_log (id, actor_id, actor_role, action, target_type, target_id, metadata, timestamp)
    VALUES (?, ?, ?, 'POLICE_ACKNOWLEDGE', 'police_notification', ?, ?, ?)
  `).run(
    `aud-${crypto.randomUUID()}`,
    req.user!.id,
    req.user!.role,
    notif.id,
    JSON.stringify({ policeStationId: notif.police_station_id, tripId: notif.trip_id }),
    now
  );

  sseManager.sendToPoliceStation(notif.police_station_id, 'POLICE_ACKNOWLEDGED', {
    notificationId: notif.id,
    status: 'acknowledged',
    acknowledgedAt: now
  });

  return res.json({ message: 'Notification acknowledged', id: notif.id, status: 'acknowledged' });
});

// POST /api/police/notifications/:id/clear
router.post('/notifications/:id/clear', authMiddleware, requireRole('police', 'admin'), (req: AuthRequest, res) => {
  const notif = db.prepare('SELECT * FROM police_notifications WHERE id = ?').get(req.params.id) as any;
  if (!notif) {
    return res.status(404).json({ error: 'Notification not found' });
  }

  // Station scoping check
  if (req.user!.role === 'police' && notif.police_station_id !== req.user!.policeStationId) {
    return res.status(403).json({ error: 'Forbidden: Cannot access another police station notifications' });
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE police_notifications
    SET status = 'cleared', cleared_at = ?
    WHERE id = ?
  `).run(now, notif.id);

  // Audit log privileged action
  db.prepare(`
    INSERT INTO audit_log (id, actor_id, actor_role, action, target_type, target_id, metadata, timestamp)
    VALUES (?, ?, ?, 'POLICE_CLEAR', 'police_notification', ?, ?, ?)
  `).run(
    `aud-${crypto.randomUUID()}`,
    req.user!.id,
    req.user!.role,
    notif.id,
    JSON.stringify({ policeStationId: notif.police_station_id, tripId: notif.trip_id }),
    now
  );

  sseManager.sendToPoliceStation(notif.police_station_id, 'POLICE_CLEARED', {
    notificationId: notif.id,
    status: 'cleared',
    clearedAt: now
  });

  return res.json({ message: 'Notification cleared', id: notif.id, status: 'cleared' });
});

export default router;
