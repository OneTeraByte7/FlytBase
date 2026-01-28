import express from 'express';
import { fetchDrones, fetchMissions, fetchSurveys } from '../services/store.js';

const router = express.Router();

// Get organization-wide analytics
router.get('/', async (req, res) => {
  try {
    const [drones, missions, surveys] = await Promise.all([fetchDrones(), fetchMissions(), fetchSurveys()]);

    const totalDrones = drones.length;
    const availableDrones = drones.filter(d => d.status === 'available').length;
    const activeMissions = missions.filter(m => m.status === 'in-progress').length;
    const completedSurveys = surveys.filter(s => s.status === 'completed').length;

    const totalFlightHours = drones.reduce((sum, d) => sum + Number(d.flight_hours || d.flightHours || 0), 0);
    const totalDistance = surveys.reduce((sum, s) => sum + Number(s.distance || 0), 0);
    const totalCoverage = surveys.reduce((sum, s) => sum + Number(s.coverage || 0), 0);
    const avgBattery = drones.length ? drones.reduce((sum, d) => sum + Number(d.battery || 0), 0) / drones.length : 0;

    const siteStats = {};
    surveys.forEach(survey => {
      const site = survey.site || survey.site_name || 'unknown';
      if (!siteStats[site]) siteStats[site] = { count: 0, coverage: 0, distance: 0 };
      siteStats[site].count++;
      siteStats[site].coverage += Number(survey.coverage || 0);
      siteStats[site].distance += Number(survey.distance || 0);
    });

    const droneUtilization = drones.map(drone => ({
      id: drone.id,
      name: drone.name,
      flightHours: Number(drone.flight_hours || drone.flightHours || 0),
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
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// Get fleet health metrics
router.get('/fleet-health', async (req, res) => {
  try {
    const drones = await fetchDrones();
    const health = drones.map(drone => ({
      id: drone.id,
      name: drone.name,
      battery: drone.battery,
      flightHours: drone.flight_hours || drone.flightHours || 0,
      status: drone.status,
      lastMaintenance: drone.last_maintenance || drone.lastMaintenance,
      healthScore: calculateHealthScore(drone)
    }));
    res.json(health);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch fleet health' });
  }
});

function calculateHealthScore(drone) {
  let score = 100;
  
  if (drone.battery < 20) score -= 30;
  else if (drone.battery < 50) score -= 15;
  
  if (drone.flightHours > 400) score -= 20;
  else if (drone.flightHours > 300) score -= 10;
  // Safely compute days since maintenance from either snake_case or camelCase
  let daysSinceMaintenance = null;
  const lmRaw = drone.last_maintenance || drone.lastMaintenance;
  if (lmRaw) {
    const lm = new Date(lmRaw);
    if (!isNaN(lm.getTime())) {
      daysSinceMaintenance = Math.floor((Date.now() - lm.getTime()) / (1000 * 60 * 60 * 24));
    }
  }

  if (daysSinceMaintenance !== null && daysSinceMaintenance > 14) score -= 15;
  
  return Math.max(0, score);
}

export default router;