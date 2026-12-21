import { Router } from 'express';
import { supabase } from '../services/supabase.js';
import { logPrivateError } from '../utils/errorHandler.js';

const router = Router();

router.get('/', async (req, res) => {
  let dbStatus = 'connected';

  try {
    const { error } = await supabase.from('academics_notes').select('id').limit(1);
    if (error) {
      dbStatus = 'error';
      logPrivateError('HealthCheckDBError', error, req);
    }
  } catch (err) {
    dbStatus = 'unreachable';
    logPrivateError('HealthCheckDBException', err, req);
  }

  res.json({
    status: dbStatus === 'connected' ? 'ok' : 'degraded',
    service: 'amrita-study-hub-backend',
    database: {
      status: dbStatus,
    },
    version: '1.0.0',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    nodeVersion: process.version,
  });
});

export default router;
