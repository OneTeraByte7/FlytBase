-- Supabase / Postgres schema for FlytBase demo
-- Run this in your Supabase SQL editor to create tables and seed initial data

-- Create drones table
CREATE TABLE IF NOT EXISTS drones (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  model TEXT,
  status TEXT,
  battery INTEGER,
  location JSONB,
  site TEXT,
  last_maintenance DATE,
  flight_hours INTEGER,
  max_altitude INTEGER,
  max_speed INTEGER
);

-- Create missions table
CREATE TABLE IF NOT EXISTS missions (
  id TEXT PRIMARY KEY,
  name TEXT,
  drone_id TEXT REFERENCES drones(id),
  status TEXT,
  progress NUMERIC,
  pattern TEXT,
  area JSONB,
  altitude INTEGER,
  speed NUMERIC,
  overlap INTEGER,
  estimated_duration INTEGER,
  elapsed_time NUMERIC,
  waypoints JSONB,
  start_time TIMESTAMPTZ,
  parameters JSONB
);

-- Create surveys table
CREATE TABLE IF NOT EXISTS surveys (
  id TEXT PRIMARY KEY,
  mission_id TEXT REFERENCES missions(id),
  drone_id TEXT REFERENCES drones(id),
  name TEXT,
  site TEXT,
  date DATE,
  duration INTEGER,
  distance NUMERIC,
  coverage NUMERIC,
  status TEXT,
  pattern TEXT,
  images_collected INTEGER,
  anomalies_detected INTEGER
);

-- Seed drones
INSERT INTO drones (id, name, model, status, battery, location, site, last_maintenance, flight_hours, max_altitude, max_speed)
VALUES
('DRN-001','Falcon Alpha','DJI Matrice 300 RTK','available',95,'{"lat":37.7749,"lng":-122.4194,"alt":0}','San Francisco HQ','2025-01-15',342,500,82),
('DRN-002','Eagle Bravo','DJI Mavic 3 Enterprise','in-mission',67,'{"lat":40.7128,"lng":-74.0060,"alt":120}','New York Facility','2025-01-20',218,500,75),
('DRN-003','Hawk Charlie','Autel EVO II Pro','available',88,'{"lat":34.0522,"lng":-118.2437,"alt":0}','Los Angeles Center','2025-01-18',156,460,72),
('DRN-004','Phoenix Delta','DJI Matrice 300 RTK','charging',34,'{"lat":41.8781,"lng":-87.6298,"alt":0}','Chicago Depot','2025-01-10',289,500,82),
('DRN-005','Raven Echo','Skydio X10','available',91,'{"lat":29.7604,"lng":-95.3698,"alt":0}','Houston Operations','2025-01-22',98,480,68),
('DRN-006','Osprey Foxtrot','DJI Mavic 3 Enterprise','maintenance',0,'{"lat":33.4484,"lng":-112.0740,"alt":0}','Phoenix Service Center','2025-01-25',412,500,75)
ON CONFLICT (id) DO NOTHING;

-- Seed a sample mission (use a stable id for reproducibility)
INSERT INTO missions (id, name, drone_id, status, progress, pattern, area, altitude, speed, overlap, estimated_duration, elapsed_time, waypoints, start_time, parameters)
VALUES (
  'MIS-001',
  'Infrastructure Inspection Q1',
  'DRN-002',
  'in-progress',
  42,
  'crosshatch',
  '{"center":{"lat":40.7128,"lng":-74.0060},"bounds":[{"lat":40.7148,"lng":-74.0080},{"lat":40.7108,"lng":-74.0080},{"lat":40.7108,"lng":-74.0040},{"lat":40.7148,"lng":-74.0040}]}'::jsonb,
  120,
  45,
  75,
  28,
  12,
  '[{"lat":40.7148,"lng":-74.0060,"alt":120},{"lat":40.7128,"lng":-74.0055,"alt":120},{"lat":40.7108,"lng":-74.0050,"alt":120}]'::jsonb,
  now() - interval '12 minutes',
  '{"photoInterval":2,"videoQuality":"4K","sensors":["RGB","Thermal"]}'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- Seed surveys
INSERT INTO surveys (id, mission_id, drone_id, name, site, date, duration, distance, coverage, status, pattern, images_collected, anomalies_detected)
VALUES
  ('SURV-001','MIS-001','DRN-001','Solar Farm Inspection - December','San Francisco HQ','2024-12-15',34,12.4,45.2,'completed','crosshatch',234,3),
  ('SURV-002','MIS-001','DRN-003','Perimeter Security Patrol','Los Angeles Center','2025-01-05',18,6.8,22.1,'completed','perimeter',89,0)
ON CONFLICT (id) DO NOTHING;

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_drones_site ON drones(site);
CREATE INDEX IF NOT EXISTS idx_missions_drone ON missions(drone_id);
CREATE INDEX IF NOT EXISTS idx_surveys_site ON surveys(site);

-- End of schema
