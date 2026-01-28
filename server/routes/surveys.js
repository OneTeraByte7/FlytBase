import express from 'express';
import { fetchSurveys, fetchSurveyById } from '../services/store.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { site, status, startDate, endDate } = req.query;
    let surveys = await fetchSurveys();

    if (site) surveys = surveys.filter(s => s.site === site);
    if (status) surveys = surveys.filter(s => s.status === status);
    if (startDate) surveys = surveys.filter(s => new Date(s.date) >= new Date(startDate));
    if (endDate) surveys = surveys.filter(s => new Date(s.date) <= new Date(endDate));

    res.json(surveys);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch surveys' });
  }
});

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