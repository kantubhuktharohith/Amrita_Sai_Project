import { Router } from 'express';
import { supabase, getSupabaseClient } from '../services/supabase.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { getUserActivity, saveUserActivity } from '../services/activityStore.js';
const router = Router();

// GET /api/profiles - List all user profiles
router.get('/', async (_req, res) => {
    try {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .order('created_at', { ascending: false });
        if (error) throw error;
        res.json({ success: true, data: data || [] });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// GET /api/profiles/:userId - Get a user profile (public)
router.get('/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const { data: profile, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('user_id', userId)
            .maybeSingle();
        if (error)
            throw error;
        if (!profile) {
            return res.status(404).json({ success: false, error: 'Profile not found' });
        }
        res.json({ success: true, data: profile });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
// PUT /api/profiles/:userId - Update user profile (owner only)
router.put('/:userId', requireAuth, async (req, res) => {
    try {
        const { userId } = req.params;
        if (req.user?.id !== userId) {
            return res.status(403).json({ success: false, error: 'You can only update your own profile' });
        }
        const { full_name, department, year, avatar_url, bio, github_url, linkedin_url, twitter_url, website_url, skills, } = req.body;
        const updatePayload = {
            full_name: full_name || '',
            department: department || null,
            year: year || null,
            avatar_url: avatar_url || null,
            updated_at: new Date().toISOString(),
        };
        // Add extended fields if provided
        if (bio !== undefined)
            updatePayload.bio = bio || null;
        if (github_url !== undefined)
            updatePayload.github_url = github_url || null;
        if (linkedin_url !== undefined)
            updatePayload.linkedin_url = linkedin_url || null;
        if (twitter_url !== undefined)
            updatePayload.twitter_url = twitter_url || null;
        if (website_url !== undefined)
            updatePayload.website_url = website_url || null;
        if (skills !== undefined)
            updatePayload.skills = skills || [];
        // Use authenticated client so RLS (auth.uid() = user_id) is satisfied
        const client = getSupabaseClient(req.headers.authorization);

        let { data: result, error } = await client
            .from('profiles')
            .upsert(
                {
                    user_id: userId,
                    ...updatePayload,
                    ...(req.user?.email ? { email: req.user.email.toLowerCase() } : {}),
                },
                { onConflict: 'user_id' }
            )
            .select()
            .single();

        if (error && /profiles\.email|column .*email.* does not exist/i.test(error.message || '')) {
            ({ data: result, error } = await client
                .from('profiles')
                .upsert(
                    { user_id: userId, ...updatePayload },
                    { onConflict: 'user_id' }
                )
                .select()
                .single());
        }

        if (error) throw error;
        res.json({ success: true, data: result });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// GET /api/profiles/:userId/activity - Get student's learning & interview activity
router.get('/:userId/activity', requireAuth, async (req, res) => {
    try {
        const { userId } = req.params;
        const activity = await getUserActivity(userId, req.headers.authorization);
        res.json({ success: true, data: activity });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// PUT /api/profiles/:userId/activity - Sync student's learning & interview activity (owner only)
router.put('/:userId/activity', requireAuth, async (req, res) => {
    try {
        const { userId } = req.params;
        if (req.user?.id !== userId) {
            return res.status(403).json({ success: false, error: 'You can only update your own activity' });
        }
        const saved = await saveUserActivity(userId, req.body || {}, req.headers.authorization);
        res.json({ success: true, data: saved });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

export default router;
