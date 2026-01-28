import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { fetchMissions, fetchDrones, fetchDroneById } from '../services/store.js';
import { createMission, updateMission, getMissionById, deleteMission, updateDrone } from '../services/db.js';
import { broadcast } from '../server.js';

const router = express.Router();

// Get all missions
router.get('/', async (req, res) => {
  try {
    const missions = await fetchMissions();
    // map DB snake_case to client camelCase
    const mapped = missions.map(m => ({
      id: m.id,
      name: m.name,
      droneId: m.drone_id,
      status: m.status,
      progress: Number(m.progress) || 0,
      pattern: m.pattern,
      area: m.area || m.area_json || null,
      altitude: m.altitude || m.alt,
      speed: Number(m.speed) || 0,
      overlap: Number(m.overlap) || 0,
      estimatedDuration: Number(m.estimated_duration) || m.estimatedDuration || 0,
      elapsedTime: Number(m.elapsed_time) || m.elapsedTime || 0,
      waypoints: m.waypoints || m.waypoints_json || [],
      startTime: m.start_time ? new Date(m.start_time).toISOString() : m.startTime || null,
      parameters: m.parameters || m.params || {}
    }));
    res.json(mapped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch missions' });
  }
});

// Get single mission
router.get('/:id', async (req, res) => {
  try {
    const m = await getMissionById(req.params.id);
    if (!m) return res.status(404).json({ error: 'Mission not found' });
    const mission = {
      id: m.id,
      name: m.name,
      droneId: m.drone_id,
      status: m.status,
      progress: Number(m.progress) || 0,
      pattern: m.pattern,
      area: m.area || m.area_json || null,
      altitude: m.altitude || m.alt,
      speed: Number(m.speed) || 0,
      overlap: Number(m.overlap) || 0,
      estimatedDuration: Number(m.estimated_duration) || m.estimatedDuration || 0,
      elapsedTime: Number(m.elapsed_time) || m.elapsedTime || 0,
      waypoints: m.waypoints || m.waypoints_json || [],
      startTime: m.start_time ? new Date(m.start_time).toISOString() : m.startTime || null,
      parameters: m.parameters || m.params || {}
    };
    res.json(mission);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch mission' });
  }
});

// Create new mission
router.post('/', async (req, res) => {
  try {
    const { name, droneId, area, altitude, speed, overlap, pattern, parameters } = req.body;
    const drone = await fetchDroneById(droneId);
    if (!drone) return res.status(404).json({ error: 'Drone not found' });
    if (drone.status !== 'available') return res.status(400).json({ error: 'Drone not available' });

    const waypoints = generateWaypoints(area.center, pattern);
    const estimatedDuration = calculateDuration(waypoints, speed);

    const mission = {
      id: uuidv4(),
      name,
      droneId,
      status: 'pending',
      progress: 0,
      pattern,
      area,
      altitude,
      speed,
      overlap,
      estimatedDuration,
      elapsedTime: 0,
      waypoints,
      startTime: null,
      parameters
    };

    const created = await createMission(mission);
    // mark drone as in-mission
    await updateDrone(droneId, { status: 'in-mission' });

    // map created mission row to client shape
    const createdMapped = {
      id: created.id,
      name: created.name,
      droneId: created.drone_id,
      status: created.status,
      progress: Number(created.progress) || 0,
      pattern: created.pattern,
      area: created.area || created.area_json || mission.area,
      altitude: created.altitude || created.alt,
      speed: Number(created.speed) || mission.speed,
      overlap: Number(created.overlap) || mission.overlap,
      estimatedDuration: Number(created.estimated_duration) || mission.estimatedDuration,
      elapsedTime: Number(created.elapsed_time) || 0,
      waypoints: created.waypoints || mission.waypoints,
      startTime: created.start_time ? new Date(created.start_time).toISOString() : mission.startTime,
      parameters: created.parameters || mission.parameters
    };

    broadcast({ type: 'MISSION_CREATED', data: createdMapped });
    res.status(201).json(createdMapped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create mission' });
  }
});

// Start mission
router.post('/:id/start', async (req, res) => {
  try {
    const mission = await getMissionById(req.params.id);
    if (!mission) return res.status(404).json({ error: 'Mission not found' });

    const updated = await updateMission(req.params.id, { status: 'in-progress', start_time: new Date().toISOString() });
    const mapped = {
      id: updated.id,
      name: updated.name,
      droneId: updated.drone_id,
      status: updated.status,
      progress: Number(updated.progress) || 0,
      pattern: updated.pattern,
      area: updated.area || updated.area_json || null,
      altitude: updated.altitude || updated.alt,
      speed: Number(updated.speed) || 0,
      overlap: Number(updated.overlap) || 0,
      estimatedDuration: Number(updated.estimated_duration) || updated.estimatedDuration || 0,
      elapsedTime: Number(updated.elapsed_time) || updated.elapsedTime || 0,
      waypoints: updated.waypoints || updated.waypoints_json || [],
      startTime: updated.start_time ? new Date(updated.start_time).toISOString() : updated.startTime || null,
      parameters: updated.parameters || updated.params || {}
    };

    broadcast({ type: 'MISSION_STARTED', data: mapped });
    simulateMissionProgress(updated);
    res.json(mapped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to start mission' });
  }
});

// Pause mission
router.post('/:id/pause', async (req, res) => {
  try {
    const mission = await getMissionById(req.params.id);
    if (!mission) return res.status(404).json({ error: 'Mission not found' });
    const updated = await updateMission(req.params.id, { status: 'paused' });
    const mapped = { ...updated, startTime: updated.start_time ? new Date(updated.start_time).toISOString() : updated.startTime };
    broadcast({ type: 'MISSION_PAUSED', data: mapped });
    res.json(mapped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to pause mission' });
  }
});

// Resume mission
router.post('/:id/resume', async (req, res) => {
  try {
    const mission = await getMissionById(req.params.id);
    if (!mission) return res.status(404).json({ error: 'Mission not found' });
    const updated = await updateMission(req.params.id, { status: 'in-progress' });
    const mapped = { ...updated, startTime: updated.start_time ? new Date(updated.start_time).toISOString() : updated.startTime };
    broadcast({ type: 'MISSION_RESUMED', data: mapped });
    simulateMissionProgress(updated);
    res.json(mapped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to resume mission' });
  }
});

// Abort mission
router.post('/:id/abort', async (req, res) => {
  try {
    const mission = await getMissionById(req.params.id);
    if (!mission) return res.status(404).json({ error: 'Mission not found' });
    const updated = await updateMission(req.params.id, { status: 'aborted' });
    // mark drone available
    await updateDrone(updated.drone_id, { status: 'available' });
    const mapped = { ...updated, startTime: updated.start_time ? new Date(updated.start_time).toISOString() : updated.startTime };
    broadcast({ type: 'MISSION_ABORTED', data: mapped });
    res.json(mapped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to abort mission' });
  }
});

// Delete mission
router.delete('/:id', async (req, res) => {
  try {
    await deleteMission(req.params.id);
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete mission' });
  }
});

// Helper functions
function generateWaypoints(center, pattern) {
  const waypoints = [];
  const offset = 0.002;
  
  if (pattern === 'crosshatch') {
    for (let i = 0; i < 12; i++) {
      waypoints.push({
        lat: center.lat + (i % 2 === 0 ? offset : -offset) * (i / 2),
        lng: center.lng + (i * offset * 0.4),
        alt: 120
      });
    }
  } else if (pattern === 'perimeter') {
    const points = 8;
    for (let i = 0; i <= points; i++) {
      const angle = (i / points) * 2 * Math.PI;
      waypoints.push({
        lat: center.lat + Math.cos(angle) * offset * 2,
        lng: center.lng + Math.sin(angle) * offset * 2,
        alt: 100
      });
    }
  } else if (pattern === 'grid') {
    for (let i = -2; i <= 2; i++) {
      for (let j = -2; j <= 2; j++) {
        waypoints.push({
          lat: center.lat + i * offset,
          lng: center.lng + j * offset,
          alt: 110
        });
      }
    }
  }
  
  return waypoints;
}

function calculateDuration(waypoints, speed) {
  // Simplified calculation: estimate minutes based on waypoints
  return Math.ceil(waypoints.length * 2.5);
}

function simulateMissionProgress(mission) {
  if (mission.status !== 'in-progress') return;

  const interval = setInterval(async () => {
    try {
      const current = await getMissionById(mission.id);
      if (!current || current.status !== 'in-progress') {
        clearInterval(interval);
        return;
      }

      // Coerce DB-returned values (which may be strings) to numbers to avoid string concatenation
      const curProgress = Number(current.progress) || 0;
      const curElapsed = Number(current.elapsed_time) || 0;
      let progress = curProgress + Math.random() * 3;
      let elapsed = curElapsed + 0.5;

      const updates = { progress, elapsed_time: elapsed };

      if (progress >= 100) {
        progress = 100;
        updates.progress = 100;
        updates.status = 'completed';
        // mark drone available
        await updateDrone(current.drone_id, { status: 'available' });
        clearInterval(interval);
      }

      const updated = await updateMission(mission.id, updates);
      broadcast({ type: 'MISSION_PROGRESS_UPDATE', data: updated });
    } catch (err) {
      console.error('simulateMissionProgress error', err);
      clearInterval(interval);
    }
  }, 2000);
}

export default router;