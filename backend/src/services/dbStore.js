import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { supabase } from './supabase.js';
import { INITIAL_COURSES, INITIAL_LIBRARY_ITEMS } from './seedData.js';
import { CAREER_PATHS } from '../../../frontend/src/data/careerData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../../db_data');
const STORE_FILE = path.join(DATA_DIR, 'db_store.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function loadLocalStore() {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const content = fs.readFileSync(STORE_FILE, 'utf-8');
      return JSON.parse(content);
    }
  } catch (err) {
    console.warn('[dbStore] Could not read local store, creating new one:', err.message);
  }

  // Initialize with seed data
  const initial = {
    courses: [...INITIAL_COURSES],
    roadmaps: [...CAREER_PATHS],
    library_items: [...INITIAL_LIBRARY_ITEMS],
    updated_at: new Date().toISOString(),
  };

  saveLocalStore(initial);
  return initial;
}

function saveLocalStore(data) {
  try {
    data.updated_at = new Date().toISOString();
    fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('[dbStore] Failed to write local store:', err.message);
  }
}

let memoryStore = loadLocalStore();

/* =========================================================================
 * 1. COURSES
 * ========================================================================= */

export async function getCoursesFromDB({ department, search } = {}) {
  try {
    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      if (data.length === 0 && memoryStore.courses.length > 0) {
        // Table exists but is empty - seed from initial memoryStore
        try {
          await supabase.from('courses').upsert(
            memoryStore.courses.map((c) => ({
              id: c.id,
              title: c.title,
              code: c.code,
              dept: c.dept || c.department,
              semester: Number(c.semester) || 1,
              level: c.level || 'Core Course',
              modules: Number(c.modules) || 5,
              topics: c.topics || [],
              description: c.description || '',
            }))
          );
        } catch {}
      } else if (data.length > 0) {
        let results = data;
        if (department && department !== 'All Departments') {
          results = results.filter((c) => c.dept === department);
        }
        if (search) {
          const s = search.toLowerCase();
          results = results.filter(
            (c) =>
              c.title?.toLowerCase().includes(s) ||
              c.code?.toLowerCase().includes(s) ||
              c.dept?.toLowerCase().includes(s)
          );
        }
        return results;
      }
    }
  } catch {
    // Supabase unavailable or table missing - fallback to local store
  }

  // Local fallback
  let list = memoryStore.courses || [];
  if (department && department !== 'All Departments') {
    list = list.filter((c) => c.dept === department);
  }
  if (search) {
    const s = search.toLowerCase();
    list = list.filter(
      (c) =>
        c.title?.toLowerCase().includes(s) ||
        c.code?.toLowerCase().includes(s) ||
        c.dept?.toLowerCase().includes(s)
    );
  }
  return list;
}

export async function addCourseToDB(courseData) {
  const newCourse = {
    id: courseData.id || `course-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    title: courseData.title?.trim(),
    code: (courseData.code || '').trim().toUpperCase(),
    dept: courseData.dept || courseData.department || 'General / All Branches',
    semester: Number(courseData.semester) || 1,
    level: courseData.level || 'Core Course',
    modules: Number(courseData.modules) || 5,
    topics: Array.isArray(courseData.topics) ? courseData.topics : [],
    description: courseData.description || '',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  // Write to Supabase if available
  try {
    await supabase.from('courses').insert([newCourse]);
  } catch (err) {
    console.warn('[dbStore] Supabase courses insert skipped:', err.message);
  }

  // Write to local store
  memoryStore.courses = [newCourse, ...memoryStore.courses.filter((c) => c.id !== newCourse.id)];
  saveLocalStore(memoryStore);
  return newCourse;
}

export async function deleteCourseFromDB(id) {
  try {
    await supabase.from('courses').delete().eq('id', id);
  } catch {}

  memoryStore.courses = memoryStore.courses.filter((c) => c.id !== id);
  saveLocalStore(memoryStore);
  return true;
}

/* =========================================================================
 * 2. ROADMAPS
 * ========================================================================= */

export async function getRoadmapsFromDB({ department, category } = {}) {
  try {
    const { data, error } = await supabase
      .from('roadmaps')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      if (data.length === 0 && memoryStore.roadmaps.length > 0) {
        // Table exists but is empty - seed initial
        try {
          await supabase.from('roadmaps').upsert(
            memoryStore.roadmaps.map((r) => ({
              id: r.id,
              title: r.title,
              department: r.department,
              category: r.category,
              demand_level: r.demandLevel || r.demand_level || 'High',
              avg_salary: r.avgSalary || r.avg_salary || '₹6 - ₹18 LPA',
              summary: r.summary || '',
              primary_skills: r.primarySkills || r.primary_skills || [],
              secondary_skills: r.secondarySkills || r.secondary_skills || [],
              tools_and_frameworks: r.toolsAndFrameworks || r.tools_and_frameworks || [],
              top_recruiters: r.topRecruiters || r.top_recruiters || [],
              certifications: r.keyCertifications || r.certifications || [],
              project_ideas: r.projectIdeas || r.project_ideas || [],
            }))
          );
        } catch {}
      } else if (data.length > 0) {
        let results = data.map((r) => ({
          ...r,
          demandLevel: r.demand_level || r.demandLevel,
          avgSalary: r.avg_salary || r.avgSalary,
          primarySkills: r.primary_skills || r.primarySkills || [],
          secondarySkills: r.secondary_skills || r.secondarySkills || [],
          toolsAndFrameworks: r.tools_and_frameworks || r.toolsAndFrameworks || [],
          topRecruiters: r.top_recruiters || r.topRecruiters || [],
          keyCertifications: r.certifications || r.keyCertifications || [],
          projectIdeas: r.project_ideas || r.projectIdeas || [],
        }));

        if (department && department !== 'All Branches' && department !== 'All Departments') {
          results = results.filter(
            (r) => r.department === department || r.department === 'All Departments'
          );
        }
        if (category && category !== 'All Categories') {
          results = results.filter((r) => r.category === category);
        }
        return results;
      }
    }
  } catch {
    // Supabase unavailable or table missing - fallback to local store
  }

  // Local fallback
  let list = memoryStore.roadmaps || [];
  if (department && department !== 'All Branches' && department !== 'All Departments') {
    list = list.filter(
      (r) => r.department === department || r.department === 'All Departments'
    );
  }
  if (category && category !== 'All Categories') {
    list = list.filter((r) => r.category === category);
  }
  return list;
}

export async function addRoadmapToDB(roadmapData) {
  const newRoadmap = {
    id: roadmapData.id || `roadmap-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    title: roadmapData.title?.trim(),
    department: roadmapData.department || 'Computer Science & Engineering',
    category: roadmapData.category || 'Software & IT',
    demandLevel: roadmapData.demandLevel || roadmapData.demand_level || 'High',
    demand_level: roadmapData.demandLevel || roadmapData.demand_level || 'High',
    avgSalary: roadmapData.avgSalary || roadmapData.avg_salary || '₹6 - ₹18 LPA',
    avg_salary: roadmapData.avgSalary || roadmapData.avg_salary || '₹6 - ₹18 LPA',
    summary: roadmapData.summary || '',
    primarySkills: roadmapData.primarySkills || roadmapData.coreSkills || roadmapData.primary_skills || [],
    primary_skills: roadmapData.primarySkills || roadmapData.coreSkills || roadmapData.primary_skills || [],
    secondarySkills: roadmapData.secondarySkills || roadmapData.secondary_skills || [],
    secondary_skills: roadmapData.secondarySkills || roadmapData.secondary_skills || [],
    toolsAndFrameworks: roadmapData.toolsAndFrameworks || roadmapData.tools_and_frameworks || [],
    tools_and_frameworks: roadmapData.toolsAndFrameworks || roadmapData.tools_and_frameworks || [],
    topRecruiters: roadmapData.topRecruiters || roadmapData.top_recruiters || ['Campus Top Recruiters', 'Tech MNCs'],
    top_recruiters: roadmapData.topRecruiters || roadmapData.top_recruiters || ['Campus Top Recruiters', 'Tech MNCs'],
    keyCertifications: roadmapData.keyCertifications || roadmapData.certifications || [],
    certifications: roadmapData.keyCertifications || roadmapData.certifications || [],
    projectIdeas: roadmapData.projectIdeas || roadmapData.project_ideas || [],
    project_ideas: roadmapData.projectIdeas || roadmapData.project_ideas || [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  try {
    await supabase.from('roadmaps').insert([{
      id: newRoadmap.id,
      title: newRoadmap.title,
      department: newRoadmap.department,
      category: newRoadmap.category,
      demand_level: newRoadmap.demand_level,
      avg_salary: newRoadmap.avg_salary,
      summary: newRoadmap.summary,
      primary_skills: newRoadmap.primary_skills,
      secondary_skills: newRoadmap.secondary_skills,
      tools_and_frameworks: newRoadmap.tools_and_frameworks,
      top_recruiters: newRoadmap.top_recruiters,
      certifications: newRoadmap.certifications,
      project_ideas: newRoadmap.project_ideas,
    }]);
  } catch (err) {
    console.warn('[dbStore] Supabase roadmaps insert skipped:', err.message);
  }

  memoryStore.roadmaps = [newRoadmap, ...memoryStore.roadmaps.filter((r) => r.id !== newRoadmap.id)];
  saveLocalStore(memoryStore);
  return newRoadmap;
}

export async function deleteRoadmapFromDB(id) {
  try {
    await supabase.from('roadmaps').delete().eq('id', id);
  } catch {}

  memoryStore.roadmaps = memoryStore.roadmaps.filter((r) => r.id !== id);
  saveLocalStore(memoryStore);
  return true;
}

/* =========================================================================
 * 3. LIBRARY ITEMS (Books, Digital Repositories, Portals)
 * ========================================================================= */

export async function getLibraryItemsFromDB({ category, resourceType, department, search } = {}) {
  try {
    const { data, error } = await supabase
      .from('library_items')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      if (data.length === 0 && memoryStore.library_items.length > 0) {
        // Seed initial library items to Supabase
        try {
          await supabase.from('library_items').upsert(
            memoryStore.library_items.map((item) => ({
              id: item.id,
              title: item.title,
              author: item.author || '',
              category: item.category || 'General',
              department: item.department || 'All Departments',
              resource_type: item.resource_type || item.resourceType || 'book',
              url: item.url,
              cover_url: item.cover_url || item.coverUrl || '',
              badge: item.badge || '',
              description: item.description || '',
            }))
          );
        } catch {}
      } else if (data.length > 0) {
        let results = data;
        if (resourceType) {
          results = results.filter((item) => item.resource_type === resourceType);
        }
        if (department && department !== 'All Departments') {
          results = results.filter((item) => item.department === department || item.department === 'All Departments');
        }
        if (search) {
          const s = search.toLowerCase();
          results = results.filter(
            (item) =>
              item.title?.toLowerCase().includes(s) ||
              item.author?.toLowerCase().includes(s) ||
              item.description?.toLowerCase().includes(s)
          );
        }
        return results;
      }
    }
  } catch {
    // Supabase unavailable or table missing - fallback to local store
  }

  // Local fallback
  let list = memoryStore.library_items || [];
  if (resourceType) {
    list = list.filter((item) => (item.resource_type || item.resourceType) === resourceType);
  }
  if (department && department !== 'All Departments') {
    list = list.filter((item) => item.department === department || item.department === 'All Departments');
  }
  if (search) {
    const s = search.toLowerCase();
    list = list.filter(
      (item) =>
        item.title?.toLowerCase().includes(s) ||
        item.author?.toLowerCase().includes(s) ||
        item.description?.toLowerCase().includes(s)
    );
  }
  return list;
}

export async function addLibraryItemToDB(itemData) {
  const newItem = {
    id: itemData.id || `lib-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    title: itemData.title?.trim(),
    author: itemData.author?.trim() || '',
    category: itemData.category || 'General',
    department: itemData.department || 'All Departments',
    resource_type: itemData.resource_type || itemData.resourceType || 'book',
    url: itemData.url?.trim(),
    cover_url: itemData.cover_url || itemData.coverUrl || '',
    badge: itemData.badge || '',
    description: itemData.description?.trim() || '',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  try {
    await supabase.from('library_items').insert([{
      id: newItem.id,
      title: newItem.title,
      author: newItem.author,
      category: newItem.category,
      department: newItem.department,
      resource_type: newItem.resource_type,
      url: newItem.url,
      cover_url: newItem.cover_url,
      badge: newItem.badge,
      description: newItem.description,
    }]);
  } catch (err) {
    console.warn('[dbStore] Supabase library insert skipped:', err.message);
  }

  memoryStore.library_items = [newItem, ...memoryStore.library_items.filter((l) => l.id !== newItem.id)];
  saveLocalStore(memoryStore);
  return newItem;
}

export async function deleteLibraryItemFromDB(id) {
  try {
    await supabase.from('library_items').delete().eq('id', id);
  } catch {}

  memoryStore.library_items = memoryStore.library_items.filter((l) => l.id !== id);
  saveLocalStore(memoryStore);
  return true;
}
