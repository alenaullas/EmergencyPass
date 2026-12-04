export type UserRole = 'driver' | 'roadUser' | 'hospital' | 'police' | 'admin';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
  phone?: string;
  hospitalId?: string | null;
  policeStationId?: string | null;
  isOptedIn?: boolean;
  createdAt: string;
}

export type VehicleStatus = 'pending' | 'verified' | 'rejected';

export interface Vehicle {
  id: string;
  userId: string;
  licensePlate: string;
  model: string;
  color: string;
  status: VehicleStatus;
  rejectionReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Hospital {
  id: string;
  name: string;
  label: string;
  latitude: number;
  longitude: number;
  emergencyContact: string;
  availableBeds?: number;
  distanceMeters?: number;
}

export interface PoliceStation {
  id: string;
  name: string;
  label: string;
  latitude: number;
  longitude: number;
  emergencyContact: string;
  distanceMeters?: number;
}

export type TripStatus = 'active' | 'completed' | 'cancelled';
export type HospitalTripStatus = 'requested' | 'acknowledged' | 'arrived';

export interface TripLocation {
  latitude: number;
  longitude: number;
  heading?: number;
  speed?: number;
  timestamp: string;
  accuracy?: number;
  isDemo?: boolean;
}

export interface Trip {
  id: string;
  driverId: string;
  vehicleId: string;
  hospitalId: string;
  status: TripStatus;
  hospitalStatus: HospitalTripStatus;
  idempotencyKey: string;
  startLatitude: number;
  startLongitude: number;
  currentLatitude: number;
  currentLongitude: number;
  currentHeading?: number;
  currentSpeed?: number;
  destinationLatitude: number;
  destinationLongitude: number;
  routePolyline: [number, number][];
  currentWaypointIndex: number;
  estimatedEtaSeconds: number;
  isDemo: boolean;
  lastLocationUpdatedAt: string;
  createdAt: string;
  endedAt?: string | null;
  cancelReason?: string | null;
}

export type PoliceNotificationStatus = 'notified' | 'acknowledged' | 'cleared' | 'expired';

export interface PoliceNotification {
  id: string;
  tripId: string;
  policeStationId: string;
  status: PoliceNotificationStatus;
  distanceToRouteMeters: number;
  disclaimer: string;
  createdAt: string;
  expiresAt: string;
  acknowledgedAt?: string | null;
  clearedAt?: string | null;
  // Joined fields for convenience
  trip?: Trip;
  vehicle?: Vehicle;
  policeStation?: PoliceStation;
}

export type AlertStatus = 'sent' | 'expired';

export interface RoadUserAlert {
  id: string;
  tripId: string;
  userId: string;
  status: AlertStatus;
  direction: string;
  distanceMeters: number;
  disclaimer: string;
  createdAt: string;
  expiresAt: string;
  trip?: Trip;
}

export type IncidentStatus = 'pending' | 'reviewed' | 'dismissed';

export interface Incident {
  id: string;
  userId: string;
  tripId?: string | null;
  reason: string;
  status: IncidentStatus;
  reviewNotes?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorRole: UserRole;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: string | null;
  timestamp: string;
}

export interface LatLng {
  latitude: number;
  longitude: number;
}
