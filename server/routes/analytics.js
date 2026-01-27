import express from 'express';
import { drones, missions, surveys } from '../data/store.js';

const router = express.Router();

// Get organization-wide analytics
router.get('/', (req, res) => {
  const totalDrones = drones.length;
  const availableDrones = drones.filter(d => d.status === 'available').length;
  const activeMissions = missions.filter(m => m.status === 'in-progress').length;
  const completedSurveys = surveys.filter(s => s.status === 'completed').length;
  
  const totalFlightHours = drones.reduce((sum, d) => sum + d.flightHours, 0);
  const totalDistance = surveys.reduce((sum, s) => sum + s.distance, 0);
  const totalCoverage = surveys.reduce((sum, s) => sum + s.coverage, 0);
  const avgBattery = drones.reduce((sum, d) => sum + d.battery, 0) / drones.length;
  
  const siteStats = {};
  surveys.forEach(survey => {
    if (!siteStats[survey.site]) {
      siteStats[survey.site] = { count: 0, coverage: 0, distance: 0 };
    }
    siteStats[survey.site].count++;
    siteStats[survey.site].coverage += survey.coverage;
    siteStats[survey.site].distance += survey.distance;
  });
  
  const droneUtilization = drones.map(drone => ({
    id: drone.id,
    name: drone.name,
    flightHours: drone.flightHours,
    status: drone.status
  }));
  
  res.json({
    fleet: {
      total: totalDrones,
      available: availableDrones,
      inMission: drones.filter(d => d.status === 'in-mission').length,
      charging: drones.filter(d => d.status === 'charging').length,
      maintenance: drones.filter(d => d.status === 'maintenance').length,
      avgBattery: Math.round(avgBattery)
    },
    missions: {
      active: activeMissions,
      pending: missions.filter(m => m.status === 'pending').length,
      completed: missions.filter(m => m.status === 'completed').length,
      total: missions.length
    },
    surveys: {
      completed: completedSurveys,
      totalFlightHours: Math.round(totalFlightHours),
      totalDistance: Math.round(totalDistance * 10) / 10,
      totalCoverage: Math.round(totalCoverage * 10) / 10
    },
    siteStats,
    droneUtilization
  });
});

// Get fleet health metrics
router.get('/fleet-health', (req, res) => {
  const health = drones.map(drone => ({
    id: drone.id,
    name: drone.name,
    battery: drone.battery,
    flightHours: drone.flightHours,
    status: drone.status,
    lastMaintenance: drone.lastMaintenance,
    healthScore: calculateHealthScore(drone)
  }));
  
  res.json(health);
});

function calculateHealthScore(drone) {
  let score = 100;
  
  if (drone.battery < 20) score -= 30;
  else if (drone.battery < 50) score -= 15;
  
  if (drone.flightHours > 400) score -= 20;
  else if (drone.flightHours > 300) score -= 10;
  
  const daysSinceMaintenance = Math.floor(
    (Date.now() - new Date(drone.lastMaintenance).getTime()) / (1000 * 60 * 60 * 24)
  );
  
  if (daysSinceMaintenance > 14) score -= 15;
  
  return Math.max(0, score);
}

export default router;