import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { db } from './connection';
import { initSchema } from './schema';
import {
  DEMO_HOSPITALS,
  DEMO_POLICE_STATIONS,
  DEMO_USERS,
  DEMO_VEHICLES,
  DEMO_SIMULATED_ROAD_USERS
} from '@emergency-pass/shared';

export function seedDatabase() {
  console.log('Initializing database schema...');
  initSchema();

  console.log('Seeding hospitals and police stations...');
  const insertHospital = db.prepare(`
    INSERT OR REPLACE INTO hospitals (id, name, label, latitude, longitude, emergency_contact, available_beds)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const h of DEMO_HOSPITALS) {
    insertHospital.run(h.id, h.name, h.label, h.latitude, h.longitude, h.emergencyContact, h.availableBeds || 10);
  }

  const insertPoliceStation = db.prepare(`
    INSERT OR REPLACE INTO police_stations (id, name, label, latitude, longitude, emergency_contact)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  for (const ps of DEMO_POLICE_STATIONS) {
    insertPoliceStation.run(ps.id, ps.name, ps.label, ps.latitude, ps.longitude, ps.emergencyContact);
  }

  console.log('Seeding demo users...');
  const salt = bcrypt.genSaltSync(10);
  const passwordHash = bcrypt.hashSync('Demo@1234', salt);
  const now = new Date().toISOString();

  const insertUser = db.prepare(`
    INSERT OR REPLACE INTO users (id, email, password_hash, role, full_name, phone, hospital_id, police_station_id, is_opted_in, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const u of DEMO_USERS) {
    insertUser.run(
      u.id,
      u.email,
      passwordHash,
      u.role,
      u.fullName,
      u.phone || null,
      (u as any).hospitalId || null,
      (u as any).policeStationId || null,
      (u as any).isOptedIn ? 1 : 0,
      now
    );
  }

  // Seed additional simulated road users
  for (const ru of DEMO_SIMULATED_ROAD_USERS) {
    if (ru.email !== 'road@demo.com') {
      insertUser.run(
        ru.id,
        ru.email,
        passwordHash,
        'roadUser',
        ru.name,
        '+91 98470 00000',
        null,
        null,
        ru.isOptedIn ? 1 : 0,
        now
      );
    }
  }

  console.log('Seeding demo verified vehicle...');
  const insertVehicle = db.prepare(`
    INSERT OR REPLACE INTO vehicles (id, user_id, license_plate, model, color, status, rejection_reason, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const v of DEMO_VEHICLES) {
    insertVehicle.run(
      v.id,
      v.userId,
      v.licensePlate,
      v.model,
      v.color,
      v.status,
      null,
      now,
      now
    );
  }

  // Seed audit log entry
  const insertAudit = db.prepare(`
    INSERT INTO audit_log (id, actor_id, actor_role, action, target_type, target_id, metadata, timestamp)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertAudit.run(
    crypto.randomUUID(),
    'usr-admin-1',
    'admin',
    'DATABASE_SEED',
    'system',
    'emergency_pass',
    JSON.stringify({ seededAt: now, demo: true }),
    now
  );

  console.log('Database successfully seeded with DEMO sample data!');
}

export function seedIfEmpty() {
  initSchema();
  try {
    const row = db.prepare('SELECT count(*) as c FROM users').get() as { c: number } | undefined;
    if (!row || row.c === 0) {
      console.log('Database is empty. Automatically running initial seed...');
      seedDatabase();
    } else {
      console.log(`Database already seeded (${row.c} users present).`);
    }
  } catch (err) {
    console.log('Database uninitialized or error checking users. Running initial seed...');
    seedDatabase();
  }
}

if (require.main === module || process.argv[1]?.includes('seed')) {
  seedDatabase();
}
