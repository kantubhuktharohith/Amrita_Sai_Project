import { Router } from 'express';
import { supabase } from '../services/supabase.js';
import { getCacheStatus } from '../services/redisCache.js';

const router = Router();

router.get('/', async (_req, res) => {
  let dbStatus = 'connected';
  let dbError = null;

  try {
    const { error } = await supabase.from('notes').select('id').limit(1);
    if (error) {
      dbStatus = 'error';
      dbError = error.message;
    }
  } catch (err) {
    dbStatus = 'unreachable';
    dbError = err.message;
  }

  res.json({
    status: dbStatus === 'connected' ? 'ok' : 'degraded',
    service: 'amrita-study-hub-backend',
    database: {
      status: dbStatus,
      error: dbError,
    },
    cache: getCacheStatus(),
    version: '1.0.0',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    nodeVersion: process.version,
  });
});

export default router;
