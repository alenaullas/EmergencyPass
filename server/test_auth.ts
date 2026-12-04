import app from './src/index';
import http from 'http';

async function testAuth() {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const port = (server.address() as any).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  console.log(`Testing Auth API on ${baseUrl}...`);

  try {
    // 1. Try to register with role 'admin' (MUST FAIL)
    const badRoleRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'fakeadmin@test.com',
        password: 'Password123!',
        fullName: 'Fake Admin',
        role: 'admin'
      })
    });
    console.log('1. Register with role "admin" status:', badRoleRes.status);
    if (badRoleRes.status !== 400) {
      throw new Error(`Expected 400 when registering as admin, got ${badRoleRes.status}`);
    }

    // 2. Try to register with role 'hospital' (MUST FAIL)
    const badRoleRes2 = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'fakehospital@test.com',
        password: 'Password123!',
        fullName: 'Fake Hospital',
        role: 'hospital'
      })
    });
    console.log('2. Register with role "hospital" status:', badRoleRes2.status);
    if (badRoleRes2.status !== 400) {
      throw new Error(`Expected 400 when registering as hospital, got ${badRoleRes2.status}`);
    }

    // 3. Register as valid driver
    const driverEmail = `newdriver_${Date.now()}@test.com`;
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: driverEmail,
        password: 'ValidPassword123',
        fullName: 'New Test Driver',
        phone: '+91 99999 11111',
        role: 'driver'
      })
    });
    console.log('3. Register valid driver status:', regRes.status);
    const regData = await regRes.json();
    if (regRes.status !== 201 || regData.user.role !== 'driver') {
      throw new Error(`Failed to register driver: ${JSON.stringify(regData)}`);
    }

    // 4. Login with demo account driver@demo.com
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'driver@demo.com',
        password: 'Demo@1234'
      })
    });
    console.log('4. Login demo driver status:', loginRes.status);
    const loginData = await loginRes.json();
    if (loginRes.status !== 200 || !loginData.token) {
      throw new Error(`Failed to login driver: ${JSON.stringify(loginData)}`);
    }
    const token = loginData.token;

    // 5. Test /api/auth/me with Bearer token
    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('5. GET /api/auth/me status:', meRes.status);
    const meData = await meRes.json();
    if (meRes.status !== 200 || meData.user.email !== 'driver@demo.com') {
      throw new Error(`Failed /api/auth/me check: ${JSON.stringify(meData)}`);
    }

    // 6. Test demo police login
    const policeLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'police@demo.com',
        password: 'Demo@1234'
      })
    });
    console.log('6. Login demo police status:', policeLoginRes.status);
    const policeData = await policeLoginRes.json();
    if (policeLoginRes.status !== 200 || policeData.user.policeStationId !== 'ps-001') {
      throw new Error(`Police login did not return policeStationId ps-001`);
    }

    // 7. Test Logout
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST'
    });
    console.log('7. Logout status:', logoutRes.status);
    if (logoutRes.status !== 200) {
      throw new Error(`Logout failed`);
    }

    console.log('ALL AUTH TESTS PASSED!');
  } finally {
    server.close();
  }
}

testAuth().catch(err => {
  console.error('Auth test failed:', err);
  process.exit(1);
});
