import { v4 as uuidv4 } from 'uuid';


export const drones = [
  {
    id: 'DRN-001',
    name: 'Falcon Alpha',
    model: 'DJI Matrice 300 RTK',
    status: 'available',
    battery: 95,
    location: { lat: 37.7749, lng: -122.4194, alt: 0 },
    site: 'San Francisco HQ',
    lastMaintenance: '2025-01-15',
    flightHours: 342,
    maxAltitude: 500,
    maxSpeed: 82
  },
  {
    id: 'DRN-002',
    name: 'Eagle Bravo',
    model: 'DJI Mavic 3 Enterprise',
    status: 'in-mission',
    battery: 67,
    location: { lat: 40.7128, lng: -74.0060, alt: 120 },
    site: 'New York Facility',
    lastMaintenance: '2025-01-20',
    flightHours: 218,
    maxAltitude: 500,
    maxSpeed: 75
  },
  {
    id: 'DRN-003',
    name: 'Hawk Charlie',
    model: 'Autel EVO II Pro',
    status: 'available',
    battery: 88,
    location: { lat: 34.0522, lng: -118.2437, alt: 0 },
    site: 'Los Angeles Center',
    lastMaintenance: '2025-01-18',
    flightHours: 156,
    maxAltitude: 460,
    maxSpeed: 72
  },
  {
    id: 'DRN-004',
    name: 'Phoenix Delta',
    model: 'DJI Matrice 300 RTK',
    status: 'charging',
    battery: 34,
    location: { lat: 41.8781, lng: -87.6298, alt: 0 },
    site: 'Chicago Depot',
    lastMaintenance: '2025-01-10',
    flightHours: 289,
    maxAltitude: 500,
    maxSpeed: 82
  },
  {
    id: 'DRN-005',
    name: 'Raven Echo',
    model: 'Skydio X10',
    status: 'available',
    battery: 91,
    location: { lat: 29.7604, lng: -95.3698, alt: 0 },
    site: 'Houston Operations',
    lastMaintenance: '2025-01-22',
    flightHours: 98,
    maxAltitude: 480,
    maxSpeed: 68
  },
  {
    id: 'DRN-006',
    name: 'Osprey Foxtrot',
    model: 'DJI Mavic 3 Enterprise',
    status: 'maintenance',
    battery: 0,
    location: { lat: 33.4484, lng: -112.0740, alt: 0 },
    site: 'Phoenix Service Center',
    lastMaintenance: '2025-01-25',
    flightHours: 412,
    maxAltitude: 500,
    maxSpeed: 75
  }
];

export const missions = [
  {
    id: uuidv4(),
    name: 'Infrastructure Inspection Q1',
    droneId: 'DRN-002',
    status: 'in-progress',
    progress: 42,
    pattern: 'crosshatch',
    area: {
      center: { lat: 40.7128, lng: -74.0060 },
      bounds: [
        { lat: 40.7148, lng: -74.0080 },
        { lat: 40.7108, lng: -74.0080 },
        { lat: 40.7108, lng: -74.0040 },
        { lat: 40.7148, lng: -74.0040 }
      ]
    },
    altitude: 120,
    speed: 45,
    overlap: 75,
    estimatedDuration: 28,
    elapsedTime: 12,
    waypoints: generateWaypoints(40.7128, -74.0060, 'crosshatch'),
    startTime: new Date(Date.now() - 720000).toISOString(),
    parameters: {
      photoInterval: 2,
      videoQuality: '4K',
      sensors: ['RGB', 'Thermal']
    }
  }
];

export const surveys = [
  {
    id: uuidv4(),
    missionId: missions[0]?.id,
    droneId: 'DRN-001',
    name: 'Solar Farm Inspection - December',
    site: 'San Francisco HQ',
    date: '2024-12-15',
    duration: 34,
    distance: 12.4,
    coverage: 45.2,
    status: 'completed',
    pattern: 'crosshatch',
    imagesCollected: 234,
    anomaliesDetected: 3
  },
  {
    id: uuidv4(),
    missionId: missions[0]?.id,
    droneId: 'DRN-003',
    name: 'Perimeter Security Patrol',
    site: 'Los Angeles Center',
    date: '2025-01-05',
    duration: 18,
    distance: 6.8,
    coverage: 22.1,
    status: 'completed',
    pattern: 'perimeter',
    imagesCollected: 89,
    anomaliesDetected: 0
  }
];

function generateWaypoints(lat, lng, pattern) {
  const waypoints = [];
  const offset = 0.002;
  
  if (pattern === 'crosshatch') {
    for (let i = 0; i < 8; i++) {
      waypoints.push({
        lat: lat + (i % 2 === 0 ? offset : -offset),
        lng: lng + (i * offset * 0.5),
        alt: 120
      });
    }
  } else if (pattern === 'perimeter') {
    const angles = [0, 90, 180, 270, 0];
    angles.forEach(angle => {
      const rad = (angle * Math.PI) / 180;
      waypoints.push({
        lat: lat + Math.cos(rad) * offset,
        lng: lng + Math.sin(rad) * offset,
        alt: 100
      });
    });
  }
  
  return waypoints;
}

export function generateId(prefix = 'DRN') {
  const num = Math.floor(Math.random() * 900) + 100;
  return `${prefix}-${num}`;
}

// Service-style API used by routes
export async function fetchDrones() {
  return drones;
}

export async function fetchDroneById(id) {
  return drones.find(d => d.id === id) || null;
}

export async function updateDroneData(id, fields) {
  const d = drones.find(x => x.id === id);
  if (!d) return null;
  Object.assign(d, fields);
  return d;
}

export async function fetchMissions() {
  return missions;
}

export async function fetchMissionById(id) {
  return missions.find(m => m.id === id) || null;
}

export async function createMissionData(mission) {
  const rec = Object.assign({ id: uuidv4(), progress: 0 }, mission);
  missions.push(rec);
  return rec;
}

export async function updateMissionData(id, fields) {
  const m = missions.find(x => x.id === id);
  if (!m) return null;
  Object.assign(m, fields);
  return m;
}

export async function deleteMissionData(id) {
  const idx = missions.findIndex(m => m.id === id);
  if (idx !== -1) missions.splice(idx, 1);
}

export async function fetchSurveys() {
  return surveys;
}

export async function fetchSurveyById(id) {
  return surveys.find(s => s.id === id) || null;
}

export function isUsingDatabase() { return false; }
export async function retryDatabaseConnection() { return false; }