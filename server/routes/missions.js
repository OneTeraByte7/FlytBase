import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { fetchMissions, fetchDrones, fetchDroneById } from '../data/store.js';
import { createMission, updateMission, getMissionById, deleteMission, updateDrone } from '../services/db.js';
import { broadcast } from '../server.js';

const router = express.Router();

// Get all missions
router.get('/', async (req, res) => {
  try {
    const missions = await fetchMissions();
    res.json(missions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch missions' });
  }
});

// Get single mission
router.get('/:id', async (req, res) => {
  try {
    const mission = await getMissionById(req.params.id);
    if (!mission) return res.status(404).json({ error: 'Mission not found' });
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

    broadcast({ type: 'MISSION_CREATED', data: created });
    res.status(201).json(created);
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
    broadcast({ type: 'MISSION_STARTED', data: updated });
    simulateMissionProgress(updated);
    res.json(updated);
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
    broadcast({ type: 'MISSION_PAUSED', data: updated });
    res.json(updated);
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
    broadcast({ type: 'MISSION_RESUMED', data: updated });
    simulateMissionProgress(updated);
    res.json(updated);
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
    broadcast({ type: 'MISSION_ABORTED', data: updated });
    res.json(updated);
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

      let progress = (current.progress || 0) + Math.random() * 3;
      let elapsed = (current.elapsed_time || 0) + 0.5;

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