import { Pool } from 'pg';

const connectionString = process.env.SUPABASE_CONNECTION_STRING || process.env.DATABASE_URL;

if (!connectionString) {
  console.warn('No SUPABASE_CONNECTION_STRING or DATABASE_URL found in env; DB calls will fail.');
}

export const pool = new Pool({ connectionString });

export async function query(text, params) {
  const client = await pool.connect();
  try {
    const res = await client.query(text, params);
    return res;
  } finally {
    client.release();
  }
}

// Convenience helpers
export async function getDrones() {
  const res = await query('SELECT * FROM drones ORDER BY id');
  return res.rows;
}

export async function getDroneById(id) {
  const res = await query('SELECT * FROM drones WHERE id = $1', [id]);
  return res.rows[0];
}

export async function updateDrone(id, fields) {
  const keys = Object.keys(fields);
  if (keys.length === 0) return getDroneById(id);
  const set = keys.map((k, i) => `${k} = $${i + 2}`).join(', ');
  const values = [id, ...keys.map(k => fields[k])];
  const sql = `UPDATE drones SET ${set} WHERE id = $1 RETURNING *`;
  const res = await query(sql, values);
  return res.rows[0];
}

export async function getMissions() {
  const res = await query('SELECT * FROM missions ORDER BY id');
  return res.rows;
}

export async function getMissionById(id) {
  const res = await query('SELECT * FROM missions WHERE id = $1', [id]);
  return res.rows[0];
}

export async function createMission(mission) {
  const sql = `INSERT INTO missions(id, name, drone_id, status, progress, pattern, area, altitude, speed, overlap, estimated_duration, elapsed_time, waypoints, start_time, parameters)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING *`;
  const values = [
    mission.id,
    mission.name,
    mission.droneId,
    mission.status,
    mission.progress,
    mission.pattern,
    mission.area,
    mission.altitude,
    mission.speed,
    mission.overlap,
    mission.estimatedDuration,
    mission.elapsedTime,
    mission.waypoints,
    mission.startTime,
    mission.parameters
  ];
  const res = await query(sql, values);
  return res.rows[0];
}

export async function updateMission(id, fields) {
  const keys = Object.keys(fields);
  if (keys.length === 0) return getMissionById(id);
  const set = keys.map((k, i) => `${k} = $${i + 2}`).join(', ');
  const values = [id, ...keys.map(k => fields[k])];
  const sql = `UPDATE missions SET ${set} WHERE id = $1 RETURNING *`;
  const res = await query(sql, values);
  return res.rows[0];
}

export async function deleteMission(id) {
  await query('DELETE FROM missions WHERE id = $1', [id]);
}

export async function getSurveys() {
  const res = await query('SELECT * FROM surveys ORDER BY id');
  return res.rows;
}

export async function getSurveyById(id) {
  const res = await query('SELECT * FROM surveys WHERE id = $1', [id]);
  return res.rows[0];
}
