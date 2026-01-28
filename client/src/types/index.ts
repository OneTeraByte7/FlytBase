export interface Drone {
  id: string;
  name: string;
  model: string;
  status: 'available' | 'in-mission' | 'charging' | 'maintenance';
  battery: number;
  location: Location;
  site: string;
  lastMaintenance: string;
  flightHours: number;
  maxAltitude: number;
  maxSpeed: number;
}

export interface Location {
  lat: number;
  lng: number;
  alt: number;
}

export interface Mission {
  id: string;
  name: string;
  droneId: string;
  status: 'pending' | 'in-progress' | 'paused' | 'completed' | 'aborted';
  progress: number;
  pattern: 'crosshatch' | 'perimeter' | 'grid';
  area: {
    center: { lat: number; lng: number };
    bounds: { lat: number; lng: number }[];
  };
  // DB-backed variants sometimes use stringified JSON or snake_case names
  area_json?: any;
  altitude: number;
  speed: number;
  overlap: number;
  estimatedDuration: number;
  elapsedTime: number;
  waypoints: Location[] | any[] | string;
  waypoints_json?: any;
  startTime: string | null;
  parameters: {
    photoInterval: number;
    videoQuality: string;
    sensors: string[];
  };
}

export interface Survey {
  id: string;
  missionId: string;
  droneId: string;
  name: string;
  site: string;
  date: string;
  duration: number;
  distance: number;
  coverage: number;
  status: 'completed' | 'failed' | 'partial';
  pattern: string;
  imagesCollected: number;
  anomaliesDetected: number;
}

export interface Analytics {
  fleet: {
    total: number;
    available: number;
    inMission: number;
    charging: number;
    maintenance: number;
    avgBattery: number;
  };
  missions: {
    active: number;
    pending: number;
    completed: number;
    total: number;
  };
  surveys: {
    completed: number;
    totalFlightHours: number;
    totalDistance: number;
    totalCoverage: number;
  };
  siteStats: Record<string, { count: number; coverage: number; distance: number }>;
  droneUtilization: Array<{ id: string; name: string; flightHours: number; status: string }>;
}

export interface WebSocketMessage {
  type: string;
  data: any;
}