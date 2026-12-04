import app from './src/index';
import http from 'http';
import { db } from './src/db/connection';

async function runNotificationTests() {
  process.env.NODE_ENV = 'test';
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const port = (server.address() as any).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  console.log(`Testing Notifications Service on ${baseUrl}...`);

  try {
    // Login as driver
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'driver@demo.com', password: 'Demo@1234' })
    });
    const { token } = await loginRes.json();
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    };

    // 1. Start an emergency trip
    const tripKey = `notif-test-${Date.now()}`;
    const startRes = await fetch(`${baseUrl}/api/trips/start`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        vehicleId: 'veh-001',
        hospitalId: 'hosp-001',
        idempotencyKey: tripKey,
        isDemo: true
      })
    });
    const startData = await startRes.json();
    if (startRes.status !== 201) {
      throw new Error(`Failed to start trip: ${JSON.stringify(startData)}`);
    }
    const tripId = startData.trip.id;

    // 2. Test Police in-range vs out-of-range
    // ps-001 (distance ~480m), ps-002 (~220m), ps-003 (~2500m) are <= 3000m
    // ps-004 is ~6800m (> 3000m)
    const notifs = db.prepare(`SELECT * FROM police_notifications WHERE trip_id = ?`).all(tripId) as any[];
    console.log(`2. Police notifications created: ${notifs.length}`);
    const notifiedStationIds = notifs.map(n => n.police_station_id);

    if (!notifiedStationIds.includes('ps-001') || !notifiedStationIds.includes('ps-002')) {
      throw new Error(`Expected in-range police stations ps-001 and ps-002 to be notified! Notified: ${notifiedStationIds.join(', ')}`);
    }

    if (notifiedStationIds.includes('ps-004')) {
      throw new Error(`Out-of-range station ps-004 should NOT have been notified!`);
    }

    // Verify disclaimer on police notification
    if (!notifs[0].disclaimer.includes('Not a replacement for emergency services')) {
      throw new Error(`Police notice missing required disclaimer! Got: ${notifs[0].disclaimer}`);
    }

    // 3. Test Road User Alert ahead on remaining route
    // Update vehicle to waypoint 0 (near start)
    const locRes1 = await fetch(`${baseUrl}/api/trips/${tripId}/location`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        latitude: 8.4750,
        longitude: 76.9680,
        heading: 320,
        speed: 40,
        waypointIndex: 0
      })
    });
    const locData1 = await locRes1.json();
    if (locRes1.status !== 200) throw new Error('Location update 1 failed');

    // Check alert for road@demo.com (positioned near waypoint 5)
    const alertsBefore = db.prepare(`
      SELECT a.*, u.email FROM alerts a
      JOIN users u ON a.user_id = u.id
      WHERE a.trip_id = ?
    `).all(tripId) as any[];
    console.log(`3. Road user alerts created: ${alertsBefore.length}`);
    const alertedEmails = alertsBefore.map(a => a.email);
    if (!alertedEmails.includes('road@demo.com')) {
      throw new Error(`Expected road@demo.com to receive alert ahead of vehicle!`);
    }

    const roadAlert = alertsBefore.find(a => a.email === 'road@demo.com');
    if (!roadAlert.disclaimer.includes('Stay alert and give way only when safe and lawful')) {
      throw new Error(`Road user alert missing required disclaimer!`);
    }

    // 4. Test Dedupe per trip and user: second location update at waypoint 1
    await fetch(`${baseUrl}/api/trips/${tripId}/location`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        latitude: 8.4780,
        longitude: 76.9660,
        heading: 320,
        speed: 40,
        waypointIndex: 1
      })
    });

    const alertsAfterDedupe = db.prepare(`
      SELECT count(*) as c FROM alerts WHERE trip_id = ? AND user_id = ?
    `).get(tripId, roadAlert.user_id) as any;
    console.log(`4. Dedupe check: count for road user is ${alertsAfterDedupe.c}`);
    if (alertsAfterDedupe.c !== 1) {
      throw new Error(`Alert deduplication failed! Count: ${alertsAfterDedupe.c}`);
    }

    // 5. Test Expiry when vehicle passes: move vehicle to waypoint 12 (far past waypoint 5)
    await fetch(`${baseUrl}/api/trips/${tripId}/location`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        latitude: 8.5065,
        longitude: 76.9485,
        heading: 320,
        speed: 40,
        waypointIndex: 12
      })
    });

    const passedAlert = db.prepare(`SELECT status FROM alerts WHERE id = ?`).get(roadAlert.id) as any;
    console.log(`5. Passed alert status: ${passedAlert.status}`);
    if (passedAlert.status !== 'expired') {
      throw new Error(`Expected alert to expire after vehicle passed! Status is: ${passedAlert.status}`);
    }

    // 6. Test Expiry on Cancel
    const cancelRes = await fetch(`${baseUrl}/api/trips/${tripId}/cancel`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ reason: 'Notification test complete' })
    });
    if (cancelRes.status !== 200) throw new Error('Failed to cancel trip');

    const remainingActiveNotifs = db.prepare(`
      SELECT count(*) as c FROM police_notifications WHERE trip_id = ? AND status IN ('notified', 'acknowledged')
    `).get(tripId) as any;
    console.log(`6. Active police notifications after cancel: ${remainingActiveNotifs.c}`);
    if (remainingActiveNotifs.c !== 0) {
      throw new Error(`Expected all police notifications to expire on cancel!`);
    }

    const remainingActiveAlerts = db.prepare(`
      SELECT count(*) as c FROM alerts WHERE trip_id = ? AND status = 'sent'
    `).get(tripId) as any;
    console.log(`6b. Active alerts after cancel: ${remainingActiveAlerts.c}`);
    if (remainingActiveAlerts.c !== 0) {
      throw new Error(`Expected all road alerts to expire on cancel!`);
    }

    console.log('ALL NOTIFICATION & ALERT TESTS PASSED!');
  } finally {
    server.close();
  }
}

runNotificationTests().catch(err => {
  console.error('Notification tests failed:', err);
  process.exit(1);
});
