import { Router } from 'express';
import { supabase } from '../services/supabase.js';
import { getOrSetCache } from '../services/redisCache.js';

const router = Router();
const STATS_CACHE_KEY = 'stats:summary';
const STATS_TTL_SECONDS = 60;

router.get('/', async (_req, res) => {
    try {
        const { data } = await getOrSetCache(STATS_CACHE_KEY, STATS_TTL_SECONDS, async () => {
            const [notesRes, papersRes] = await Promise.all([
                supabase.from('notes').select('downloads', { count: 'exact' }),
                supabase.from('exam_papers').select('downloads', { count: 'exact' }),
            ]);
            const totalNotes = notesRes.count ?? (notesRes.data?.length || 0);
            const totalExamPapers = papersRes.count ?? (papersRes.data?.length || 0);
            const notesDownloads = notesRes.data?.reduce((sum, item) => sum + (item.downloads || 0), 0) || 0;
            const papersDownloads = papersRes.data?.reduce((sum, item) => sum + (item.downloads || 0), 0) || 0;
            const totalDownloads = notesDownloads + papersDownloads;
            return {
                totalNotes,
                totalExamPapers,
                totalDownloads,
                serverStatus: 'online',
                lastUpdated: new Date().toISOString(),
            };
        });
        res.json({
            success: true,
            data,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to retrieve stats',
        });
    }
});
export default router;
