import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../db/connection';
import { User, UserRole } from '@emergency-pass/shared';

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('FATAL: JWT_SECRET environment variable must be set in production.');
    }
    return 'emergency_pass_super_secret_jwt_key_2026_demo_secure!';
  }
  return secret;
}

export interface AuthRequest extends Request {
  user?: User;
}

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
  hospitalId?: string | null;
  policeStationId?: string | null;
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '24h' });
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.cookies?.token || req.headers.authorization?.replace(/^Bearer\s+/, '');

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret()) as JwtPayload;
    const row = db.prepare(`
      SELECT id, email, role, full_name, phone, hospital_id, police_station_id, is_opted_in, created_at
      FROM users WHERE id = ?
    `).get(decoded.userId) as any;

    if (!row) {
      return res.status(401).json({ error: 'User no longer exists.' });
    }

    req.user = {
      id: row.id,
      email: row.email,
      role: row.role as UserRole,
      fullName: row.full_name,
      phone: row.phone,
      hospitalId: row.hospital_id,
      policeStationId: row.police_station_id,
      isOptedIn: Boolean(row.is_opted_in),
      createdAt: row.created_at
    };

    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Forbidden: role '${req.user.role}' is not authorized. Required: [${allowedRoles.join(', ')}]`
      });
    }

    next();
  };
}
