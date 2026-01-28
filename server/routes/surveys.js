import express from 'express';
import { fetchSurveys, fetchSurveyById } from '../services/store.js';

const router = express.Router();

// Get all surveys
router.get('/', async (req, res) => {
  try {
    const { site, status, startDate, endDate } = req.query;
    let filtered = await fetchSurveys();
    if (site) filtered = filtered.filter(s => s.site === site);
    if (status) filtered = filtered.filter(s => s.status === status);
    if (startDate) filtered = filtered.filter(s => new Date(s.date) >= new Date(startDate));
    if (endDate) filtered = filtered.filter(s => new Date(s.date) <= new Date(endDate));
    res.json(filtered);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch surveys' });
  }
});

// Get single survey
router.get('/:id', async (req, res) => {
  try {
    const survey = await fetchSurveyById(req.params.id);
    if (!survey) return res.status(404).json({ error: 'Survey not found' });
    res.json(survey);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch survey' });
  }
});

export default router;