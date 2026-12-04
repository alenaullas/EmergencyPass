import { Router, Response } from 'express';
import { z } from 'zod';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { db } from '../db/connection';
import { authMiddleware, AuthRequest, signToken } from '../middleware/auth';
import { UserRole } from '@emergency-pass/shared';

const router = Router();

const RegisterSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  fullName: z.string().trim().min(2, 'Full name is required'),
  phone: z.string().trim().optional(),
  // ONLY driver and roadUser can be self-registered
  role: z.enum(['driver', 'roadUser'], {
    errorMap: () => ({ message: 'Public registration is only available for driver and roadUser roles' })
  })
});

const LoginSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(1, 'Password is required')
});

function setAuthCookie(res: Response, token: string) {
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  });
}

// POST /api/auth/register
router.post('/register', (req, res) => {
  const result = RegisterSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({
      error: 'Validation error',
      details: result.error.errors.map(e => e.message)
    });
  }

  const { email, password, fullName, phone, role } = result.data;

  // Check if email already exists
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'Email is already registered' });
  }

  const userId = `usr-${crypto.randomUUID()}`;
  const salt = bcrypt.genSaltSync(10);
  const passwordHash = bcrypt.hashSync(password, salt);
  const now = new Date().toISOString();
  const isOptedIn = role === 'roadUser' ? 1 : 0;

  db.prepare(`
    INSERT INTO users (id, email, password_hash, role, full_name, phone, hospital_id, police_station_id, is_opted_in, created_at)
    VALUES (?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?)
  `).run(userId, email, passwordHash, role, fullName, phone || null, isOptedIn, now);

  const token = signToken({
    userId,
    email,
    role,
    hospitalId: null,
    policeStationId: null
  });

  setAuthCookie(res, token);

  return res.status(201).json({
    message: 'Registration successful',
    user: {
      id: userId,
      email,
      role,
      fullName,
      phone: phone || null,
      isOptedIn: Boolean(isOptedIn),
      createdAt: now
    },
    token
  });
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const result = LoginSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({
      error: 'Validation error',
      details: result.error.errors.map(e => e.message)
    });
  }

  const { email, password } = result.data;

  const row = db.prepare(`
    SELECT id, email, password_hash, role, full_name, phone, hospital_id, police_station_id, is_opted_in, created_at
    FROM users WHERE email = ?
  `).get(email) as any;

  if (!row) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const isValid = bcrypt.compareSync(password, row.password_hash);
  if (!isValid) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = signToken({
    userId: row.id,
    email: row.email,
    role: row.role as UserRole,
    hospitalId: row.hospital_id,
    policeStationId: row.police_station_id
  });

  setAuthCookie(res, token);

  return res.json({
    message: 'Login successful',
    user: {
      id: row.id,
      email: row.email,
      role: row.role as UserRole,
      fullName: row.full_name,
      phone: row.phone,
      hospitalId: row.hospital_id,
      policeStationId: row.police_station_id,
      isOptedIn: Boolean(row.is_opted_in),
      createdAt: row.created_at
    },
    token
  });
});

// POST /api/auth/logout
router.post('/logout', (_req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  });
  return res.json({ success: true, message: 'Logged out successfully' });
});

// GET /api/auth/me
router.get('/me', authMiddleware, (req: AuthRequest, res) => {
  return res.json({
    user: req.user
  });
});

export default router;
