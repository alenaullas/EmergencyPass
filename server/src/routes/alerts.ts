import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/connection';
import { authMiddleware, AuthRequest, requireRole } from '../middleware/auth';
import { RoadUserAlert, ROAD_USER_LOCATION_STALE_SECONDS } from '@emergency-pass/shared';

const router = Router();

const OptInSchema = z.object({
  isOptedIn: z.boolean()
});

const RoadUserLocationSchema = z.object({
  latitude: z.number(),
  longitude: z.number()
});

// GET /api/alerts/active - Get current active alert for road user
router.get('/active', authMiddleware, requireRole('roadUser'), (req: AuthRequest, res) => {
  const row = db.prepare(`
    SELECT a.id, a.trip_id as tripId, a.user_id as userId, a.status, a.direction, a.distance_meters as distanceMeters,
           a.disclaimer, a.created_at as createdAt, a.expires_at as expiresAt,
           t.current_latitude as tripLat, t.current_longitude as tripLng, t.estimated_eta_seconds as tripEta,
           t.status as tripStatus, t.is_demo as isDemo, t.route_polyline_json as routeJson
    FROM alerts a
    JOIN trips t ON a.trip_id = t.id
    WHERE a.user_id = ? AND a.status = 'sent' AND t.status = 'active'
    ORDER BY a.created_at DESC LIMIT 1
  `).get(req.user!.id) as any;

  if (!row) {
    return res.json({ alert: null });
  }

  const alert: RoadUserAlert = {
    id: row.id,
    tripId: row.tripId,
    userId: row.userId,
    status: row.status,
    direction: row.direction,
    distanceMeters: row.distanceMeters,
    disclaimer: row.disclaimer,
    createdAt: row.createdAt,
    expiresAt: row.expiresAt,
    trip: {
      id: row.tripId,
      currentLatitude: row.tripLat,
      currentLongitude: row.tripLng,
      estimatedEtaSeconds: row.tripEta,
      status: row.tripStatus,
      isDemo: Boolean(row.isDemo),
      routePolyline: JSON.parse(row.routeJson)
    } as any
  };

  return res.json({ alert });
});

// GET /api/alerts/history - Road user alert history
router.get('/history', authMiddleware, requireRole('roadUser'), (req: AuthRequest, res) => {
  const rows = db.prepare(`
    SELECT a.id, a.trip_id as tripId, a.user_id as userId, a.status, a.direction, a.distance_meters as distanceMeters,
           a.disclaimer, a.created_at as createdAt, a.expires_at as expiresAt
    FROM alerts a
    WHERE a.user_id = ?
    ORDER BY a.created_at DESC LIMIT 50
  `).all(req.user!.id) as RoadUserAlert[];

  return res.json({ alerts: rows });
});

// POST /api/alerts/opt-in - Toggle road-user opt-in status
router.post('/opt-in', authMiddleware, requireRole('roadUser'), (req: AuthRequest, res) => {
  const result = OptInSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: 'Validation error', details: result.error.errors.map(e => e.message) });
  }

  const { isOptedIn } = result.data;
  db.prepare(`
    UPDATE users SET is_opted_in = ? WHERE id = ?
  `).run(isOptedIn ? 1 : 0, req.user!.id);

  return res.json({
    message: isOptedIn ? 'Opted in to emergency alerts' : 'Opted out of emergency alerts',
    isOptedIn
  });
});

export default router;
