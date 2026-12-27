import { Router } from 'express';
import { supabase } from '../services/supabase.js';
import { appCache } from '../utils/cache.js';
import { sendGenericError } from '../utils/errorHandler.js';

const router = Router();
const STATS_CACHE_KEY = 'stats:summary';
const STATS_TTL_MS = 60 * 1000;

router.get('/', async (req, res) => {
    try {
        const data = await appCache.getOrSet(
            STATS_CACHE_KEY,
            async () => {
                // Prefer SQL RPC to avoid PostgREST 1,000-row cap and JS summation
                const { data: rpcStats, error: rpcErr } = await supabase.rpc('get_portal_stats');
                if (!rpcErr && rpcStats && typeof rpcStats === 'object') {
                    return {
                        totalNotes: Number(rpcStats.totalNotes) || 0,
                        totalExamPapers: Number(rpcStats.totalExamPapers) || 0,
                        totalDownloads: Number(rpcStats.totalDownloads) || 0,
                        serverStatus: 'online',
                        lastUpdated: new Date().toISOString(),
                    };
                }

                const [notesRes, papersRes] = await Promise.all([
                    supabase.from('academics_notes').select('downloads', { count: 'exact' }).eq('status', 'approved'),
                    supabase.from('resources_exam_papers').select('downloads', { count: 'exact' }).eq('status', 'approved'),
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
            },
            STATS_TTL_MS
        );
        res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
        res.json({
            success: true,
            data,
        });
    }
    catch (error) {
        return sendGenericError(res, error, {
            context: 'StatsGetError',
            status: 500,
            req,
            message: 'Failed to load portal statistics.',
        });
    }
});
export default router;
