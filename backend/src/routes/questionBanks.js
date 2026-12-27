import { Router } from 'express';
import {
  supabase,
  getSupabaseAdminClient,
  getSupabaseClient,
} from '../services/supabase.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import { isUserAdmin } from '../utils/collegeEmail.js';
import { resolveAuthUserIdForInsert } from '../utils/adminAuth.js';
import { deleteStorageFileByUrl } from '../services/supabaseStorage.js';
import { appCache } from '../utils/cache.js';
import {
  logPrivateError,
  sendGenericError,
} from '../utils/errorHandler.js';

const router = Router();
const QUESTION_BANKS_CACHE_TTL_MS = 60 * 1000;

function getWriteClient(req) {
  if (req.user?.isDbAdmin && req.user?.role === 'admin') {
    const adminClient = getSupabaseAdminClient();
    if (!adminClient) {
      throw new Error('SUPABASE_SERVICE_ROLE_KEY is required for DB admin write operations.');
    }
    return adminClient;
  }
  return getSupabaseClient(req.headers.authorization);
}

async function invalidateQuestionBankCaches() {
  appCache.invalidatePrefix('question-banks:');
  appCache.invalidatePrefix('stats:');
}

// GET /api/question-banks - List approved question banks
router.get('/', async (req, res) => {
  try {
    const { department, semester, year, search, limit = 50, offset = 0 } = req.query;

    const safeLimit = Math.max(1, Math.min(Number(limit) || 50, 100));
    const safeOffset = Math.max(0, Number(offset) || 0);

    const cacheKey = `question-banks:list:${JSON.stringify({
      department: department || '',
      semester: semester || '',
      year: year || '',
      search: search || '',
      limit: safeLimit,
      offset: safeOffset,
    })}`;

    const result = await appCache.getOrSet(
      cacheKey,
      async () => {
        let query = supabase
          .from('question_banks')
          .select('*', { count: 'exact' })
          .eq('status', 'approved')
          .order('created_at', { ascending: false });

        if (department && typeof department === 'string') {
          query = query.eq('department', department);
        }
        if (semester && !isNaN(Number(semester))) {
          query = query.eq('semester', Number(semester));
        }
        if (year && !isNaN(Number(year))) {
          query = query.eq('year', Number(year));
        }
        if (search && typeof search === 'string') {
          const sanitizedSearch = search
            .replace(/[,()"'\\*%_]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 100);
          if (sanitizedSearch) {
            query = query.or(
              `title.ilike.%${sanitizedSearch}%,subject.ilike.%${sanitizedSearch}%`
            );
          }
        }

        const { data, error, count } = await query.range(
          safeOffset,
          safeOffset + safeLimit - 1
        );
        if (error) throw error;
        return { count, data: data || [] };
      },
      QUESTION_BANKS_CACHE_TTL_MS
    );

    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    res.json({ success: true, count: result.count, data: result.data });
  } catch (error) {
    return sendGenericError(res, error, {
      context: 'QuestionBanksListError',
      status: 500,
      req,
      message: 'Failed to load question banks. Please try again.',
    });
  }
});

// GET /api/question-banks/:id - Get single question bank
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const item = await appCache.getOrSet(
      `question-banks:id:${id}`,
      async () => {
        const { data, error } = await supabase
          .from('question_banks')
          .select('*')
          .eq('id', id)
          .single();
        if (error || !data) return null;
        return data;
      },
      QUESTION_BANKS_CACHE_TTL_MS
    );

    if (!item || item.status !== 'approved') {
      logPrivateError('QuestionBanksGetNotFound', { id }, req);
      return res.status(404).json({ success: false, error: 'Question bank not found.' });
    }

    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    res.json({ success: true, data: item });
  } catch (error) {
    return sendGenericError(res, error, {
      context: 'QuestionBanksGetError',
      status: 500,
      req,
      message: 'Failed to load question bank details.',
    });
  }
});

// POST /api/question-banks - Create question bank (Admin only)
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      title,
      subject,
      department,
      semester,
      year,
      description,
      file_url,
      file_name,
      file_type,
    } = req.body;

    if (!title || !subject || !file_url) {
      logPrivateError(
        'QuestionBanksCreateValidation',
        { hasTitle: Boolean(title), hasSubject: Boolean(subject), hasFileUrl: Boolean(file_url) },
        req
      );
      return res.status(400).json({ success: false, error: 'Title, subject, and uploaded file are required.' });
    }

    const rawType = String(file_type || 'pdf').toLowerCase();
    const normalizedFileType = ['pdf', 'image', 'doc'].includes(rawType)
      ? rawType
      : ['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(rawType)
        ? 'image'
        : 'doc';

    const client = getWriteClient(req);
    const authorUserId = await resolveAuthUserIdForInsert(client, req);
    const { data, error } = await client
      .from('question_banks')
      .insert({
        user_id: authorUserId,
        title: title.trim(),
        subject: subject.trim(),
        department: department || 'General / All Branches',
        semester: semester ? Number(semester) : 1,
        year: year ? Number(year) : new Date().getFullYear(),
        description: description?.trim() || null,
        file_url,
        file_name:
          (typeof file_name === 'string' && file_name.trim()) ||
          file_url.split('/').pop() ||
          'question-bank.pdf',
        file_type: normalizedFileType,
        status: 'approved',
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;

    await invalidateQuestionBankCaches();
    res.status(201).json({ success: true, data });
  } catch (error) {
    return sendGenericError(res, error, {
      context: 'QuestionBanksCreateError',
      status: 500,
      req,
      message: 'Failed to save question bank. Please try again.',
    });
  }
});

// DELETE /api/question-banks/:id - Delete question bank (owner or admin)
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const client = getWriteClient(req);
    const { data: item } = await client
      .from('question_banks')
      .select('user_id, file_url')
      .eq('id', id)
      .maybeSingle();

    if (!item) {
      logPrivateError('QuestionBanksDeleteNotFound', { id }, req);
      return res.status(404).json({ success: false, error: 'Question bank not found.' });
    }

    const isDbAdmin = Boolean(req.user?.isDbAdmin && req.user?.role === 'admin');
    let isAdmin = isDbAdmin;
    if (item.user_id !== req.user.id && !isDbAdmin) {
      isAdmin = await isUserAdmin(req.user.id, req.headers.authorization, req.user.email);
      if (!isAdmin) {
        logPrivateError('QuestionBanksDeleteUnauthorized', { id, userId: req.user.id }, req);
        return res.status(403).json({ success: false, error: 'You do not have permission to delete this question bank.' });
      }
    }

    const { error } = await client.from('question_banks').delete().eq('id', id);
    if (error) throw error;

    try {
      await deleteStorageFileByUrl(item.file_url, {
        authToken: isDbAdmin ? null : req.headers.authorization,
        useAdminClient: isAdmin || isDbAdmin,
      });
    } catch (storageErr) {
      logPrivateError('QuestionBanksStorageDeleteWarning', storageErr, req);
    }

    await invalidateQuestionBankCaches();
    res.json({ success: true, message: 'Question bank deleted successfully' });
  } catch (error) {
    return sendGenericError(res, error, {
      context: 'QuestionBanksDeleteError',
      status: 500,
      req,
      message: 'Failed to delete question bank. Please try again.',
    });
  }
});

// POST /api/question-banks/:id/download - Atomically increment download count
router.post('/:id/download', async (req, res) => {
  try {
    const { id } = req.params;
    const client = getSupabaseAdminClient() || supabase;

    const { data: rpcCount, error: rpcErr } = await client.rpc(
      'increment_resource_downloads',
      { p_table: 'question_banks', p_id: id }
    );

    let newCount = null;
    if (!rpcErr && typeof rpcCount === 'number') {
      newCount = rpcCount;
    } else if (!rpcErr && rpcCount === null) {
      logPrivateError('QuestionBanksDownloadNotFound', { id }, req);
      return res.status(404).json({ success: false, error: 'Question bank not found.' });
    } else {
      const { data: item, error: fetchErr } = await client
        .from('question_banks')
        .select('downloads, status')
        .eq('id', id)
        .single();

      if (fetchErr || !item || item.status !== 'approved') {
        logPrivateError('QuestionBanksDownloadNotFound', { id, fetchErr }, req);
        return res.status(404).json({ success: false, error: 'Question bank not found.' });
      }

      newCount = (item.downloads || 0) + 1;
      const { error: updateErr } = await client
        .from('question_banks')
        .update({ downloads: newCount })
        .eq('id', id);
      if (updateErr) throw updateErr;
    }

    appCache.delete(`question-banks:id:${id}`);
    appCache.invalidatePrefix('stats:');
    res.json({ success: true, downloads: newCount });
  } catch (error) {
    return sendGenericError(res, error, {
      context: 'QuestionBanksDownloadError',
      status: 500,
      req,
      message: 'Failed to record question bank download.',
    });
  }
});

export default router;
