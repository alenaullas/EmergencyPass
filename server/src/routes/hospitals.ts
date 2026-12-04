import { Router } from 'express';
import { db } from '../db/connection';
import { calculateHaversineDistance, Hospital } from '@emergency-pass/shared';

const router = Router();

// GET /api/hospitals - lists sample hospitals with optional distance
router.get('/', (req, res) => {
  const userLat = req.query.lat ? parseFloat(req.query.lat as string) : null;
  const userLng = req.query.lng ? parseFloat(req.query.lng as string) : null;

  const rows = db.prepare(`
    SELECT id, name, label, latitude, longitude, emergency_contact as emergencyContact, available_beds as availableBeds
    FROM hospitals
  `).all() as Hospital[];

  const hospitals = rows.map(h => {
    let distanceMeters: number | undefined = undefined;
    if (userLat !== null && !isNaN(userLat) && userLng !== null && !isNaN(userLng)) {
      distanceMeters = Math.round(calculateHaversineDistance(userLat, userLng, h.latitude, h.longitude));
    }
    return {
      ...h,
      distanceMeters
    };
  });

  if (userLat !== null && userLng !== null) {
    hospitals.sort((a, b) => (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity));
  }

  return res.json({ hospitals });
});

// GET /api/hospitals/:id
router.get('/:id', (req, res) => {
  const hospital = db.prepare(`
    SELECT id, name, label, latitude, longitude, emergency_contact as emergencyContact, available_beds as availableBeds
    FROM hospitals WHERE id = ?
  `).get(req.params.id) as Hospital | undefined;

  if (!hospital) {
    return res.status(404).json({ error: 'Hospital not found' });
  }

  return res.json({ hospital });
});

export default router;
