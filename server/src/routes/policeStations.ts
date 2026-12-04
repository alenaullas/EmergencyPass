import { Router } from 'express';
import { db } from '../db/connection';
import { calculateHaversineDistance, PoliceStation } from '@emergency-pass/shared';

const router = Router();

// GET /api/police-stations - lists sample police stations with optional distance
router.get('/', (req, res) => {
  const userLat = req.query.lat ? parseFloat(req.query.lat as string) : null;
  const userLng = req.query.lng ? parseFloat(req.query.lng as string) : null;

  const rows = db.prepare(`
    SELECT id, name, label, latitude, longitude, emergency_contact as emergencyContact
    FROM police_stations
  `).all() as PoliceStation[];

  const stations = rows.map(ps => {
    let distanceMeters: number | undefined = undefined;
    if (userLat !== null && !isNaN(userLat) && userLng !== null && !isNaN(userLng)) {
      distanceMeters = Math.round(calculateHaversineDistance(userLat, userLng, ps.latitude, ps.longitude));
    }
    return {
      ...ps,
      distanceMeters
    };
  });

  if (userLat !== null && userLng !== null) {
    stations.sort((a, b) => (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity));
  }

  return res.json({ stations });
});

// GET /api/police-stations/:id
router.get('/:id', (req, res) => {
  const station = db.prepare(`
    SELECT id, name, label, latitude, longitude, emergency_contact as emergencyContact
    FROM police_stations WHERE id = ?
  `).get(req.params.id) as PoliceStation | undefined;

  if (!station) {
    return res.status(404).json({ error: 'Police station not found' });
  }

  return res.json({ station });
});

export default router;
