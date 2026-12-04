import app from './src/index';
import http from 'http';
import { db } from './src/db/connection';
import { seedDatabase } from './src/db/seed';

async function runRoleAndScopeTests() {
  process.env.NODE_ENV = 'test';
  // Ensure fresh seed
  seedDatabase();

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const port = (server.address() as any).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  console.log(`Testing Hospital, Police, and Admin Scoping & Roles on ${baseUrl}...`);

  try {
    // 1. Logins
    const login = async (email: string) => {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'Demo@1234' })
      });
      const data = await res.json();
      return { token: data.token, user: data.user };
    };

    const driverAuth = await login('driver@demo.com');
    const hospitalAuth = await login('hospital@demo.com');
    const policeAuth = await login('police@demo.com');
    const adminAuth = await login('admin@demo.com');
    const roadAuth = await login('road@demo.com');

    // 2. Driver starts a trip ending at Hospital 1 (hosp-001)
    const tripKey = `role-test-${Date.now()}`;
    const startRes = await fetch(`${baseUrl}/api/trips/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverAuth.token}`
      },
      body: JSON.stringify({
        vehicleId: 'veh-001',
        hospitalId: 'hosp-001',
        idempotencyKey: tripKey,
        isDemo: true
      })
    });
    const { trip } = await startRes.json();
    console.log('Trip started for scoping test:', trip.id);

    // 3. Hospital 1 views trips
    const hospTripsRes = await fetch(`${baseUrl}/api/hospital/trips`, {
      headers: { Authorization: `Bearer ${hospitalAuth.token}` }
    });
    const hospTripsData = await hospTripsRes.json();
    console.log('3. Hospital 1 trips count:', hospTripsData.trips.length);
    if (!hospTripsData.trips.some((t: any) => t.id === trip.id)) {
      throw new Error('Hospital 1 did not see its assigned trip');
    }

    // 4. Hospital 1 acknowledges trip
    const ackRes = await fetch(`${baseUrl}/api/hospital/trips/${trip.id}/acknowledge`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${hospitalAuth.token}` }
    });
    console.log('4. Hospital acknowledge status:', ackRes.status);
    if (ackRes.status !== 200) throw new Error('Hospital acknowledge failed');

    // 5. Police Scoping: Officer 1 (ps-001) fetches notifications
    const policeNotifsRes = await fetch(`${baseUrl}/api/police/notifications`, {
      headers: { Authorization: `Bearer ${policeAuth.token}` }
    });
    const policeNotifsData = await policeNotifsRes.json();
    console.log('5. Police station 1 notifications count:', policeNotifsData.notifications.length);
    // Ensure all returned notifications belong to ps-001
    for (const notif of policeNotifsData.notifications) {
      if (notif.policeStationId !== 'ps-001') {
        throw new Error(`Police officer 1 received notification for other station: ${notif.policeStationId}`);
      }
    }

    const myNotif = policeNotifsData.notifications.find((n: any) => n.tripId === trip.id);
    if (!myNotif) {
      throw new Error('Police station 1 was not notified for in-range trip');
    }

    // Police officer acknowledges own notification
    const policeAckRes = await fetch(`${baseUrl}/api/police/notifications/${myNotif.id}/acknowledge`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${policeAuth.token}` }
    });
    console.log('5b. Police acknowledge own notification status:', policeAckRes.status);
    if (policeAckRes.status !== 200) throw new Error('Police acknowledge failed');

    // 6. Police officer MUST BE REFUSED when requesting/acting on another station's notification!
    // Create or find a notification for ps-002
    const otherNotif = db.prepare(`
      SELECT id FROM police_notifications WHERE trip_id = ? AND police_station_id = 'ps-002'
    `).get(trip.id) as any;

    if (otherNotif) {
      const badPoliceAckRes = await fetch(`${baseUrl}/api/police/notifications/${otherNotif.id}/acknowledge`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${policeAuth.token}` }
      });
      console.log('6. Police user attempting other station action status:', badPoliceAckRes.status);
      if (badPoliceAckRes.status !== 403) {
        throw new Error(`Expected 403 Forbidden when police user acts on another station's notification, got ${badPoliceAckRes.status}`);
      }
    }

    // 7. Police officer cannot change trips directly
    const policeTripChangeRes = await fetch(`${baseUrl}/api/trips/${trip.id}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${policeAuth.token}` }
    });
    console.log('7. Police user attempting trip cancel status:', policeTripChangeRes.status);
    if (policeTripChangeRes.status !== 403) {
      throw new Error(`Expected 403 Forbidden when police user tries to change trip, got ${policeTripChangeRes.status}`);
    }

    // 8. Admin approves/rejects vehicles
    const adminVehRes = await fetch(`${baseUrl}/api/admin/vehicles`, {
      headers: { Authorization: `Bearer ${adminAuth.token}` }
    });
    const adminVehData = await adminVehRes.json();
    console.log('8. Admin vehicle queue count:', adminVehData.vehicles.length);

    // 9. Admin reviews incident
    const incId = `inc-${Date.now()}`;
    db.prepare(`
      INSERT INTO incidents (id, user_id, trip_id, reason, status, created_at)
      VALUES (?, 'usr-driver-1', ?, 'Test incident flag', 'pending', ?)
    `).run(incId, trip.id, new Date().toISOString());

    const reviewRes = await fetch(`${baseUrl}/api/admin/incidents/${incId}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminAuth.token}`
      },
      body: JSON.stringify({
        status: 'reviewed',
        reviewNotes: 'Reviewed by safety supervisor - false alarm'
      })
    });
    console.log('9. Admin review incident status:', reviewRes.status);
    if (reviewRes.status !== 200) throw new Error('Admin review incident failed');

    // 10. Admin demo simulation controls
    const gpsFailRes = await fetch(`${baseUrl}/api/admin/demo/gps-failure`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminAuth.token}` }
    });
    console.log('10. Admin demo GPS failure status:', gpsFailRes.status);
    if (gpsFailRes.status !== 200) throw new Error('Demo GPS failure failed');

    // 11. Role check: Road user cannot access admin routes
    const roadUserForbiddenRes = await fetch(`${baseUrl}/api/admin/vehicles`, {
      headers: { Authorization: `Bearer ${roadAuth.token}` }
    });
    console.log('11. Road user accessing admin endpoint status:', roadUserForbiddenRes.status);
    if (roadUserForbiddenRes.status !== 403) {
      throw new Error(`Expected 403 Forbidden when non-admin accesses admin endpoint, got ${roadUserForbiddenRes.status}`);
    }

    // 12. Check audit log has recorded actions
    const auditRes = await fetch(`${baseUrl}/api/admin/audit-log`, {
      headers: { Authorization: `Bearer ${adminAuth.token}` }
    });
    const auditData = await auditRes.json();
    console.log('12. Audit log entries count:', auditData.auditLogs.length);
    if (auditData.auditLogs.length < 3) {
      throw new Error('Audit log did not record privileged actions');
    }

    console.log('ALL HOSPITAL, POLICE & ADMIN TESTS PASSED!');
  } finally {
    server.close();
  }
}

runRoleAndScopeTests().catch(err => {
  console.error('Role and Scope tests failed:', err);
  process.exit(1);
});
