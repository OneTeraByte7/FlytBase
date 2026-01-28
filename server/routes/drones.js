import express from 'express';
import { fetchDrones, fetchDroneById } from '../services/store.js';
import { updateDrone } from '../services/db.js';

const router = express.Router();

// Get all drones (with optional filtering)
router.get('/', async (req, res) => {
  try {
    const { status, site } = req.query;
    let result = await fetchDrones();
    // Map DB rows (snake_case) to client-friendly camelCase fields
    result = result.map(r => ({
      id: r.id,
      name: r.name,
      model: r.model,
      status: r.status,
      battery: r.battery,
      location: r.location,
      site: r.site,
      lastMaintenance: r.last_maintenance ? new Date(r.last_maintenance).toISOString() : null,
      flightHours: r.flight_hours || r.flightHours || 0,
      maxAltitude: r.max_altitude || r.maxAltitude || null,
      maxSpeed: r.max_speed || r.maxSpeed || null
    }));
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
    // map single row
    const mapped = {
      id: drone.id,
      name: drone.name,
      model: drone.model,
      status: drone.status,
      battery: drone.battery,
      location: drone.location,
      site: drone.site,
      lastMaintenance: drone.last_maintenance ? new Date(drone.last_maintenance).toISOString() : null,
      flightHours: drone.flight_hours || drone.flightHours || 0,
      maxAltitude: drone.max_altitude || drone.maxAltitude || null,
      maxSpeed: drone.max_speed || drone.maxSpeed || null
    };
    res.json(mapped);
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
    // map updated row to camelCase
    const mapped = {
      id: updated.id,
      name: updated.name,
      model: updated.model,
      status: updated.status,
      battery: updated.battery,
      location: updated.location,
      site: updated.site,
      lastMaintenance: updated.last_maintenance ? new Date(updated.last_maintenance).toISOString() : null,
      flightHours: updated.flight_hours || updated.flightHours || 0,
      maxAltitude: updated.max_altitude || updated.maxAltitude || null,
      maxSpeed: updated.max_speed || updated.maxSpeed || null
    };
    res.json(mapped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update drone' });
  }
});

export default router;