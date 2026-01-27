import express from 'express';
import { surveys } from '../data/store.js';

const router = express.Router();

// Get all surveys
router.get('/', (req, res) => {
  const { site, status, startDate, endDate } = req.query;
  
  let filtered = [...surveys];
  
  if (site) filtered = filtered.filter(s => s.site === site);
  if (status) filtered = filtered.filter(s => s.status === status);
  if (startDate) filtered = filtered.filter(s => new Date(s.date) >= new Date(startDate));
  if (endDate) filtered = filtered.filter(s => new Date(s.date) <= new Date(endDate));
  
  res.json(filtered);
});

// Get single survey
router.get('/:id', (req, res) => {
  const survey = surveys.find(s => s.id === req.params.id);
  if (!survey) return res.status(404).json({ error: 'Survey not found' });
  res.json(survey);
});

export default router;