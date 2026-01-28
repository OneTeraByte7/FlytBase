import express from 'express';
import { fetchDrones, fetchDroneById, updateDroneData as updateDrone } from '../services/store.js';
import { broadcast } from '../server.js';

const router = express.Router();

// Get all drones
router.get('/', async (req, res) => {
  try {
    const drones = await fetchDrones();
    res.json(drones);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch drones' });
  }
});

// Get single drone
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

// Update drone status
router.patch('/:id/status', async (req, res) => {
  try {
    const updated = await updateDrone(req.params.id, { status: req.body.status });
    if (!updated) return res.status(404).json({ error: 'Drone not found' });
    broadcast({ type: 'DRONE_STATUS_UPDATE', data: updated });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update drone status' });
  }
});

// Update drone location (for real-time tracking)
router.patch('/:id/location', async (req, res) => {
  try {
    const updated = await updateDrone(req.params.id, { location: req.body.location });
    if (!updated) return res.status(404).json({ error: 'Drone not found' });
    broadcast({ type: 'DRONE_LOCATION_UPDATE', data: { id: updated.id, location: updated.location } });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update drone location' });
  }
});

export default router;