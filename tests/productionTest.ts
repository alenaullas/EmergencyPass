import { spawn, ChildProcess } from 'child_process';
import path from 'path';

async function wait(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runProductionVerification() {
  const PROD_PORT = 4001;
  const baseUrl = `http://localhost:${PROD_PORT}`;
  console.log(`Starting Production Server on port ${PROD_PORT}...`);

  const serverProc: ChildProcess = spawn(
    'node',
    ['server/dist/index.js'],
    {
      cwd: path.resolve(__dirname, '..'),
      env: {
        ...process.env,
        PORT: String(PROD_PORT),
        NODE_ENV: 'production',
        JWT_SECRET: 'emergency_pass_super_secret_jwt_key_2026_demo_secure!'
      },
      stdio: ['ignore', 'pipe', 'pipe']
    }
  );

  let output = '';
  serverProc.stdout?.on('data', d => {
    output += d.toString();
    process.stdout.write(`[Prod Server] ${d}`);
  });
  serverProc.stderr?.on('data', d => {
    process.stderr.write(`[Prod Server Err] ${d}`);
  });

  try {
    // Wait for server to start
    let ready = false;
    for (let i = 0; i < 30; i++) {
      await wait(500);
      try {
        const res = await fetch(`${baseUrl}/api/health`);
        if (res.ok) {
          ready = true;
          break;
        }
      } catch {
        // Retry
      }
    }

    if (!ready) {
      throw new Error(`Production server failed to start on port ${PROD_PORT}`);
    }

    console.log('\n--- 1. Testing API Health ---');
    const healthRes = await fetch(`${baseUrl}/api/health`);
    const healthData = await healthRes.json();
    console.log('Health check:', healthRes.status, healthData);
    if (healthRes.status !== 200 || healthData.status !== 'ok') {
      throw new Error('Health check failed');
    }

    console.log('\n--- 2. Testing Static Client Serving (/) ---');
    const rootRes = await fetch(`${baseUrl}/`);
    const rootText = await rootRes.text();
    console.log('Root status:', rootRes.status, 'HTML length:', rootText.length);
    if (rootRes.status !== 200 || !rootText.includes('<div id="root"></div>')) {
      throw new Error('Static client / failed to serve index.html');
    }

    console.log('\n--- 3. Testing SPA Fallback Route (/driver) ---');
    const spaRes = await fetch(`${baseUrl}/driver`);
    const spaText = await spaRes.text();
    console.log('SPA fallback status:', spaRes.status, 'HTML length:', spaText.length);
    if (spaRes.status !== 200 || !spaText.includes('<div id="root"></div>')) {
      throw new Error('SPA fallback failed to serve index.html for non-api route');
    }

    console.log('\n--- 4. Testing Driver Authentication ---');
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'driver@demo.com', password: 'Demo@1234' })
    });
    const loginData = await loginRes.json();
    console.log('Login status:', loginRes.status, 'User:', loginData.user?.email);
    if (loginRes.status !== 200 || !loginData.token) {
      throw new Error(`Login failed: ${JSON.stringify(loginData)}`);
    }
    const token = loginData.token;

    console.log('\n--- 5. Testing Demo Trip Lifecycle ---');
    // Ensure any previously active trip is cancelled
    const activeCheckRes = await fetch(`${baseUrl}/api/trips/active`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const activeCheckData = await activeCheckRes.json();
    if (activeCheckData.trip) {
      await fetch(`${baseUrl}/api/trips/${activeCheckData.trip.id}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
    }

    const tripKey = `prod-verify-${Date.now()}`;
    const startTripRes = await fetch(`${baseUrl}/api/trips/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        vehicleId: 'veh-001',
        hospitalId: 'hosp-001',
        idempotencyKey: tripKey,
        isDemo: true
      })
    });
    const startTripData = await startTripRes.json();
    console.log('Start Trip status:', startTripRes.status, 'Trip ID:', startTripData.trip?.id);
    if (startTripRes.status !== 201 || !startTripData.trip) {
      throw new Error(`Start trip failed: ${JSON.stringify(startTripData)}`);
    }
    const tripId = startTripData.trip.id;

    console.log('\n--- 6. Testing Location Update on Active Trip ---');
    const locRes = await fetch(`${baseUrl}/api/trips/${tripId}/location`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        latitude: 8.4900,
        longitude: 76.9595,
        heading: 320,
        speed: 50,
        waypointIndex: 5
      })
    });
    const locData = await locRes.json();
    console.log('Location update status:', locRes.status, 'Waypoint:', locData.trip?.currentWaypointIndex);
    if (locRes.status !== 200 || locData.trip?.currentWaypointIndex !== 5) {
      throw new Error(`Location update failed: ${JSON.stringify(locData)}`);
    }

    console.log('\n--- 7. Testing Trip Completion ---');
    const completeRes = await fetch(`${baseUrl}/api/trips/${tripId}/complete`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    });
    const completeData = await completeRes.json();
    console.log('Complete trip status:', completeRes.status, 'Status:', completeData.trip?.status);
    if (completeRes.status !== 200 || completeData.trip?.status !== 'completed') {
      throw new Error(`Complete trip failed: ${JSON.stringify(completeData)}`);
    }

    console.log('\n>>> ALL PRODUCTION SERVER VERIFICATIONS PASSED SUCCESSFULLY! <<<\n');
  } finally {
    serverProc.kill();
  }
}

runProductionVerification().catch(err => {
  console.error('\nProduction verification failed:', err);
  process.exit(1);
});
