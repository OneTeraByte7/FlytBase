import express from 'express';
import { drones } from '../data/store.js';

const router = express.Router();

// Get all drones (with optional filtering)
router.get('/', (req, res) => {
  const { status, site } = req.query;
  let result = [...drones];
  if (status) result = result.filter(d => d.status === status);
  if (site) result = result.filter(d => d.site === site);
  res.json(result);
});

// Get drone by id
router.get('/:id', (req, res) => {
  const drone = drones.find(d => d.id === req.params.id);
  if (!drone) return res.status(404).json({ error: 'Drone not found' });
  res.json(drone);
});

// Update drone status or basic fields
router.patch('/:id', (req, res) => {
  const drone = drones.find(d => d.id === req.params.id);
  if (!drone) return res.status(404).json({ error: 'Drone not found' });

  const { status, battery, location } = req.body;
  if (status) drone.status = status;
  if (typeof battery === 'number') drone.battery = battery;
  if (location) drone.location = location;

  res.json(drone);
});

export default router;