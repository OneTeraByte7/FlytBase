import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { missions, drones, fetchMissions, fetchDrones, fetchDroneById, createMissionData, updateMissionData, fetchMissionById, deleteMissionData, updateDroneData } from '../services/store.js';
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
      droneId: m.drone_id || m.droneId,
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
    const m = await fetchMissionById(req.params.id);
    if (!m) return res.status(404).json({ error: 'Mission not found' });
    const mission = {
      id: m.id,
      name: m.name,
      droneId: m.drone_id || m.droneId,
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
  
    missions.push(mission);
    drone.status = 'in-mission';

    broadcast({ type: 'MISSION_CREATED', data: mission });
    res.status(201).json(mission);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create mission' });
  }
});

// Start mission
router.post('/:id/start', (req, res) => {
  const mission = missions.find(m => m.id === req.params.id);
  if (!mission) return res.status(404).json({ error: 'Mission not found' });
  
  mission.status = 'in-progress';
  mission.startTime = new Date().toISOString();
  
  broadcast({ type: 'MISSION_STARTED', data: mission });
  simulateMissionProgress(mission);
  
  res.json(mission);
});

// Pause mission
router.post('/:id/pause', (req, res) => {
  const mission = missions.find(m => m.id === req.params.id);
  if (!mission) return res.status(404).json({ error: 'Mission not found' });
  
  mission.status = 'paused';
  broadcast({ type: 'MISSION_PAUSED', data: mission });
  
  res.json(mission);
});

// Resume mission
router.post('/:id/resume', (req, res) => {
  const mission = missions.find(m => m.id === req.params.id);
  if (!mission) return res.status(404).json({ error: 'Mission not found' });
  
  mission.status = 'in-progress';
  broadcast({ type: 'MISSION_RESUMED', data: mission });
  simulateMissionProgress(mission);
  
  res.json(mission);
});

// Abort mission
router.post('/:id/abort', (req, res) => {
  const mission = missions.find(m => m.id === req.params.id);
  if (!mission) return res.status(404).json({ error: 'Mission not found' });
  
  mission.status = 'aborted';
  
  const drone = drones.find(d => d.id === mission.droneId);
  if (drone) drone.status = 'available';
  
  broadcast({ type: 'MISSION_ABORTED', data: mission });
  res.json(mission);
});

// Delete mission
router.delete('/:id', (req, res) => {
  const index = missions.findIndex(m => m.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Mission not found' });
  
  missions.splice(index, 1);
  res.status(204).send();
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
  
  const interval = setInterval(() => {
    const missionIndex = missions.findIndex(m => m.id === mission.id);
    if (missionIndex === -1 || missions[missionIndex].status !== 'in-progress') {
      clearInterval(interval);
      return;
    }
    
    missions[missionIndex].progress += Math.random() * 3;
    missions[missionIndex].elapsedTime += 0.5;
    
    if (missions[missionIndex].progress >= 100) {
      missions[missionIndex].progress = 100;
      missions[missionIndex].status = 'completed';
      
      const drone = drones.find(d => d.id === missions[missionIndex].droneId);
      if (drone) drone.status = 'available';
      
      clearInterval(interval);
    }
    
    broadcast({ type: 'MISSION_PROGRESS_UPDATE', data: missions[missionIndex] });
  }, 2000);
}

export default router;