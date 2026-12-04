import { Router } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import { db } from '../db/connection';
import { authMiddleware, AuthRequest, requireRole } from '../middleware/auth';
import { Vehicle } from '@emergency-pass/shared';

const router = Router();

const VehicleCreateSchema = z.object({
  licensePlate: z.string().trim().min(3, 'License plate is required'),
  model: z.string().trim().min(2, 'Vehicle model is required'),
  color: z.string().trim().min(2, 'Vehicle color is required')
});

// GET /api/vehicles - get current user's vehicles
router.get('/', authMiddleware, (req: AuthRequest, res) => {
  const vehicles = db.prepare(`
    SELECT id, user_id as userId, license_plate as licensePlate, model, color, status, rejection_reason as rejectionReason, created_at as createdAt, updated_at as updatedAt
    FROM vehicles WHERE user_id = ?
    ORDER BY created_at DESC
  `).all(req.user!.id) as Vehicle[];

  return res.json({ vehicles });
});

// POST /api/vehicles - register a new vehicle (driver only)
router.post('/', authMiddleware, requireRole('driver'), (req: AuthRequest, res) => {
  const result = VehicleCreateSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({
      error: 'Validation error',
      details: result.error.errors.map(e => e.message)
    });
  }

  const { licensePlate, model, color } = result.data;
  const vehicleId = `veh-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO vehicles (id, user_id, license_plate, model, color, status, rejection_reason, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 'pending', NULL, ?, ?)
  `).run(vehicleId, req.user!.id, licensePlate, model, color, now, now);

  const vehicle: Vehicle = {
    id: vehicleId,
    userId: req.user!.id,
    licensePlate,
    model,
    color,
    status: 'pending',
    rejectionReason: null,
    createdAt: now,
    updatedAt: now
  };

  return res.status(201).json({ vehicle, message: 'Vehicle submitted for verification' });
});

export default router;
