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
const EXAM_PAPERS_CACHE_TTL_MS = 60 * 1000;

async function resolveOptionalCaller(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return null;
    return { id: user.id, email: user.email, authHeader };
  } catch {
    return null;
  }
}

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

async function invalidateExamPaperCaches() {
  appCache.invalidatePrefix('exam-papers:');
  appCache.invalidatePrefix('stats:');
}

// GET /api/exam-papers - Get exam papers with filtering
router.get('/', async (req, res) => {
  try {
    const { department, semester, examType, year, search, userId, status, limit = 50, offset = 0, orderBy } = req.query;

    const requestedStatus =
      typeof status === 'string' && status.trim() ? status.trim() : null;
    let effectiveStatus = 'approved';
    let cacheBypass = false;

    if (requestedStatus !== 'approved') {
      const caller = await resolveOptionalCaller(req);
      const isOwnQuery =
        Boolean(caller && userId && typeof userId === 'string' && userId === caller.id);
      const isAdmin = caller
        ? await isUserAdmin(caller.id, caller.authHeader, caller.email)
        : false;

      if (isOwnQuery || isAdmin) {
        effectiveStatus = requestedStatus;
        cacheBypass = true;
      } else if (requestedStatus && requestedStatus !== 'approved') {
        logPrivateError(
          'ExamPapersListForbiddenStatus',
          { requestedStatus, userId, callerId: caller?.id || null },
          req
        );
        return res.status(403).json({ success: false, error: 'You do not have permission to view unapproved exam papers.' });
      }
    }

    const safeLimit = Math.max(1, Math.min(Number(limit) || 50, 100));
    const safeOffset = Math.max(0, Number(offset) || 0);

    const fetchPapers = async () => {
      let query = supabase
        .from('resources_exam_papers')
        .select('*', { count: 'exact' });

      if (orderBy === 'downloads') {
        query = query.order('downloads', { ascending: false });
      } else {
        query = query.order('year', { ascending: false });
      }

      if (department && typeof department === 'string') {
        query = query.eq('department', department);
      }
      if (semester && !isNaN(Number(semester))) {
        query = query.eq('semester', Number(semester));
      }
      if (examType && typeof examType === 'string') {
        query = query.eq('exam_type', examType);
      }
      if (year && !isNaN(Number(year))) {
        query = query.eq('year', Number(year));
      }
      if (userId && typeof userId === 'string') {
        query = query.eq('user_id', userId);
      }
      if (effectiveStatus) {
        query = query.eq('status', effectiveStatus);
      }
      if (search && typeof search === 'string') {
        const sanitizedSearch = search
          .replace(/[,()"'\\*%_]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 100);
        if (sanitizedSearch) {
          query = query.or(`title.ilike.%${sanitizedSearch}%,subject.ilike.%${sanitizedSearch}%`);
        }
      }

      const { data, error, count } = await query.range(safeOffset, safeOffset + safeLimit - 1);

      if (error) throw error;

      return {
        count,
        data: data || [],
      };
    };

    const cacheKey = `exam-papers:list:${JSON.stringify({
      department: department || '',
      semester: semester || '',
      examType: examType || '',
      year: year || '',
      search: search || '',
      userId: userId || '',
      status: effectiveStatus || 'all',
      limit: safeLimit,
      offset: safeOffset,
      orderBy: orderBy || '',
    })}`;

    const result = cacheBypass
      ? await fetchPapers()
      : await appCache.getOrSet(cacheKey, fetchPapers, EXAM_PAPERS_CACHE_TTL_MS);

    if (!cacheBypass && !userId && effectiveStatus === 'approved') {
      res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    }

    res.json({
      success: true,
      count: result.count,
      data: result.data,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: 'ExamPapersListError',
      status: 500,
      req,
      message: 'Failed to load exam papers. Please try again.',
    });
  }
});

// GET /api/exam-papers/:id - Get a single exam paper by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const paper = await appCache.getOrSet(
      `exam-papers:id:${id}`,
      async () => {
        const { data, error } = await supabase
          .from('resources_exam_papers')
          .select('*')
          .eq('id', id)
          .single();
        if (error || !data) return null;
        return data;
      },
      EXAM_PAPERS_CACHE_TTL_MS
    );

    if (!paper) {
      logPrivateError('ExamPapersGetNotFound', { id }, req);
      return res.status(404).json({ success: false, error: 'Exam paper not found.' });
    }

    if (paper.status !== 'approved') {
      const caller = await resolveOptionalCaller(req);
      const isOwner = Boolean(caller && paper.user_id === caller.id);
      const isAdmin = caller
        ? await isUserAdmin(caller.id, caller.authHeader, caller.email)
        : false;
      if (!isOwner && !isAdmin) {
        logPrivateError('ExamPapersGetForbidden', { id, callerId: caller?.id || null }, req);
        return res.status(404).json({ success: false, error: 'Exam paper not found.' });
      }
    } else {
      res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    }

    res.json({
      success: true,
      data: paper,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: 'ExamPapersGetError',
      status: 500,
      req,
      message: 'Failed to load exam paper details.',
    });
  }
});

// POST /api/exam-papers - Create new exam paper (Admin only)
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { title, subject, department, semester, exam_type, year, file_url, file_name, file_type } = req.body;

    if (!title || !subject || !file_url) {
      logPrivateError('ExamPapersCreateValidation', { hasTitle: Boolean(title), hasSubject: Boolean(subject), hasFileUrl: Boolean(file_url) }, req);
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
      .from('resources_exam_papers')
      .insert({
        user_id: authorUserId,
        title: title.trim(),
        subject: subject.trim(),
        department: department || null,
        semester: semester ? Number(semester) : null,
        exam_type: exam_type || 'regular',
        year: year ? Number(year) : new Date().getFullYear(),
        file_url,
        file_name:
          (typeof file_name === 'string' && file_name.trim()) ||
          file_url.split('/').pop() ||
          'document.pdf',
        file_type: normalizedFileType,
        status: 'approved',
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;

    await invalidateExamPaperCaches();
    res.json({ success: true, data });
  } catch (error) {
    return sendGenericError(res, error, {
      context: 'ExamPapersCreateError',
      status: 500,
      req,
      message: 'Failed to save exam paper. Please try again.',
    });
  }
});

// PUT /api/exam-papers/:id - Update exam paper
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, subject, department, semester, exam_type, year, status } = req.body;

    const { data: paper } = await supabase
      .from('resources_exam_papers')
      .select('user_id')
      .eq('id', id)
      .maybeSingle();

    if (!paper) {
      logPrivateError('ExamPapersUpdateNotFound', { id }, req);
      return res.status(404).json({ success: false, error: 'Exam paper not found.' });
    }

    let isAdmin = Boolean(req.user?.isDbAdmin && req.user?.role === 'admin');
    if (paper.user_id !== req.user.id && !isAdmin) {
      isAdmin = await isUserAdmin(
        req.user.id,
        req.headers.authorization,
        req.user.email
      );

      if (!isAdmin) {
        logPrivateError('ExamPapersUpdateUnauthorized', { id, userId: req.user.id }, req);
        return res.status(403).json({ success: false, error: 'You do not have permission to update this exam paper.' });
      }
    }

    const updates = {};
    if (title !== undefined) updates.title = title;
    if (subject !== undefined) updates.subject = subject;
    if (department !== undefined) updates.department = department;
    if (semester !== undefined) updates.semester = Number(semester);
    if (exam_type !== undefined) updates.exam_type = exam_type;
    if (year !== undefined) updates.year = Number(year);
    if (status !== undefined && isAdmin) updates.status = status;

    const client = getWriteClient(req);
    const { data, error } = await client
      .from('resources_exam_papers')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    await invalidateExamPaperCaches();
    res.json({ success: true, data });
  } catch (error) {
    return sendGenericError(res, error, {
      context: 'ExamPapersUpdateError',
      status: 500,
      req,
      message: 'Failed to update exam paper. Please try again.',
    });
  }
});

// DELETE /api/exam-papers/:id - Delete exam paper
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const client = getWriteClient(req);
    const { data: paper } = await client
      .from('resources_exam_papers')
      .select('user_id, file_url')
      .eq('id', id)
      .maybeSingle();

    if (!paper) {
      logPrivateError('ExamPapersDeleteNotFound', { id }, req);
      return res.status(404).json({ success: false, error: 'Exam paper not found.' });
    }

    const isDbAdmin = Boolean(req.user?.isDbAdmin && req.user?.role === 'admin');
    let isAdmin = isDbAdmin;
    if (paper.user_id !== req.user.id && !isDbAdmin) {
      isAdmin = await isUserAdmin(
        req.user.id,
        req.headers.authorization,
        req.user.email
      );

      if (!isAdmin) {
        logPrivateError('ExamPapersDeleteUnauthorized', { id, userId: req.user.id }, req);
        return res.status(403).json({ success: false, error: 'You do not have permission to delete this exam paper.' });
      }
    }

    const { error } = await client.from('resources_exam_papers').delete().eq('id', id);
    if (error) throw error;

    try {
      await deleteStorageFileByUrl(paper.file_url, {
        authToken: isDbAdmin ? null : req.headers.authorization,
        useAdminClient: isAdmin || isDbAdmin,
      });
    } catch (storageErr) {
      logPrivateError('ExamPapersStorageDeleteWarning', storageErr, req);
    }

    await invalidateExamPaperCaches();
    res.json({ success: true, message: 'Exam paper deleted successfully' });
  } catch (error) {
    return sendGenericError(res, error, {
      context: 'ExamPapersDeleteError',
      status: 500,
      req,
      message: 'Failed to delete exam paper. Please try again.',
    });
  }
});

// POST /api/exam-papers/:id/download - Atomically increment download count
router.post('/:id/download', async (req, res) => {
  try {
    const { id } = req.params;
    const client = getSupabaseAdminClient() || supabase;

    const { data: rpcCount, error: rpcErr } = await client.rpc(
      'increment_resource_downloads',
      { p_table: 'resources_exam_papers', p_id: id }
    );

    let newCount = null;
    if (!rpcErr && typeof rpcCount === 'number') {
      newCount = rpcCount;
    } else if (!rpcErr && rpcCount === null) {
      logPrivateError('ExamPapersDownloadNotFound', { id }, req);
      return res.status(404).json({ success: false, error: 'Exam paper not found.' });
    } else {
      const { data: paper, error: fetchErr } = await client
        .from('resources_exam_papers')
        .select('downloads, status')
        .eq('id', id)
        .single();

      if (fetchErr || !paper || paper.status !== 'approved') {
        logPrivateError('ExamPapersDownloadNotFound', { id, fetchErr }, req);
        return res.status(404).json({ success: false, error: 'Exam paper not found.' });
      }

      newCount = (paper.downloads || 0) + 1;
      const { error: updateErr } = await client
        .from('resources_exam_papers')
        .update({ downloads: newCount })
        .eq('id', id);

      if (updateErr) throw updateErr;
    }

    appCache.delete(`exam-papers:id:${id}`);
    appCache.invalidatePrefix('stats:');
    res.json({ success: true, downloads: newCount });
  } catch (error) {
    return sendGenericError(res, error, {
      context: 'ExamPapersDownloadError',
      status: 500,
      req,
      message: 'Failed to record exam paper download.',
    });
  }
});

export default router;
