import { Pool } from 'pg';
import dns from 'dns/promises';
import { seed } from '../data/seed.js';

const connectionString = process.env.SUPABASE_CONNECTION_STRING || process.env.DATABASE_URL;

if (!connectionString) {
  console.warn('No SUPABASE_CONNECTION_STRING or DATABASE_URL found in env; DB calls will fail.');
}

function createPool(connStr) {
  return new Pool({ connectionString: connStr });
}

export let pool = createPool(connectionString);

// Execute a query, with a fallback that tries an IPv4 address if the host is only reachable via IPv6
export async function query(text, params) {
  try {
    const client = await pool.connect();
    try {
      const res = await client.query(text, params);
      return res;
    } finally {
      client.release();
    }
  } catch (err) {
    // If the environment can't reach the DB over IPv6, try resolving an IPv4 address and retry once
    if (err && err.code === 'ENETUNREACH' && connectionString) {
      try {
        const url = new URL(connectionString);
        const host = url.hostname;
        const lookup = await dns.lookup(host, { family: 4 });
        if (lookup && lookup.address) {
          url.hostname = lookup.address;
          const altConn = url.toString();
          const altPool = createPool(altConn);
          const client2 = await altPool.connect();
          try {
            const res2 = await client2.query(text, params);
            return res2;
          } finally {
            client2.release();
            await altPool.end();
          }
        }
      } catch (fallbackErr) {
        console.error('IPv4 fallback failed:', fallbackErr);
      }
    }
    // If we reach here, either the IPv4 fallback didn't work or connection failed for other reasons.
    // Do not throw immediately — upper-level callers may attempt REST fallback. Re-throw to be caught there.
    throw err;
  }
}

// Convenience helpers
export async function getDrones() {
  try {
    const res = await query('SELECT * FROM drones ORDER BY id');
    return res.rows;
  } catch (err) {
    console.warn('DB query failed for getDrones(), attempting REST fallback:', err.code || err.message);
    // REST fallback via Supabase REST API
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_KEY = process.env.SUPABASE_KEY;
    if (SUPABASE_URL && SUPABASE_KEY) {
      const url = `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/drones?select=*`;
      const res = await fetch(url, {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          Accept: 'application/json'
        }
      });
      if (!res.ok) throw new Error(`REST fallback failed: ${res.status} ${res.statusText}`);
      return await res.json();
    }
    // Both DB and REST failed — return seeded demo data if available to keep the UI functional
    console.warn('Both DB and REST fallbacks failed for getDrones(), using seeded demo data');
    return seed.drones || [];
  }
}

export async function getDroneById(id) {
  try {
    const res = await query('SELECT * FROM drones WHERE id = $1', [id]);
    return res.rows[0];
  } catch (err) {
    console.warn('DB query failed for getDroneById(), attempting REST fallback:', err.code || err.message);
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_KEY = process.env.SUPABASE_KEY;
    if (SUPABASE_URL && SUPABASE_KEY) {
      const url = `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/drones?id=eq.${encodeURIComponent(id)}&select=*`;
      const res = await fetch(url, {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          Accept: 'application/json'
        }
      });
      if (!res.ok) throw new Error(`REST fallback failed: ${res.status} ${res.statusText}`);
      const rows = await res.json();
      return rows[0];
    }
    console.warn('Both DB and REST fallbacks failed for getDroneById(), using seeded demo data');
    return (seed.drones || []).find(d => d.id === id) || null;
  }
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
  try {
    const res = await query('SELECT * FROM missions ORDER BY id');
    return res.rows;
  } catch (err) {
    console.warn('DB query failed for getMissions(), attempting REST fallback:', err.code || err.message);
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_KEY = process.env.SUPABASE_KEY;
    if (SUPABASE_URL && SUPABASE_KEY) {
      const url = `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/missions?select=*`;
      const res = await fetch(url, {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          Accept: 'application/json'
        }
      });
      if (!res.ok) throw new Error(`REST fallback failed: ${res.status} ${res.statusText}`);
      return await res.json();
    }
    console.warn('Both DB and REST fallbacks failed for getMissions(), using seeded demo data');
    return seed.missions || [];
  }
}

export async function getMissionById(id) {
  try {
    const res = await query('SELECT * FROM missions WHERE id = $1', [id]);
    return res.rows[0];
  } catch (err) {
    console.warn('DB query failed for getMissionById(), attempting REST fallback:', err.code || err.message);
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_KEY = process.env.SUPABASE_KEY;
    if (SUPABASE_URL && SUPABASE_KEY) {
      const url = `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/missions?id=eq.${encodeURIComponent(id)}&select=*`;
      const res = await fetch(url, {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          Accept: 'application/json'
        }
      });
      if (!res.ok) throw new Error(`REST fallback failed: ${res.status} ${res.statusText}`);
      const rows = await res.json();
      return rows[0];
    }
    console.warn('Both DB and REST fallbacks failed for getMissionById(), using seeded demo data');
    return (seed.missions || []).find(m => m.id === id) || null;
  }
}

export async function createMission(mission) {
  const sql = `INSERT INTO missions(id, name, drone_id, status, progress, pattern, area, altitude, speed, overlap, estimated_duration, elapsed_time, waypoints, start_time, parameters)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING *`;

  // Normalize JSON/JSONB fields to avoid double-encoding issues
  let areaVal = null;
  if (mission.area !== undefined && mission.area !== null) {
    if (typeof mission.area === 'string') {
      try {
        const parsed = JSON.parse(mission.area);
        areaVal = JSON.stringify(parsed);
      } catch (e) {
        areaVal = mission.area;
      }
    } else if (typeof mission.area === 'object') {
      areaVal = JSON.stringify(mission.area);
    } else {
      areaVal = mission.area;
    }
  }

  let waypointsVal = null;
  if (mission.waypoints !== undefined && mission.waypoints !== null) {
    if (typeof mission.waypoints === 'string') {
      try {
        let parsed = JSON.parse(mission.waypoints);
        if (Array.isArray(parsed)) parsed = parsed.map(el => (typeof el === 'string' ? JSON.parse(el) : el));
        waypointsVal = JSON.stringify(parsed);
      } catch (e) {
        waypointsVal = mission.waypoints;
      }
    } else if (Array.isArray(mission.waypoints)) {
      const arr = mission.waypoints.map(el => (typeof el === 'string' ? JSON.parse(el) : el));
      waypointsVal = JSON.stringify(arr);
    } else {
      waypointsVal = mission.waypoints;
    }
  }

  let paramsVal = null;
  if (mission.parameters !== undefined && mission.parameters !== null) {
    if (typeof mission.parameters === 'string') {
      try {
        const parsed = JSON.parse(mission.parameters);
        paramsVal = JSON.stringify(parsed);
      } catch (e) {
        paramsVal = mission.parameters;
      }
    } else if (typeof mission.parameters === 'object') {
      paramsVal = JSON.stringify(mission.parameters);
    } else {
      paramsVal = mission.parameters;
    }
  }

  const startTimeVal = mission.startTime || null;

  const values = [
    mission.id,
    mission.name,
    mission.droneId,
    mission.status,
    mission.progress,
    mission.pattern,
    areaVal,
    mission.altitude,
    mission.speed,
    mission.overlap,
    mission.estimatedDuration,
    mission.elapsedTime,
    waypointsVal,
    startTimeVal,
    paramsVal
  ];

  const res = await query(sql, values);
  return res.rows[0];
}

export async function updateMission(id, fields) {
  const keys = Object.keys(fields);
  if (keys.length === 0) return getMissionById(id);
  const set = keys.map((k, i) => `${k} = $${i + 2}`).join(', ');
  // Normalize values to avoid accidental concatenation/string issues
  const normalize = (v) => {
    if (v === null || v === undefined) return null;
    if (typeof v === 'number') return v;
    if (typeof v === 'string') {
      // if numeric string, return Number
      if (!Number.isNaN(Number(v)) && v.trim() !== '') return Number(v);
      return v;
    }
    if (typeof v === 'object') return JSON.stringify(v);
    return v;
  };
  const values = [id, ...keys.map(k => normalize(fields[k]))];
  const sql = `UPDATE missions SET ${set} WHERE id = $1 RETURNING *`;
  const res = await query(sql, values);
  return res.rows[0];
}

export async function deleteMission(id) {
  // Remove dependent surveys first to satisfy FK constraints
  await query('DELETE FROM surveys WHERE mission_id = $1', [id]);
  await query('DELETE FROM missions WHERE id = $1', [id]);
}

export async function getSurveys() {
  try {
    const res = await query('SELECT * FROM surveys ORDER BY id');
    return res.rows;
  } catch (err) {
    console.warn('DB query failed for getSurveys(), attempting REST fallback:', err.code || err.message);
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_KEY = process.env.SUPABASE_KEY;
    if (SUPABASE_URL && SUPABASE_KEY) {
      const url = `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/surveys?select=*`;
      const res = await fetch(url, {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          Accept: 'application/json'
        }
      });
      if (!res.ok) throw new Error(`REST fallback failed: ${res.status} ${res.statusText}`);
      return await res.json();
    }
    console.warn('Both DB and REST fallbacks failed for getSurveys(), using seeded demo data');
    return seed.surveys || [];
  }
}

export async function getSurveyById(id) {
  try {
    const res = await query('SELECT * FROM surveys WHERE id = $1', [id]);
    return res.rows[0];
  } catch (err) {
    console.warn('DB query failed for getSurveyById(), attempting REST fallback:', err.code || err.message);
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_KEY = process.env.SUPABASE_KEY;
    if (SUPABASE_URL && SUPABASE_KEY) {
      const url = `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/surveys?id=eq.${encodeURIComponent(id)}&select=*`;
      const res = await fetch(url, {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          Accept: 'application/json'
        }
      });
      if (!res.ok) throw new Error(`REST fallback failed: ${res.status} ${res.statusText}`);
      const rows = await res.json();
      return rows[0];
    }
    console.warn('Both DB and REST fallbacks failed for getSurveyById(), using seeded demo data');
    return (seed.surveys || []).find(s => s.id === id) || null;
  }
}
