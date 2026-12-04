import { describe, it, expect } from 'vitest';
import {
  calculateHaversineDistance,
  calculateBearing,
  bearingToDirection,
  distanceToSegment,
  minDistanceToPolyline,
  isAheadOnRemainingRoute,
  DEMO_ROUTE_POLYLINE,
  POLICE_NOTIFICATION_RADIUS_METERS,
  ROAD_USER_NOTIFICATION_RADIUS_METERS
} from '@emergency-pass/shared';

describe('Geographic Calculations & Haversine Distance', () => {
  it('calculates zero distance for identical coordinates', () => {
    const dist = calculateHaversineDistance(8.5241, 76.9366, 8.5241, 76.9366);
    expect(dist).toBe(0);
  });

  it('calculates symmetric haversine distance between two locations', () => {
    const lat1 = 8.5241, lon1 = 76.9366; // Thiruvananthapuram centre
    const lat2 = 8.4750, lon2 = 76.9680; // Start area

    const dist1 = calculateHaversineDistance(lat1, lon1, lat2, lon2);
    const dist2 = calculateHaversineDistance(lat2, lon2, lat1, lon1);

    expect(dist1).toBeGreaterThan(5000); // ~6.5 km
    expect(dist1).toBeLessThan(8000);
    expect(dist1).toBeCloseTo(dist2, 1);
  });

  it('computes bearings and compass headings accurately', () => {
    const bearingNorth = calculateBearing(8.0, 76.0, 9.0, 76.0);
    expect(bearingNorth).toBeCloseTo(0, 1);
    expect(bearingToDirection(bearingNorth)).toBe('North');

    const bearingEast = calculateBearing(8.0, 76.0, 8.0, 77.0);
    expect(bearingEast).toBeCloseTo(90, 0);
    expect(bearingToDirection(bearingEast)).toBe('East');
  });

  it('computes perpendicular distance to polyline and segment', () => {
    const pLat = 8.5200, pLon = 76.9380;
    const dist = minDistanceToPolyline(pLat, pLon, DEMO_ROUTE_POLYLINE);
    // Near Hospital 1 / waypoint 21, distance should be < 1000m
    expect(dist).toBeLessThan(1000);
  });

  it('distinguishes points ahead on remaining route from points passed', () => {
    // Point near waypoint 20 (ahead when vehicle is at waypoint 0)
    const aheadPointLat = 8.5210;
    const aheadPointLon = 76.9385;

    const aheadCheck = isAheadOnRemainingRoute(
      aheadPointLat,
      aheadPointLon,
      DEMO_ROUTE_POLYLINE,
      0, // vehicle at start
      ROAD_USER_NOTIFICATION_RADIUS_METERS
    );
    expect(aheadCheck.isAhead).toBe(true);

    // When vehicle has already passed waypoint 20 (vehicle at waypoint 25)
    const passedCheck = isAheadOnRemainingRoute(
      aheadPointLat,
      aheadPointLon,
      DEMO_ROUTE_POLYLINE,
      25, // vehicle past waypoint 20
      ROAD_USER_NOTIFICATION_RADIUS_METERS
    );
    expect(passedCheck.isAhead).toBe(false);
  });
});
