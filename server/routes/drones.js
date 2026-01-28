import express from 'express';
import { fetchDrones, fetchDroneById } from '../data/store.js';
import { updateDrone } from '../services/db.js';

const router = express.Router();

// Get all drones (with optional filtering)
router.get('/', async (req, res) => {
  try {
    const { status, site } = req.query;
    let result = await fetchDrones();
    if (status) result = result.filter(d => d.status === status);
    if (site) result = result.filter(d => d.site === site);
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch drones' });
  }
});

// Get drone by id
router.get('/:id', async (req, res) => {
  try {
    const drone = await fetchDroneById(req.params.id);
    if (!drone) return res.status(404).json({ error: 'Drone not found' });
    res.json(drone);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch drone' });
  }
});

// Update drone status or basic fields
router.patch('/:id', async (req, res) => {
  try {
    const { status, battery, location } = req.body;
    const fields = {};
    if (status) fields.status = status;
    if (typeof battery === 'number') fields.battery = battery;
    if (location) fields.location = location;

    const updated = await updateDrone(req.params.id, fields);
    if (!updated) return res.status(404).json({ error: 'Drone not found' });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update drone' });
  }
});

export default router;