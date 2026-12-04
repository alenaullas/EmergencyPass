import { Hospital, PoliceStation, LatLng } from './types';

export const POLICE_NOTIFICATION_RADIUS_METERS = 3000;
export const ROAD_USER_NOTIFICATION_RADIUS_METERS = 300;
export const ROAD_USER_LOCATION_STALE_SECONDS = 30;

export const ROAD_USER_ALERT_DISCLAIMER = 'Stay alert and give way only when safe and lawful.';
export const POLICE_NOTICE_DISCLAIMER = 'Demo notification. Not a replacement for emergency services.';

export const DEMO_CENTER: LatLng = {
  latitude: 8.5241,
  longitude: 76.9366
};

// 30 sequential route waypoints ending at Hospital 1 (8.5241, 76.9366)
export const DEMO_ROUTE_POLYLINE: [number, number][] = [
  [8.4750, 76.9680], // 0: Start point (Karamana / Pappanamcode area)
  [8.4780, 76.9660], // 1
  [8.4810, 76.9640], // 2
  [8.4840, 76.9625], // 3
  [8.4870, 76.9610], // 4
  [8.4900, 76.9595], // 5
  [8.4925, 76.9580], // 6
  [8.4950, 76.9565], // 7 (near Police Station 2)
  [8.4975, 76.9548], // 8
  [8.5000, 76.9530], // 9
  [8.5020, 76.9515], // 10
  [8.5040, 76.9500], // 11
  [8.5065, 76.9485], // 12
  [8.5090, 76.9470], // 13 (Thampanoor approach)
  [8.5115, 76.9455], // 14
  [8.5135, 76.9442], // 15
  [8.5155, 76.9430], // 16
  [8.5170, 76.9418], // 17
  [8.5185, 76.9405], // 18
  [8.5198, 76.9395], // 19
  [8.5210, 76.9385], // 20
  [8.5218, 76.9378], // 21 (near Police Station 1)
  [8.5225, 76.9373], // 22
  [8.5230, 76.9370], // 23
  [8.5235, 76.9368], // 24
  [8.5238, 76.9367], // 25
  [8.5240, 76.9366], // 26
  [8.5241, 76.9366]  // 27: End point (Hospital 1)
];

export const DEMO_HOSPITALS: Hospital[] = [
  {
    id: 'hosp-001',
    name: 'Sample Hospital 1',
    label: 'Sample data - DEMO',
    latitude: 8.5241,
    longitude: 76.9366,
    emergencyContact: '+91 471 000 0001',
    availableBeds: 14
  },
  {
    id: 'hosp-002',
    name: 'Sample Hospital 2',
    label: 'Sample data - DEMO',
    latitude: 8.5080,
    longitude: 76.9530,
    emergencyContact: '+91 471 000 0002',
    availableBeds: 8
  },
  {
    id: 'hosp-003',
    name: 'Sample Hospital 3',
    label: 'Sample data - DEMO',
    latitude: 8.4900,
    longitude: 76.9650,
    emergencyContact: '+91 471 000 0003',
    availableBeds: 21
  },
  {
    id: 'hosp-004',
    name: 'Sample Hospital 4',
    label: 'Sample data - DEMO',
    latitude: 8.5450,
    longitude: 76.9200,
    emergencyContact: '+91 471 000 0004',
    availableBeds: 5
  }
];

export const DEMO_POLICE_STATIONS: PoliceStation[] = [
  {
    id: 'ps-001',
    name: 'Sample Police Station 1',
    label: 'Sample data - DEMO',
    latitude: 8.5200,
    longitude: 76.9380, // ~480m from route end / Hospital 1 (Within 3000m)
    emergencyContact: '+91 471 100 0001'
  },
  {
    id: 'ps-002',
    name: 'Sample Police Station 2',
    label: 'Sample data - DEMO',
    latitude: 8.4950,
    longitude: 76.9585, // ~220m from waypoint 7 (Within 3000m)
    emergencyContact: '+91 471 100 0002'
  },
  {
    id: 'ps-003',
    name: 'Sample Police Station 3',
    label: 'Sample data - DEMO',
    latitude: 8.5020,
    longitude: 76.9280, // ~2500m from route (Within 3000m)
    emergencyContact: '+91 471 100 0003'
  },
  {
    id: 'ps-004',
    name: 'Sample Police Station 4',
    label: 'Sample data - DEMO',
    latitude: 8.5700,
    longitude: 76.9800, // ~6800m from route (Outside 3000m notification radius)
    emergencyContact: '+91 471 100 0004'
  }
];

export interface SimulatedRoadUser {
  id: string;
  name: string;
  email: string;
  latitude: number;
  longitude: number;
  isOptedIn: boolean;
}

export const DEMO_SIMULATED_ROAD_USERS: SimulatedRoadUser[] = [
  {
    id: 'ru-001',
    name: 'Sample Commuter 1 (DEMO)',
    email: 'road@demo.com', // Main road user account
    latitude: 8.4910,
    longitude: 76.9590, // Near waypoint 5 (within 100m)
    isOptedIn: true
  },
  {
    id: 'ru-002',
    name: 'Sample Commuter 2 (DEMO)',
    email: 'road2@demo.com',
    latitude: 8.5010,
    longitude: 76.9525, // Near waypoint 9-10 (within 120m)
    isOptedIn: true
  },
  {
    id: 'ru-003',
    name: 'Sample Commuter 3 (DEMO)',
    email: 'road3@demo.com',
    latitude: 8.5120,
    longitude: 76.9450, // Near waypoint 14 (within 100m)
    isOptedIn: true
  },
  {
    id: 'ru-004',
    name: 'Sample Commuter 4 (DEMO)',
    email: 'road4@demo.com',
    latitude: 8.5180,
    longitude: 76.9410, // Near waypoint 18 (within 90m)
    isOptedIn: true
  },
  {
    id: 'ru-005',
    name: 'Sample Commuter 5 (DEMO)',
    email: 'road5@demo.com',
    latitude: 8.5220,
    longitude: 76.9375, // Near waypoint 21 (within 80m)
    isOptedIn: true
  },
  {
    id: 'ru-006',
    name: 'Sample Commuter 6 (DEMO)',
    email: 'road6@demo.com',
    latitude: 8.4800,
    longitude: 76.9650, // Near waypoint 1-2 (within 150m)
    isOptedIn: true
  }
];

export const DEMO_USERS = [
  {
    id: 'usr-driver-1',
    email: 'driver@demo.com',
    password: 'Demo@1234',
    role: 'driver' as const,
    fullName: 'Demo Driver (DEMO)',
    phone: '+91 98470 12345'
  },
  {
    id: 'usr-road-1',
    email: 'road@demo.com',
    password: 'Demo@1234',
    role: 'roadUser' as const,
    fullName: 'Demo Road User (DEMO)',
    phone: '+91 98470 23456',
    isOptedIn: true
  },
  {
    id: 'usr-hospital-1',
    email: 'hospital@demo.com',
    password: 'Demo@1234',
    role: 'hospital' as const,
    fullName: 'Demo Hospital Staff (DEMO)',
    hospitalId: 'hosp-001'
  },
  {
    id: 'usr-police-1',
    email: 'police@demo.com',
    password: 'Demo@1234',
    role: 'police' as const,
    fullName: 'Demo Police Officer (DEMO)',
    policeStationId: 'ps-001'
  },
  {
    id: 'usr-admin-1',
    email: 'admin@demo.com',
    password: 'Demo@1234',
    role: 'admin' as const,
    fullName: 'Demo System Admin (DEMO)'
  }
];

export const DEMO_VEHICLES = [
  {
    id: 'veh-001',
    userId: 'usr-driver-1',
    licensePlate: 'KL-01-EM-1008 (DEMO)',
    model: 'Toyota Innova Crysta (DEMO)',
    color: 'White',
    status: 'verified' as const
  }
];
