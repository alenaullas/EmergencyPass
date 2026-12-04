import crypto from 'crypto';
import { db } from '../db/connection';
import { sseManager } from './sse';
import {
  Trip,
  PoliceStation,
  POLICE_NOTIFICATION_RADIUS_METERS,
  ROAD_USER_NOTIFICATION_RADIUS_METERS,
  POLICE_NOTICE_DISCLAIMER,
  ROAD_USER_ALERT_DISCLAIMER,
  minDistanceToPolyline,
  isAheadOnRemainingRoute,
  calculateHaversineDistance,
  calculateBearing,
  bearingToDirection,
  DEMO_SIMULATED_ROAD_USERS
} from '@emergency-pass/shared';

export class NotificationService {
  /**
   * On trip start: notify all police stations within 3000m of the route.
   */
  static notifyPoliceOnTripStart(trip: Trip) {
    const stations = db.prepare(`
      SELECT id, name, label, latitude, longitude, emergency_contact as emergencyContact
      FROM police_stations
    `).all() as PoliceStation[];

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString(); // 2 hours
    const nowIso = now.toISOString();

    const insertNotice = db.prepare(`
      INSERT OR IGNORE INTO police_notifications (
        id, trip_id, police_station_id, status, distance_to_route_meters, disclaimer, created_at, expires_at
      ) VALUES (?, ?, ?, 'notified', ?, ?, ?, ?)
    `);

    for (const station of stations) {
      const distanceToRoute = minDistanceToPolyline(station.latitude, station.longitude, trip.routePolyline);
      if (distanceToRoute <= POLICE_NOTIFICATION_RADIUS_METERS) {
        const id = `pnotif-${crypto.randomUUID()}`;
        const result = insertNotice.run(
          id,
          trip.id,
          station.id,
          Math.round(distanceToRoute),
          POLICE_NOTICE_DISCLAIMER,
          nowIso,
          expiresAt
        );

        if (result.changes > 0) {
          const notification = {
            id,
            tripId: trip.id,
            policeStationId: station.id,
            status: 'notified',
            distanceToRouteMeters: Math.round(distanceToRoute),
            disclaimer: POLICE_NOTICE_DISCLAIMER,
            createdAt: nowIso,
            expiresAt,
            trip
          };
          sseManager.sendToPoliceStation(station.id, 'POLICE_NOTIFIED', notification);
        }
      }
    }
  }

  /**
   * On each location update:
   * 1. Notify newly in-range police stations, expire passed stations.
   * 2. Alert opted-in road users within 300m of remaining route and ahead of vehicle.
   */
  static updateNotificationsOnLocation(trip: Trip) {
    const now = new Date();
    const nowIso = now.toISOString();

    // 1. Police Notifications
    const stations = db.prepare(`
      SELECT id, name, label, latitude, longitude, emergency_contact as emergencyContact
      FROM police_stations
    `).all() as PoliceStation[];

    const remainingPolyline = trip.routePolyline.slice(trip.currentWaypointIndex);

    for (const station of stations) {
      // Check if existing notification exists
      const existing = db.prepare(`
        SELECT id, status FROM police_notifications
        WHERE trip_id = ? AND police_station_id = ?
      `).get(trip.id, station.id) as { id: string; status: string } | undefined;

      const distToRemainingRoute = minDistanceToPolyline(station.latitude, station.longitude, remainingPolyline);

      if (!existing) {
        // Newly in range?
        if (distToRemainingRoute <= POLICE_NOTIFICATION_RADIUS_METERS) {
          const id = `pnotif-${crypto.randomUUID()}`;
          const expiresAt = new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString();
          db.prepare(`
            INSERT OR IGNORE INTO police_notifications (
              id, trip_id, police_station_id, status, distance_to_route_meters, disclaimer, created_at, expires_at
            ) VALUES (?, ?, ?, 'notified', ?, ?, ?, ?)
          `).run(id, trip.id, station.id, Math.round(distToRemainingRoute), POLICE_NOTICE_DISCLAIMER, nowIso, expiresAt);

          sseManager.sendToPoliceStation(station.id, 'POLICE_NOTIFIED', {
            id,
            tripId: trip.id,
            policeStationId: station.id,
            status: 'notified',
            distanceToRouteMeters: Math.round(distToRemainingRoute),
            disclaimer: POLICE_NOTICE_DISCLAIMER,
            createdAt: nowIso,
            expiresAt,
            trip
          });
        }
      } else if (existing.status === 'notified' || existing.status === 'acknowledged') {
        // Has the vehicle passed this station?
        // Check if station is farther than 3000m from the remaining route, or all remaining waypoints are past it
        if (distToRemainingRoute > POLICE_NOTIFICATION_RADIUS_METERS) {
          db.prepare(`
            UPDATE police_notifications SET status = 'expired' WHERE id = ?
          `).run(existing.id);

          sseManager.sendToPoliceStation(station.id, 'POLICE_NOTIFICATION_EXPIRED', {
            id: existing.id,
            tripId: trip.id,
            policeStationId: station.id,
            status: 'expired'
          });
        }
      }
    }

    // 2. Road Users Alerts
    // Check registered opted-in road users
    const optedInUsers = db.prepare(`
      SELECT id, email, full_name, is_opted_in FROM users WHERE role = 'roadUser' AND is_opted_in = 1
    `).all() as any[];

    // Map each user to their simulated/latest coordinate
    for (const user of optedInUsers) {
      // Find corresponding simulated road user coordinates or default from demo
      const simUser = DEMO_SIMULATED_ROAD_USERS.find(s => s.email === user.email || s.id === user.id);
      if (!simUser) continue;

      const userLat = simUser.latitude;
      const userLng = simUser.longitude;

      // Check if user is ahead on remaining route and within 300m
      const { isAhead, minDistance } = isAheadOnRemainingRoute(
        userLat,
        userLng,
        trip.routePolyline,
        trip.currentWaypointIndex,
        ROAD_USER_NOTIFICATION_RADIUS_METERS
      );

      const existingAlert = db.prepare(`
        SELECT id, status FROM alerts WHERE trip_id = ? AND user_id = ?
      `).get(trip.id, user.id) as { id: string; status: string } | undefined;

      if (isAhead) {
        if (!existingAlert) {
          // Calculate vehicle-to-user distance and direction
          const distVehicleToUser = Math.round(
            calculateHaversineDistance(trip.currentLatitude, trip.currentLongitude, userLat, userLng)
          );
          const bearing = calculateBearing(
            trip.currentLatitude,
            trip.currentLongitude,
            userLat,
            userLng
          );
          const direction = bearingToDirection(bearing);
          const expiresAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString();
          const alertId = `alert-${crypto.randomUUID()}`;

          db.prepare(`
            INSERT OR IGNORE INTO alerts (
              id, trip_id, user_id, status, direction, distance_meters, disclaimer, created_at, expires_at
            ) VALUES (?, ?, ?, 'sent', ?, ?, ?, ?, ?)
          `).run(
            alertId,
            trip.id,
            user.id,
            direction,
            distVehicleToUser,
            ROAD_USER_ALERT_DISCLAIMER,
            nowIso,
            expiresAt
          );

          sseManager.sendToUser(user.id, 'ROAD_USER_ALERT', {
            id: alertId,
            tripId: trip.id,
            userId: user.id,
            status: 'sent',
            direction,
            distanceMeters: distVehicleToUser,
            disclaimer: ROAD_USER_ALERT_DISCLAIMER,
            createdAt: nowIso,
            expiresAt,
            trip
          });
        }
      } else if (existingAlert && existingAlert.status === 'sent') {
        // Vehicle passed the user -> expire alert
        db.prepare(`UPDATE alerts SET status = 'expired' WHERE id = ?`).run(existingAlert.id);
        sseManager.sendToUser(user.id, 'ROAD_USER_ALERT_EXPIRED', {
          id: existingAlert.id,
          tripId: trip.id,
          userId: user.id,
          status: 'expired'
        });
      }
    }
  }

  /**
   * Expire all notifications and alerts on trip cancellation or completion.
   */
  static expireAllOnTripTerminal(tripId: string) {
    // Expire police notifications
    db.prepare(`
      UPDATE police_notifications
      SET status = 'expired'
      WHERE trip_id = ? AND status IN ('notified', 'acknowledged')
    `).run(tripId);

    // Expire alerts
    db.prepare(`
      UPDATE alerts
      SET status = 'expired'
      WHERE trip_id = ? AND status = 'sent'
    `).run(tripId);

    sseManager.broadcast('NOTIFICATIONS_TERMINATED', { tripId });
  }
}
