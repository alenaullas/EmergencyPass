import { LatLng } from './types';

/**
 * Calculates the great-circle distance between two points using the Haversine formula (in meters).
 */
export function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; // Earth's mean radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Calculates bearing from point 1 to point 2 in degrees (0..360).
 */
export function calculateBearing(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const dLam = ((lon2 - lon1) * Math.PI) / 180;

  const y = Math.sin(dLam) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLam);

  const brng = (Math.atan2(y, x) * 180) / Math.PI;
  return (brng + 360) % 360;
}

/**
 * Converts bearing to human-readable compass heading direction.
 */
export function bearingToDirection(bearing: number): string {
  const directions = ['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'];
  const index = Math.round(bearing / 45) % 8;
  return directions[index];
}

/**
 * Calculates perpendicular/minimum distance from a point to a line segment in meters.
 */
export function distanceToSegment(
  pLat: number,
  pLon: number,
  aLat: number,
  aLon: number,
  bLat: number,
  bLon: number
): number {
  const lengthSq = (bLat - aLat) ** 2 + (bLon - aLon) ** 2;
  if (lengthSq === 0) {
    return calculateHaversineDistance(pLat, pLon, aLat, aLon);
  }

  // Projection scalar t on segment AB
  let t = ((pLat - aLat) * (bLat - aLat) + (pLon - aLon) * (bLon - aLon)) / lengthSq;
  t = Math.max(0, Math.min(1, t));

  const projLat = aLat + t * (bLat - aLat);
  const projLon = aLon + t * (bLon - aLon);

  return calculateHaversineDistance(pLat, pLon, projLat, projLon);
}

/**
 * Calculates the minimum distance from a point to a polyline in meters.
 */
export function minDistanceToPolyline(
  lat: number,
  lon: number,
  polyline: [number, number][]
): number {
  if (polyline.length === 0) return Infinity;
  if (polyline.length === 1) {
    return calculateHaversineDistance(lat, lon, polyline[0][0], polyline[0][1]);
  }

  let minDistance = Infinity;
  for (let i = 0; i < polyline.length - 1; i++) {
    const dist = distanceToSegment(
      lat,
      lon,
      polyline[i][0],
      polyline[i][1],
      polyline[i + 1][0],
      polyline[i + 1][1]
    );
    if (dist < minDistance) {
      minDistance = dist;
    }
  }
  return minDistance;
}

/**
 * Checks if a point is within the remaining route ahead of the current vehicle waypoint index,
 * and within the given radius (e.g. 300m for road users).
 */
export function isAheadOnRemainingRoute(
  pointLat: number,
  pointLon: number,
  polyline: [number, number][],
  currentWaypointIdx: number,
  maxDistanceMeters: number
): { isAhead: boolean; minDistance: number; closestWaypointIdx: number } {
  if (polyline.length === 0) {
    return { isAhead: false, minDistance: Infinity, closestWaypointIdx: -1 };
  }

  // Waypoints ahead of or at the vehicle's position
  const remainingPolyline = polyline.slice(currentWaypointIdx);
  if (remainingPolyline.length < 2) {
    // Only destination remaining
    const dist = calculateHaversineDistance(
      pointLat,
      pointLon,
      polyline[polyline.length - 1][0],
      polyline[polyline.length - 1][1]
    );
    return {
      isAhead: dist <= maxDistanceMeters,
      minDistance: dist,
      closestWaypointIdx: polyline.length - 1
    };
  }

  let minDistance = Infinity;
  let closestSubIdx = -1;

  for (let i = 0; i < remainingPolyline.length - 1; i++) {
    const dist = distanceToSegment(
      pointLat,
      pointLon,
      remainingPolyline[i][0],
      remainingPolyline[i][1],
      remainingPolyline[i + 1][0],
      remainingPolyline[i + 1][1]
    );
    if (dist < minDistance) {
      minDistance = dist;
      closestSubIdx = i;
    }
  }

  const isAhead = minDistance <= maxDistanceMeters;
  return {
    isAhead,
    minDistance,
    closestWaypointIdx: currentWaypointIdx + Math.max(0, closestSubIdx)
  };
}
