import app from './src/index';
import http from 'http';

async function runCoreTests() {
  process.env.NODE_ENV = 'test';
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const port = (server.address() as any).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  console.log(`Testing Core API on ${baseUrl}...`);

  try {
    // Login as driver
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'driver@demo.com', password: 'Demo@1234' })
    });
    const { token, user } = await loginRes.json();
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    };

    // 1. Check hospitals with distance calculation
    const hospRes = await fetch(`${baseUrl}/api/hospitals?lat=8.5241&lng=76.9366`);
    const hospData = await hospRes.json();
    console.log('1. Hospitals count:', hospData.hospitals.length);
    if (!hospData.hospitals || hospData.hospitals.length !== 4) {
      throw new Error(`Expected 4 hospitals, got ${hospData.hospitals?.length}`);
    }
    // Hospital 1 should have distance ~ 0
    if (hospData.hospitals[0].distanceMeters > 50) {
      throw new Error(`Expected closest hospital distance ~ 0m, got ${hospData.hospitals[0].distanceMeters}`);
    }

    // 2. Check police stations with distance calculation
    const psRes = await fetch(`${baseUrl}/api/police-stations?lat=8.5241&lng=76.9366`);
    const psData = await psRes.json();
    console.log('2. Police stations count:', psData.stations.length);
    if (!psData.stations || psData.stations.length !== 4) {
      throw new Error(`Expected 4 police stations, got ${psData.stations?.length}`);
    }

    // 3. Driver registers an unverified vehicle
    const newVehRes = await fetch(`${baseUrl}/api/vehicles`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        licensePlate: 'KL-01-XX-9999',
        model: 'Honda City',
        color: 'Silver'
      })
    });
    const newVehData = await newVehRes.json();
    console.log('3. Registered vehicle status:', newVehData.vehicle.status);
    if (newVehData.vehicle.status !== 'pending') {
      throw new Error(`Expected pending status for new vehicle, got ${newVehData.vehicle.status}`);
    }

    // 4. Try to start trip with unverified vehicle -> MUST FAIL
    const unverifiedStartRes = await fetch(`${baseUrl}/api/trips/start`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        vehicleId: newVehData.vehicle.id,
        hospitalId: 'hosp-001',
        idempotencyKey: `unverif-${Date.now()}`
      })
    });
    console.log('4. Start trip with unverified vehicle status:', unverifiedStartRes.status);
    if (unverifiedStartRes.status !== 400) {
      throw new Error(`Expected 400 when vehicle is unverified, got ${unverifiedStartRes.status}`);
    }

    // 5. Start trip with verified demo vehicle veh-001
    const tripIdemKey = `key-${Date.now()}`;
    const startRes = await fetch(`${baseUrl}/api/trips/start`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        vehicleId: 'veh-001',
        hospitalId: 'hosp-001',
        idempotencyKey: tripIdemKey,
        isDemo: true
      })
    });
    console.log('5. Start trip status:', startRes.status);
    const startData = await startRes.json();
    if (startRes.status !== 201 || startData.trip.status !== 'active') {
      throw new Error(`Failed to start trip: ${JSON.stringify(startData)}`);
    }
    const tripId = startData.trip.id;

    // 6. Duplicate start with same idempotency key -> returns existing trip
    const dupKeyRes = await fetch(`${baseUrl}/api/trips/start`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        vehicleId: 'veh-001',
        hospitalId: 'hosp-001',
        idempotencyKey: tripIdemKey,
        isDemo: true
      })
    });
    console.log('6. Duplicate start with same idempotency key status:', dupKeyRes.status);
    const dupKeyData = await dupKeyRes.json();
    if (dupKeyRes.status !== 200 || dupKeyData.trip.id !== tripId) {
      throw new Error('Duplicate start with same key failed to return existing trip');
    }

    // 7. Duplicate start with DIFFERENT idempotency key while trip is active -> MUST BE REJECTED 409
    const dupTripRes = await fetch(`${baseUrl}/api/trips/start`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        vehicleId: 'veh-001',
        hospitalId: 'hosp-001',
        idempotencyKey: `different-key-${Date.now()}`,
        isDemo: true
      })
    });
    console.log('7. Duplicate start with different key (already active) status:', dupTripRes.status);
    if (dupTripRes.status !== 409) {
      throw new Error(`Expected 409 conflict when starting second active trip, got ${dupTripRes.status}`);
    }

    // 8. Update location during active trip
    const locRes = await fetch(`${baseUrl}/api/trips/${tripId}/location`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        latitude: 8.4900,
        longitude: 76.9595,
        heading: 320,
        speed: 45,
        waypointIndex: 5
      })
    });
    console.log('8. Update location status:', locRes.status);
    const locData = await locRes.json();
    if (locRes.status !== 200 || locData.ignored !== false || locData.trip.currentWaypointIndex !== 5) {
      throw new Error(`Location update failed: ${JSON.stringify(locData)}`);
    }

    // 9. Cancel trip
    const cancelRes = await fetch(`${baseUrl}/api/trips/${tripId}/cancel`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ reason: 'Test cancellation' })
    });
    console.log('9. Cancel trip status:', cancelRes.status);
    const cancelData = await cancelRes.json();
    if (cancelRes.status !== 200 || cancelData.trip.status !== 'cancelled') {
      throw new Error(`Cancel trip failed: ${JSON.stringify(cancelData)}`);
    }

    // 10. Update location AFTER cancel -> MUST BE IGNORED, MUST NOT REOPEN TRIP
    const lateLocRes = await fetch(`${baseUrl}/api/trips/${tripId}/location`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        latitude: 8.5200,
        longitude: 76.9380,
        heading: 320,
        speed: 30,
        waypointIndex: 20
      })
    });
    console.log('10. Late location update status:', lateLocRes.status);
    const lateLocData = await lateLocRes.json();
    if (lateLocData.ignored !== true) {
      throw new Error(`Late location update was not ignored: ${JSON.stringify(lateLocData)}`);
    }

    // Verify trip is still cancelled in database
    const verifyTripRes = await fetch(`${baseUrl}/api/trips/${tripId}`, { headers });
    const verifyTripData = await verifyTripRes.json();
    console.log('10b. Final trip status after late update:', verifyTripData.trip.status);
    if (verifyTripData.trip.status !== 'cancelled') {
      throw new Error(`Trip was erroneously modified/reopened! Current status: ${verifyTripData.trip.status}`);
    }

    console.log('ALL CORE API TESTS PASSED!');
  } finally {
    server.close();
  }
}

runCoreTests().catch(err => {
  console.error('Core tests failed:', err);
  process.exit(1);
});
