import { Router } from 'express';
import { supabase, getSupabaseClient, getSupabaseAdminClient } from '../services/supabase.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import { isUserAdmin } from '../utils/collegeEmail.js';
import { getUserActivity, saveUserActivity } from '../services/activityStore.js';
import { deleteStorageFileByUrl } from '../services/supabaseStorage.js';
import {
  logPrivateError,
  sendGenericError,
} from '../utils/errorHandler.js';
const router = Router();

// GET /api/profiles - List user profiles (Admin only, paginated)
router.get('/', requireAuth, requireAdmin, async (req, res) => {
    try {
        const limit = Math.max(1, Math.min(Number(req.query.limit) || 50, 100));
        const offset = Math.max(0, Number(req.query.offset) || 0);
        const client = getSupabaseAdminClient() || supabase;
        const { data, error, count } = await client
            .from('profiles')
            .select('*', { count: 'exact' })
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);
        if (error) throw error;
        const rows = data || [];
        const total = count ?? rows.length;
        res.json({
            success: true,
            count: total,
            data: rows,
            pagination: {
                total,
                limit,
                offset,
                hasMore: offset + rows.length < total,
            },
        });
    } catch (error) {
        return sendGenericError(res, error, {
            context: 'ProfilesListError',
            status: 500,
            req,
            message: 'Failed to load user profiles. Please try again.',
        });
    }
});

// GET /api/profiles/:userId - Get a user profile (authenticated; email only visible to owner/admin)
router.get('/:userId', requireAuth, async (req, res) => {
    try {
        const { userId } = req.params;
        const { data: profile, error } = await supabase
            .from('profiles')
            .select('id, user_id, full_name, department, year, avatar_url, bio, github_url, linkedin_url, twitter_url, website_url, skills, email, created_at, updated_at')
            .eq('user_id', userId)
            .maybeSingle();
        if (error)
            throw error;
        if (!profile) {
            logPrivateError('ProfileNotFound', { userId }, req);
            return res.status(404).json({ success: false, error: 'Profile not found.' });
        }
        const isOwner = req.user?.id === userId;
        const isAdmin = isOwner ? false : await isUserAdmin(req.user.id, req.headers.authorization, req.user.email);
        if (!isOwner && !isAdmin) {
            delete profile.email;
        }
        res.json({ success: true, data: profile });
    }
    catch (error) {
        return sendGenericError(res, error, {
            context: 'ProfileGetError',
            status: 500,
            req,
            message: 'Failed to load profile. Please try again.',
        });
    }
});
// PUT /api/profiles/:userId - Update user profile (owner only)
router.put('/:userId', requireAuth, async (req, res) => {
    try {
        const { userId } = req.params;
        if (req.user?.id !== userId) {
            logPrivateError('ProfileUpdateForbidden', { targetUserId: userId, userId: req.user?.id }, req);
            return res.status(403).json({ success: false, error: 'You can only update your own profile.' });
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
        const { data: existingProfile } = await client
            .from('profiles')
            .select('avatar_url')
            .eq('user_id', userId)
            .maybeSingle();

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

        const oldAvatarUrl = existingProfile?.avatar_url;
        const newAvatarUrl = updatePayload.avatar_url;
        if (oldAvatarUrl && oldAvatarUrl !== newAvatarUrl) {
            try {
                await deleteStorageFileByUrl(oldAvatarUrl, {
                    authToken: req.headers.authorization,
                });
            } catch (storageErr) {
                logPrivateError('ProfileAvatarCleanupWarning', storageErr, req);
            }
        }

        res.json({ success: true, data: result });
    }
    catch (error) {
        return sendGenericError(res, error, {
            context: 'ProfileUpdateError',
            status: 500,
            req,
            message: 'Failed to save profile changes. Please try again.',
        });
    }
});

// GET /api/profiles/:userId/activity - Get student's learning & interview activity (owner or admin only)
router.get('/:userId/activity', requireAuth, async (req, res) => {
    try {
        const { userId } = req.params;
        const isOwner = req.user?.id === userId;
        if (!isOwner) {
            const isAdmin = await isUserAdmin(req.user.id, req.headers.authorization, req.user.email);
            if (!isAdmin) {
                logPrivateError('ProfileActivityViewForbidden', { targetUserId: userId, userId: req.user?.id }, req);
                return res.status(403).json({ success: false, error: 'You do not have permission to view this student activity.' });
            }
        }
        const activity = await getUserActivity(userId, req.headers.authorization);
        res.json({ success: true, data: activity });
    } catch (error) {
        return sendGenericError(res, error, {
            context: 'ProfileActivityGetError',
            status: 500,
            req,
            message: 'Failed to load activity data.',
        });
    }
});

// PUT /api/profiles/:userId/activity - Sync student's learning & interview activity (owner only)
router.put('/:userId/activity', requireAuth, async (req, res) => {
    try {
        const { userId } = req.params;
        if (req.user?.id !== userId) {
            logPrivateError('ProfileActivityUpdateForbidden', { targetUserId: userId, userId: req.user?.id }, req);
            return res.status(403).json({ success: false, error: 'You can only update your own activity.' });
        }
        const saved = await saveUserActivity(userId, req.body || {}, req.headers.authorization);
        res.json({ success: true, data: saved });
    } catch (error) {
        return sendGenericError(res, error, {
            context: 'ProfileActivityUpdateError',
            status: 500,
            req,
            message: 'Failed to sync activity data.',
        });
    }
});

export default router;
