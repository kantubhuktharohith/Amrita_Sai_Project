import { Router } from 'express';
import multer from 'multer';
import * as XLSX from 'xlsx';
import { supabase } from '../services/supabase.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import {
  getStudentsFromDB,
  addStudentToDB,
  deleteStudentFromDB,
  bulkAddStudentsToDB,
} from '../services/dbStore.js';

const uploadSpreadsheet = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

function normalizeStudentRow(rawRow) {
  const normalized = {};
  for (const [rawKey, value] of Object.entries(rawRow)) {
    const key = String(rawKey).trim().toLowerCase().replace(/[\s_-]+/g, ' ');
    if (
      key === 'roll number' ||
      key === 'roll no' ||
      key === 'rollno' ||
      key === 'reg no' ||
      key === 'registration number' ||
      key === 'htno' ||
      key === 'hall ticket'
    ) {
      normalized.roll_number = value;
    } else if (
      key === 'full name' ||
      key === 'name' ||
      key === 'student name'
    ) {
      normalized.full_name = value;
    } else if (key === 'email' || key === 'email address' || key === 'e mail' || key === 'mail') {
      normalized.email = value;
    } else if (
      key === 'phone number' ||
      key === 'phone' ||
      key === 'mobile' ||
      key === 'mobile number' ||
      key === 'contact'
    ) {
      normalized.phone_number = value;
    } else if (key === 'department' || key === 'dept' || key === 'branch') {
      normalized.department = value;
    } else if (key === 'year' || key === 'study year' || key === 'academic year') {
      normalized.year = value;
    } else if (
      key === 'enrolled courses' ||
      key === 'courses' ||
      key === 'subjects'
    ) {
      normalized.enrolled_courses = value;
    }
  }
  return normalized;
}

const router = Router();

// GET /api/admin/all-uploads - Get all notes and exam papers
router.get('/all-uploads', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const { data: notes, error: notesErr } = await supabase
      .from('notes')
      .select('*')
      .order('created_at', { ascending: false });

    if (notesErr) throw notesErr;

    const { data: papers, error: papersErr } = await supabase
      .from('exam_papers')
      .select('*')
      .order('created_at', { ascending: false });

    if (papersErr) throw papersErr;

    res.json({
      success: true,
      data: {
        notes: notes || [],
        examPapers: papers || [],
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT /api/admin/notes/:id/status - Update note status (approve/reject)
router.put('/notes/:id/status', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'approved' | 'rejected' | 'pending'
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid status value' });
    }

    const { data, error } = await supabase
      .from('notes')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT /api/admin/exam-papers/:id/status - Update exam paper status
router.put('/exam-papers/:id/status', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid status value' });
    }

    const { data, error } = await supabase
      .from('exam_papers')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/admin/students - List all student records
router.get('/students', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const students = await getStudentsFromDB();
    res.json({ success: true, data: students });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/admin/students - Manually add a student record
router.post('/students', requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      rollNumber,
      fullName,
      email,
      phoneNumber,
      department,
      year,
      enrolledCourses,
    } = req.body;

    if (!rollNumber || !rollNumber.trim()) {
      return res.status(400).json({ success: false, error: 'Roll number is required' });
    }
    if (!fullName || !fullName.trim()) {
      return res.status(400).json({ success: false, error: 'Student name is required' });
    }

    const coursesList = Array.isArray(enrolledCourses)
      ? enrolledCourses
      : typeof enrolledCourses === 'string'
        ? enrolledCourses.split(',').map((c) => c.trim()).filter(Boolean)
        : [];

    const student = await addStudentToDB({
      roll_number: rollNumber,
      full_name: fullName,
      email,
      phone_number: phoneNumber,
      department,
      year,
      enrolled_courses: coursesList,
    });

    res.status(201).json({
      success: true,
      data: student,
      message: 'Student added successfully!',
    });
  } catch (error) {
    const status = error.message?.includes('already exists') ? 400 : 500;
    res.status(status).json({ success: false, error: error.message });
  }
});

// POST /api/admin/students/import - Bulk import students from Excel (.xlsx/.xls/.csv)
router.post(
  '/students/import',
  requireAuth,
  requireAdmin,
  uploadSpreadsheet.single('file'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, error: 'Please upload an Excel (.xlsx, .xls) or CSV file' });
      }

      const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        return res.status(400).json({ success: false, error: 'The uploaded spreadsheet has no sheets' });
      }

      const sheet = workbook.Sheets[firstSheetName];
      const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

      if (!Array.isArray(rawRows) || rawRows.length === 0) {
        return res.status(400).json({ success: false, error: 'The uploaded spreadsheet is empty' });
      }

      const normalizedRows = rawRows.map(normalizeStudentRow);
      const result = await bulkAddStudentsToDB(normalizedRows);

      res.status(201).json({
        success: true,
        importedCount: result.importedCount,
        skippedCount: result.skippedCount,
        skippedReasons: result.skippedReasons.slice(0, 20),
        data: result.imported,
        message: `Imported ${result.importedCount} student${result.importedCount === 1 ? '' : 's'}${
          result.skippedCount > 0 ? ` (${result.skippedCount} skipped)` : ''
        }.`,
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message || 'Failed to import Excel file' });
    }
  }
);

// DELETE /api/admin/students/:id - Delete a student record
router.delete('/students/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await deleteStudentFromDB(id);
    res.json({ success: true, message: 'Student deleted successfully', id });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
