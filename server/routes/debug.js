import express from 'express';
import { isUsingDatabase } from '../services/store.js';

const router = express.Router();

// Simple DB connectivity diagnostic
router.get('/db-check', async (req, res) => {
  const result = { usingDatabase: isUsingDatabase(), usingHardcoded: true };
  res.json(result);
});

export default router;
