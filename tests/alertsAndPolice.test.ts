import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import http from 'http';
import app from '../server/src/index';
import { db } from '../server/src/db/connection';
import { seedDatabase } from '../server/src/db/seed';

describe('Alerts and Police Notification Service', () => {
  let server: http.Server;
  let baseUrl: string;
  let driverToken: string;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    seedDatabase();
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const port = (server.address() as any).port;
    baseUrl = `http://127.0.0.1:${port}`;

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'driver@demo.com', password: 'Demo@1234' })
    });
    const loginData = await loginRes.json();
    driverToken = loginData.token;
  });

  beforeEach(() => {
    db.prepare("UPDATE trips SET status = 'cancelled' WHERE status = 'active'").run();
  });

  afterAll(() => {
    server.close();
  });

  it('notifies police stations within 3000m and excludes stations outside 3000m', async () => {
    const key = `police-rad-${Date.now()}`;
    const startRes = await fetch(`${baseUrl}/api/trips/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`
      },
      body: JSON.stringify({
        vehicleId: 'veh-001',
        hospitalId: 'hosp-001',
        idempotencyKey: key,
        isDemo: true
      })
    });
    expect(startRes.status).toBe(201);
    const { trip } = await startRes.json();

    const notifs = db.prepare(`SELECT * FROM police_notifications WHERE trip_id = ?`).all(trip.id) as any[];
    const notifiedIds = notifs.map(n => n.police_station_id);

    // ps-001 (~480m) and ps-002 (~220m) are in radius
    expect(notifiedIds).toContain('ps-001');
    expect(notifiedIds).toContain('ps-002');

    // ps-004 is ~6800m away (> 3000m) -> MUST NOT BE NOTIFIED
    expect(notifiedIds).not.toContain('ps-004');

    // Check police notice disclaimer
    expect(notifs[0].disclaimer).toBe('Demo notification. Not a replacement for emergency services.');

    // Cancel trip and check expiry
    await fetch(`${baseUrl}/api/trips/${trip.id}/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`
      },
      body: JSON.stringify({ reason: 'Test cancel' })
    });

    const activeNotifs = db.prepare(`
      SELECT count(*) as c FROM police_notifications WHERE trip_id = ? AND status IN ('notified', 'acknowledged')
    `).get(trip.id) as any;
    expect(activeNotifs.c).toBe(0);
  });

  it('deduplicates road user alerts and expires them on cancellation', async () => {
    const key = `ru-dedupe-${Date.now()}`;
    const startRes = await fetch(`${baseUrl}/api/trips/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`
      },
      body: JSON.stringify({
        vehicleId: 'veh-001',
        hospitalId: 'hosp-001',
        idempotencyKey: key,
        isDemo: true
      })
    });
    expect(startRes.status).toBe(201);
    const { trip } = await startRes.json();

    // First location update at waypoint 0
    await fetch(`${baseUrl}/api/trips/${trip.id}/location`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`
      },
      body: JSON.stringify({
        latitude: 8.4750,
        longitude: 76.9680,
        waypointIndex: 0
      })
    });

    const roadUser = db.prepare(`SELECT id FROM users WHERE email = 'road@demo.com'`).get() as any;
    const alertCount1 = db.prepare(`
      SELECT count(*) as c FROM alerts WHERE trip_id = ? AND user_id = ?
    `).get(trip.id, roadUser.id) as any;
    expect(alertCount1.c).toBe(1);

    // Second location update nearby
    await fetch(`${baseUrl}/api/trips/${trip.id}/location`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`
      },
      body: JSON.stringify({
        latitude: 8.4780,
        longitude: 76.9660,
        waypointIndex: 1
      })
    });

    const alertCount2 = db.prepare(`
      SELECT count(*) as c FROM alerts WHERE trip_id = ? AND user_id = ?
    `).get(trip.id, roadUser.id) as any;
    expect(alertCount2.c).toBe(1); // Deduplicated!

    // Cancel trip -> all alerts expire
    await fetch(`${baseUrl}/api/trips/${trip.id}/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`
      }
    });

    const activeAlerts = db.prepare(`
      SELECT count(*) as c FROM alerts WHERE trip_id = ? AND status = 'sent'
    `).get(trip.id) as any;
    expect(activeAlerts.c).toBe(0);
  });
});
