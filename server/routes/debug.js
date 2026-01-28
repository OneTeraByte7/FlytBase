import express from 'express';
import { query } from '../services/db.js';

const router = express.Router();

// Simple DB connectivity diagnostic
router.get('/db-check', async (req, res) => {
  const result = { tcp: null, rest: null };
  try {
    await query('SELECT 1');
    result.tcp = { ok: true };
  } catch (err) {
    result.tcp = { ok: false, message: err.message, code: err.code };
  }

  // Try REST probe if env vars are present
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_KEY = process.env.SUPABASE_KEY;
  if (SUPABASE_URL && SUPABASE_KEY) {
    try {
      const url = `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/drones?select=id&limit=1`;
      const r = await fetch(url, {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          Accept: 'application/json'
        }
      });
      result.rest = { ok: r.ok, status: r.status };
    } catch (err) {
      result.rest = { ok: false, message: err.message };
    }
  } else {
    result.rest = { ok: false, message: 'SUPABASE_URL or SUPABASE_KEY not set' };
  }

  res.json(result);
});

export default router;
