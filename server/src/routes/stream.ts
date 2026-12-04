import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { sseManager } from '../services/sse';
import { db } from '../db/connection';
import { JwtPayload, getJwtSecret } from '../middleware/auth';
import { UserRole } from '@emergency-pass/shared';

const router = Router();

router.get('/events', (req: Request, res: Response) => {
  // Support both cookie, authorization header, and URL query parameter 'token'
  const token =
    req.cookies?.token ||
    req.headers.authorization?.replace(/^Bearer\s+/, '') ||
    (req.query.token as string);

  let user = {
    userId: 'anonymous',
    role: 'roadUser' as UserRole,
    hospitalId: null as string | null,
    policeStationId: null as string | null
  };

  if (token) {
    try {
      const decoded = jwt.verify(token, getJwtSecret()) as JwtPayload;
      const row = db.prepare('SELECT id, role, hospital_id, police_station_id FROM users WHERE id = ?').get(decoded.userId) as any;
      if (row) {
        user = {
          userId: row.id,
          role: row.role as UserRole,
          hospitalId: row.hospital_id,
          policeStationId: row.police_station_id
        };
      }
    } catch {
      // Allow connection with anonymous role if token invalid
    }
  }

  // Set SSE headers and disable proxy / reverse-proxy buffering & compression
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  // Immediately flush headers so reverse proxies (Render, Nginx, Cloudflare) don't buffer initial connection
  if (typeof res.flushHeaders === 'function') {
    res.flushHeaders();
  }

  res.write('\n');

  const clientId = `client-${crypto.randomUUID()}`;
  sseManager.addClient({
    id: clientId,
    userId: user.userId,
    role: user.role,
    hospitalId: user.hospitalId,
    policeStationId: user.policeStationId,
    res
  });

  // Keep-alive heartbeat every 20 seconds
  const heartbeat = setInterval(() => {
    try {
      res.write(': keepalive\n\n');
      if (typeof (res as any).flush === 'function') {
        (res as any).flush();
      }
    } catch {
      clearInterval(heartbeat);
      sseManager.removeClient(clientId);
    }
  }, 20000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseManager.removeClient(clientId);
  });
});

export default router;
