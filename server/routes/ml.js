import express from 'express';
import { fetchDrones } from '../services/store.js';
import { maintenancePredictor } from '../ml/predictivemaintenance.js';
import { flightPathOptimizer } from '../ml/flightPathOptimizer.js';

const router = express.Router();

// Predictive Maintenance Endpoints

// Get maintenance predictions for all drones
router.get('/predictive-maintenance', (req, res) => {
  (async () => {
    try {
      const drones = await fetchDrones();
      const predictions = maintenancePredictor.analyzeFleet(drones);
      const statistics = maintenancePredictor.getFleetStatistics(predictions);
      res.json({ predictions, statistics, timestamp: new Date().toISOString() });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to compute predictions' });
    }
  })();
});

// Get maintenance prediction for single drone
router.get('/predictive-maintenance/:droneId', (req, res) => {
  (async () => {
    try {
      const drones = await fetchDrones();
      const drone = drones.find(d => d.id === req.params.droneId);
      if (!drone) return res.status(404).json({ error: 'Drone not found' });
      const predictions = maintenancePredictor.analyzeFleet([drone]);
      res.json(predictions[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to compute prediction' });
    }
  })();
});

// Flight Path Optimization Endpoints

// Get optimal flight path recommendation
router.post('/flight-optimization', (req, res) => {
  const { area, overlap = 75, coverageRequirement = 'high' } = req.body;
  
  if (!area || !area.bounds) {
    return res.status(400).json({ error: 'Area with bounds is required' });
  }
  
  const optimization = flightPathOptimizer.optimize({
    area,
    overlap,
    coverageRequirement
  });
  
  res.json(optimization);
});

// Compare user parameters with optimal
router.post('/flight-optimization/compare', (req, res) => {
  const { userParams, area, overlap = 75 } = req.body;
  
  if (!userParams || !area) {
    return res.status(400).json({ error: 'User parameters and area are required' });
  }
  
  // Get optimal parameters
  const optimization = flightPathOptimizer.optimize({ area, overlap });
  
  // Compare with user's choice
  const comparison = flightPathOptimizer.compareWithOptimal(
    userParams,
    optimization.recommended
  );
  
  res.json({
    userParams,
    optimal: optimization.recommended,
    comparison,
    alternatives: optimization.alternatives
  });
});

export default router;