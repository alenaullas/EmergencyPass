import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import http from 'http';
import app from '../server/src/index';
import { db } from '../server/src/db/connection';
import { seedDatabase } from '../server/src/db/seed';

describe('Trip State Transitions & Immutability', () => {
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

  it('starts an active trip and prevents starting a concurrent active trip', async () => {
    const key = `state-test-${Date.now()}`;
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
    const startData = await startRes.json();
    expect(startData.trip.status).toBe('active');
    expect(startData.trip.hospitalStatus).toBe('requested');

    // Attempt second trip with different key while active
    const secondRes = await fetch(`${baseUrl}/api/trips/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`
      },
      body: JSON.stringify({
        vehicleId: 'veh-001',
        hospitalId: 'hosp-001',
        idempotencyKey: `second-key-${Date.now()}`,
        isDemo: true
      })
    });
    expect(secondRes.status).toBe(409);

    // Cancel trip
    const cancelRes = await fetch(`${baseUrl}/api/trips/${startData.trip.id}/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`
      },
      body: JSON.stringify({ reason: 'State test transition' })
    });
    expect(cancelRes.status).toBe(200);
    const cancelData = await cancelRes.json();
    expect(cancelData.trip.status).toBe('cancelled');
    expect(cancelData.trip.endedAt).not.toBeNull();

    // Verify late location updates do NOT reopen trip
    const lateUpdateRes = await fetch(`${baseUrl}/api/trips/${startData.trip.id}/location`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`
      },
      body: JSON.stringify({
        latitude: 8.5200,
        longitude: 76.9380
      })
    });
    const lateUpdateData = await lateUpdateRes.json();
    expect(lateUpdateData.ignored).toBe(true);

    // Verify status remains cancelled
    const verifyRes = await fetch(`${baseUrl}/api/trips/${startData.trip.id}`, {
      headers: { Authorization: `Bearer ${driverToken}` }
    });
    const verifyData = await verifyRes.json();
    expect(verifyData.trip.status).toBe('cancelled');
  });

  it('completes an active trip and reaches final terminal state', async () => {
    const key = `complete-test-${Date.now()}`;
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
    const startData = await startRes.json();

    const completeRes = await fetch(`${baseUrl}/api/trips/${startData.trip.id}/complete`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${driverToken}` }
    });
    expect(completeRes.status).toBe(200);
    const completeData = await completeRes.json();
    expect(completeData.trip.status).toBe('completed');
    expect(completeData.trip.hospitalStatus).toBe('arrived');
  });
});
