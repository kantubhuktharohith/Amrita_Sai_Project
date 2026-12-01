import { Router } from 'express';
import {
  getRoadmapsFromDB,
  addRoadmapToDB,
  updateRoadmapInDB,
  deleteRoadmapFromDB,
} from '../services/dbStore.js';

const router = Router();

const CAREER_CATEGORIES = [
  'All Categories',
  'Software & IT',
  'AI & Data',
  'Hardware & Core',
  'Cyber & Cloud',
  'Civil & Structural',
  'Government & Higher Studies',
];

// GET /api/career/categories
router.get('/categories', (_req, res) => {
  res.json({ success: true, data: CAREER_CATEGORIES });
});

// GET /api/career/roadmap-summary
router.get('/roadmap-summary', (_req, res) => {
  res.json({
    success: true,
    data: [
      { year: 1, title: 'Foundation & Discovery', focus: 'Programming basics, problem solving, mathematics, communication' },
      { year: 2, title: 'Core Engineering & Skill Building', focus: 'DSA, DBMS, OS, computer networks, first full projects' },
      { year: 3, title: 'Specialization & Internships', focus: 'Advanced domain stack, internships, competitive coding, mock interviews' },
      { year: 4, title: 'Placements & Final Year Capstone', focus: 'Campus drives, capstone project, system design, higher studies prep' },
    ],
  });
});

// GET /api/career/roadmaps - Get all career roadmaps from database
router.get('/roadmaps', async (req, res) => {
  try {
    const { department, category } = req.query;
    const roadmaps = await getRoadmapsFromDB({ department, category });
    res.json({
      success: true,
      count: roadmaps.length,
      data: roadmaps,
    });
  } catch (error) {
    console.error('Error fetching career roadmaps:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch roadmaps' });
  }
});

// POST /api/career/roadmaps - Add new career roadmap
router.post('/roadmaps', async (req, res) => {
  try {
    const {
      title,
      category,
      summary,
      primarySkills,
      coreSkills,
      topRecruiters,
      file_url,
      file_name,
      file_type,
      file_size,
    } = req.body;
    if (!title) {
      return res.status(400).json({ success: false, error: 'Roadmap title is required' });
    }

    const created = await addRoadmapToDB({
      title,
      category,
      summary,
      primarySkills: primarySkills || coreSkills,
      topRecruiters,
      file_url,
      file_name,
      file_type,
      file_size,
    });

    res.status(201).json({
      success: true,
      message: 'Roadmap created successfully',
      data: created,
    });
  } catch (error) {
    console.error('Error adding career roadmap:', error);
    res.status(500).json({ success: false, error: 'Failed to create roadmap' });
  }
});

// PUT /api/career/roadmaps/:id - Update career roadmap
router.put('/roadmaps/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await updateRoadmapInDB(id, req.body);
    res.json({
      success: true,
      message: 'Roadmap updated successfully',
      data: updated,
    });
  } catch (error) {
    console.error('Error updating career roadmap:', error);
    res.status(500).json({ success: false, error: 'Failed to update roadmap' });
  }
});

// DELETE /api/career/roadmaps/:id - Delete career roadmap
router.delete('/roadmaps/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await deleteRoadmapFromDB(id);
    res.json({
      success: true,
      message: 'Roadmap deleted successfully',
      id,
    });
  } catch (error) {
    console.error('Error deleting career roadmap:', error);
    res.status(500).json({ success: false, error: 'Failed to delete roadmap' });
  }
});

export default router;
