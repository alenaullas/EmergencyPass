import { db } from './connection';

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS hospitals (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      label TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      emergency_contact TEXT NOT NULL,
      available_beds INTEGER DEFAULT 10
    );

    CREATE TABLE IF NOT EXISTS police_stations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      label TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      emergency_contact TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('driver', 'roadUser', 'hospital', 'police', 'admin')),
      full_name TEXT NOT NULL,
      phone TEXT,
      hospital_id TEXT REFERENCES hospitals(id),
      police_station_id TEXT REFERENCES police_stations(id),
      is_opted_in INTEGER DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS vehicles (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      license_plate TEXT NOT NULL,
      model TEXT NOT NULL,
      color TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('pending', 'verified', 'rejected')),
      rejection_reason TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS trips (
      id TEXT PRIMARY KEY,
      driver_id TEXT NOT NULL REFERENCES users(id),
      vehicle_id TEXT NOT NULL REFERENCES vehicles(id),
      hospital_id TEXT NOT NULL REFERENCES hospitals(id),
      status TEXT NOT NULL CHECK(status IN ('active', 'completed', 'cancelled')),
      hospital_status TEXT NOT NULL CHECK(hospital_status IN ('requested', 'acknowledged', 'arrived')),
      idempotency_key TEXT UNIQUE NOT NULL,
      start_latitude REAL NOT NULL,
      start_longitude REAL NOT NULL,
      current_latitude REAL NOT NULL,
      current_longitude REAL NOT NULL,
      current_heading REAL,
      current_speed REAL,
      destination_latitude REAL NOT NULL,
      destination_longitude REAL NOT NULL,
      route_polyline_json TEXT NOT NULL,
      current_waypoint_index INTEGER DEFAULT 0,
      estimated_eta_seconds INTEGER DEFAULT 600,
      is_demo INTEGER DEFAULT 0,
      last_location_updated_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      ended_at TEXT,
      cancel_reason TEXT
    );

    CREATE TABLE IF NOT EXISTS police_notifications (
      id TEXT PRIMARY KEY,
      trip_id TEXT NOT NULL REFERENCES trips(id),
      police_station_id TEXT NOT NULL REFERENCES police_stations(id),
      status TEXT NOT NULL CHECK(status IN ('notified', 'acknowledged', 'cleared', 'expired')),
      distance_to_route_meters REAL NOT NULL,
      disclaimer TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      acknowledged_at TEXT,
      cleared_at TEXT,
      UNIQUE(trip_id, police_station_id)
    );

    CREATE TABLE IF NOT EXISTS alerts (
      id TEXT PRIMARY KEY,
      trip_id TEXT NOT NULL REFERENCES trips(id),
      user_id TEXT NOT NULL REFERENCES users(id),
      status TEXT NOT NULL CHECK(status IN ('sent', 'expired')),
      direction TEXT NOT NULL,
      distance_meters REAL NOT NULL,
      disclaimer TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      UNIQUE(trip_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS incidents (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      trip_id TEXT REFERENCES trips(id),
      reason TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('pending', 'reviewed', 'dismissed')),
      review_notes TEXT,
      reviewed_by TEXT REFERENCES users(id),
      reviewed_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_log (
      id TEXT PRIMARY KEY,
      actor_id TEXT NOT NULL REFERENCES users(id),
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      metadata TEXT,
      timestamp TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_trips_driver_status ON trips(driver_id, status);
    CREATE INDEX IF NOT EXISTS idx_trips_status ON trips(status);
    CREATE INDEX IF NOT EXISTS idx_trips_hospital ON trips(hospital_id, status);
    CREATE INDEX IF NOT EXISTS idx_police_notifications_trip ON police_notifications(trip_id);
    CREATE INDEX IF NOT EXISTS idx_police_notifications_station ON police_notifications(police_station_id, status);
    CREATE INDEX IF NOT EXISTS idx_alerts_user ON alerts(user_id, status);
    CREATE INDEX IF NOT EXISTS idx_alerts_trip ON alerts(trip_id);
    CREATE INDEX IF NOT EXISTS idx_incidents_user ON incidents(user_id);
  `);
}
