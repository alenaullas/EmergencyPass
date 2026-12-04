import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import http from 'http';
import app from '../server/src/index';
import { db } from '../server/src/db/connection';
import { seedDatabase } from '../server/src/db/seed';

describe('Role Enforcement & Jurisdiction Scoping', () => {
  let server: http.Server;
  let baseUrl: string;
  let tokens: Record<string, string> = {};

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    seedDatabase();
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const port = (server.address() as any).port;
    baseUrl = `http://127.0.0.1:${port}`;

    const emails = ['driver@demo.com', 'road@demo.com', 'hospital@demo.com', 'police@demo.com', 'admin@demo.com'];
    for (const email of emails) {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'Demo@1234' })
      });
      const data = await res.json();
      tokens[email] = data.token;
    }
  });

  beforeEach(() => {
    db.prepare("UPDATE trips SET status = 'cancelled' WHERE status = 'active'").run();
  });

  afterAll(() => {
    server.close();
  });

  it('rejects public registration for administrative and privileged roles', async () => {
    for (const badRole of ['admin', 'hospital', 'police']) {
      const res = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: `fake_${badRole}@demo.com`,
          password: 'Password123!',
          fullName: `Fake ${badRole}`,
          role: badRole
        })
      });
      expect(res.status).toBe(400);
    }
  });

  it('prohibits non-admin users from accessing the admin endpoints', async () => {
    const res = await fetch(`${baseUrl}/api/admin/vehicles`, {
      headers: { Authorization: `Bearer ${tokens['driver@demo.com']}` }
    });
    expect(res.status).toBe(403);
  });

  it('strictly isolates police officer to their own station notifications', async () => {
    // Start a trip to generate notifications
    const tripRes = await fetch(`${baseUrl}/api/trips/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['driver@demo.com']}`
      },
      body: JSON.stringify({
        vehicleId: 'veh-001',
        hospitalId: 'hosp-001',
        idempotencyKey: `scope-test-${Date.now()}`,
        isDemo: true
      })
    });
    expect(tripRes.status).toBe(201);
    const { trip } = await tripRes.json();

    // Officer at ps-001 queries notifications
    const notifsRes = await fetch(`${baseUrl}/api/police/notifications`, {
      headers: { Authorization: `Bearer ${tokens['police@demo.com']}` }
    });
    const notifsData = await notifsRes.json();
    for (const n of notifsData.notifications) {
      expect(n.policeStationId).toBe('ps-001');
    }

    // Attempt to acknowledge notification belonging to station ps-002
    const otherStationNotif = db.prepare(`
      SELECT id FROM police_notifications WHERE trip_id = ? AND police_station_id = 'ps-002'
    `).get(trip.id) as any;

    if (otherStationNotif) {
      const badAckRes = await fetch(`${baseUrl}/api/police/notifications/${otherStationNotif.id}/acknowledge`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokens['police@demo.com']}` }
      });
      // MUST BE REFUSED 403
      expect(badAckRes.status).toBe(403);
    }
  });

  it('prevents police officers from modifying trips', async () => {
    // Start a trip
    const startRes = await fetch(`${baseUrl}/api/trips/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['driver@demo.com']}`
      },
      body: JSON.stringify({
        vehicleId: 'veh-001',
        hospitalId: 'hosp-001',
        idempotencyKey: `police-mod-${Date.now()}`,
        isDemo: true
      })
    });
    const { trip } = await startRes.json();

    const res = await fetch(`${baseUrl}/api/trips/${trip.id}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokens['police@demo.com']}` }
    });
    expect(res.status).toBe(403);
  });
});
