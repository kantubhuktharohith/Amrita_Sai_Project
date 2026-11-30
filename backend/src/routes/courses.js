import { Router } from 'express';
import {
  getCoursesFromDB,
  addCourseToDB,
  deleteCourseFromDB,
} from '../services/dbStore.js';

const router = Router();

// GET /api/courses - List courses with optional department and search filters
router.get('/', async (req, res) => {
  try {
    const { department, search } = req.query;
    const courses = await getCoursesFromDB({ department, search });
    res.json({
      success: true,
      count: courses.length,
      data: courses,
    });
  } catch (error) {
    console.error('Error fetching courses:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch courses' });
  }
});

// POST /api/courses - Add new course (Admins / Authenticated)
router.post('/', async (req, res) => {
  try {
    const { title, code, dept, department, semester, level, modules, topics, description } = req.body;
    if (!title) {
      return res.status(400).json({ success: false, error: 'Course title is required' });
    }

    const created = await addCourseToDB({
      title,
      code,
      dept: dept || department,
      semester,
      level,
      modules,
      topics,
      description,
    });

    res.status(201).json({
      success: true,
      message: 'Course created successfully',
      data: created,
    });
  } catch (error) {
    console.error('Error adding course:', error);
    res.status(500).json({ success: false, error: 'Failed to create course' });
  }
});

// DELETE /api/courses/:id - Delete course
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await deleteCourseFromDB(id);
    res.json({
      success: true,
      message: 'Course deleted successfully',
      id,
    });
  } catch (error) {
    console.error('Error deleting course:', error);
    res.status(500).json({ success: false, error: 'Failed to delete course' });
  }
});

export default router;
