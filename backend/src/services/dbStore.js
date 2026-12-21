import { getSupabaseAdminClient, supabase } from "./supabase.js";
import {
  INITIAL_COURSES,
  INITIAL_LIBRARY_ITEMS,
  INITIAL_STUDENT_PERKS,
} from "./seedData.js";
import { appCache } from "../utils/cache.js";

const courseKey = (c) =>
  `${(c.title || "").trim().toLowerCase()}::${(c.dept || "").trim().toLowerCase()}`;
const roadmapKey = (r) =>
  `${(r.title || "").trim().toLowerCase()}::${(r.category || "").trim().toLowerCase()}`;
const libraryKey = (item) =>
  `${(item.title || "").trim().toLowerCase()}::${(item.url || "").trim().toLowerCase()}`;
const studentPerkKey = (item) =>
  `${(item.name || "").trim().toLowerCase()}::${(item.url || "").trim().toLowerCase()}`;

function loadLocalStore() {
  return {
    courses: [...INITIAL_COURSES],
    roadmaps: [],
    library_items: [...INITIAL_LIBRARY_ITEMS],
    student_perks: [...INITIAL_STUDENT_PERKS],
    updated_at: new Date().toISOString(),
  };
}

function saveLocalStore(_data) {}

let memoryStore = loadLocalStore();

const DB_STORE_CACHE_TTL_MS = 2 * 60 * 1000;

async function getCached(key) {
  return appCache.get(`dbStore:${key}`) ?? null;
}

async function setCached(key, data) {
  appCache.set(`dbStore:${key}`, data, DB_STORE_CACHE_TTL_MS);
}

async function invalidateCache(key) {
  appCache.delete(`dbStore:${key}`);
}

function filterCourses(list, department, search) {
  let results = list;
  if (department && department !== "All Departments") {
    results = results.filter((c) => c.dept === department);
  }
  if (search) {
    const s = search.toLowerCase();
    results = results.filter(
      (c) =>
        c.title?.toLowerCase().includes(s) ||
        c.code?.toLowerCase().includes(s) ||
        c.dept?.toLowerCase().includes(s),
    );
  }
  return results;
}

function filterRoadmaps(list, department, category) {
  let results = list;
  if (
    department &&
    department !== "All Branches" &&
    department !== "All Departments"
  ) {
    results = results.filter(
      (r) => r.department === department || r.department === "All Departments",
    );
  }
  if (category && category !== "All Categories") {
    results = results.filter((r) => r.category === category);
  }
  return results;
}

function filterLibraryItems(list, resourceType, department, search) {
  let results = list;
  if (resourceType) {
    results = results.filter(
      (item) => (item.resource_type || item.resourceType) === resourceType,
    );
  }
  if (department && department !== "All Departments") {
    results = results.filter(
      (item) =>
        item.department === department || item.department === "All Departments",
    );
  }
  if (search) {
    const s = search.toLowerCase();
    results = results.filter(
      (item) =>
        item.title?.toLowerCase().includes(s) ||
        item.author?.toLowerCase().includes(s) ||
        item.description?.toLowerCase().includes(s),
    );
  }
  return results;
}

/* =========================================================================
 * 1. COURSES
 * ========================================================================= */

export async function getCoursesFromDB({ department, search } = {}) {
  const cached = await getCached("courses");
  if (cached) return filterCourses(cached, department, search);

  try {
    const { data, error } = await supabase
      .from("free_courses")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data) && data.length > 0) {
      const localById = new Map(
        (memoryStore.courses || []).map((c) => [c.id, c]),
      );
      const all = data.map((c) => ({
        ...c,
        youtube_url: c.youtube_url || localById.get(c.id)?.youtube_url || "",
      }));
      await setCached("courses", all);
      return filterCourses(all, department, search);
    }
  } catch {
    // Supabase unavailable or table missing - fallback to local store
  }

  return filterCourses(memoryStore.courses || [], department, search);
}

export async function addCourseToDB(courseData) {
  const newCourse = {
    id:
      courseData.id ||
      `course-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    title: courseData.title?.trim(),
    dept: courseData.dept || courseData.department || "General / All Branches",
    level: courseData.level || "Core Course",
    topics: Array.isArray(courseData.topics) ? courseData.topics : [],
    description: courseData.description || "",
    youtube_url: courseData.youtube_url?.trim() || "",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  // Write to Supabase if available
  try {
    const basePayload = {
      id: newCourse.id,
      title: newCourse.title,
      dept: newCourse.dept,
      level: newCourse.level,
      topics: newCourse.topics,
      description: newCourse.description,
    };
    const { error } = await supabase.from("free_courses").insert([
      {
        ...basePayload,
        ...(newCourse.youtube_url
          ? { youtube_url: newCourse.youtube_url }
          : {}),
      },
    ]);
    if (error && newCourse.youtube_url) {
      await supabase.from("free_courses").insert([basePayload]);
    }
  } catch (err) {
    console.warn("[dbStore] Supabase courses insert skipped:", err.message);
  }

  // Write to local store (deduplicate by id or title+dept)
  const newKey = courseKey(newCourse);
  memoryStore.courses = [
    newCourse,
    ...memoryStore.courses.filter(
      (c) => c.id !== newCourse.id && courseKey(c) !== newKey,
    ),
  ];
  saveLocalStore(memoryStore);
  await invalidateCache("courses");
  return newCourse;
}

export async function deleteCourseFromDB(id) {
  const { error } = await supabase.from("free_courses").delete().eq("id", id);
  if (error) {
    throw new Error(error.message || "Failed to delete course from database");
  }

  memoryStore.courses = (memoryStore.courses || []).filter((c) => c.id !== id);
  saveLocalStore(memoryStore);
  await invalidateCache("courses");
  return true;
}

/* =========================================================================
 * 2. ROADMAPS
 * ========================================================================= */

function mapRoadmapRecord(r, fallbackItem = null) {
  const roadmapSteps =
    (Array.isArray(r.roadmap_steps) && r.roadmap_steps.length > 0
      ? r.roadmap_steps
      : null) ||
    (Array.isArray(r.roadmapSteps) && r.roadmapSteps.length > 0
      ? r.roadmapSteps
      : null) ||
    fallbackItem?.roadmapSteps ||
    fallbackItem?.roadmap_steps ||
    [];

  const recommendedCoursesInCollege =
    (Array.isArray(r.recommended_courses) && r.recommended_courses.length > 0
      ? r.recommended_courses
      : null) ||
    (Array.isArray(r.recommendedCoursesInCollege) &&
    r.recommendedCoursesInCollege.length > 0
      ? r.recommendedCoursesInCollege
      : null) ||
    fallbackItem?.recommendedCoursesInCollege ||
    [];

  return {
    ...r,
    demandLevel: r.demand_level || r.demandLevel,
    avgSalary: r.avg_salary || r.avgSalary,
    primarySkills: r.primary_skills || r.primarySkills || [],
    secondarySkills: r.secondary_skills || r.secondarySkills || [],
    toolsAndFrameworks: r.tools_and_frameworks || r.toolsAndFrameworks || [],
    topRecruiters: r.top_recruiters || r.topRecruiters || [],
    keyCertifications: r.certifications || r.keyCertifications || [],
    projectIdeas: r.project_ideas || r.projectIdeas || [],
    roadmapSteps,
    roadmap_steps: roadmapSteps,
    recommendedCoursesInCollege,
    analysisMode:
      r.analysis_mode || r.analysisMode || fallbackItem?.analysisMode || null,
    file_url: r.file_url || fallbackItem?.file_url || null,
    file_name: r.file_name || fallbackItem?.file_name || null,
    file_type: r.file_type || fallbackItem?.file_type || null,
    file_size: r.file_size || fallbackItem?.file_size || null,
  };
}

export async function getRoadmapsFromDB({ department, category } = {}) {
  const cached = await getCached("roadmaps");
  if (cached) return filterRoadmaps(cached, department, category);

  try {
    const { data, error } = await supabase
      .from("course_roadmaps")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      if (data.length === 0 && memoryStore.roadmaps.length > 0) {
        // Table exists but is empty - seed initial
        try {
          await supabase.from("course_roadmaps").upsert(
            memoryStore.roadmaps.map((r) => ({
              id: r.id,
              title: r.title,
              category: r.category,
              summary: r.summary || "",
              file_url: r.file_url || r.fileUrl || null,
              file_name: r.file_name || r.fileName || null,
              file_type: r.file_type || r.fileType || null,
              file_size: r.file_size || r.fileSize || null,
              primary_skills: r.primarySkills || r.primary_skills || [],
              secondary_skills: r.secondarySkills || r.secondary_skills || [],
              tools_and_frameworks:
                r.toolsAndFrameworks || r.tools_and_frameworks || [],
              top_recruiters: r.topRecruiters || r.top_recruiters || [],
              certifications: r.keyCertifications || r.certifications || [],
              project_ideas: r.projectIdeas || r.project_ideas || [],
            })),
          );
        } catch {
          // Ignore seed sync errors; fallback data remains in memory
        }
      } else if (data.length > 0) {
        const localById = new Map(
          (memoryStore.roadmaps || []).map((item) => [item.id, item]),
        );
        const all = data.map((r) => mapRoadmapRecord(r, localById.get(r.id)));
        await setCached("roadmaps", all);
        return filterRoadmaps(all, department, category);
      }
    }
  } catch {
    // Supabase unavailable or table missing - fallback to local store
  }

  // Local fallback
  const list = (memoryStore.roadmaps || []).map((r) => mapRoadmapRecord(r));
  return filterRoadmaps(list, department, category);
}

export async function addRoadmapToDB(roadmapData) {
  const roadmapSteps =
    roadmapData.roadmapSteps || roadmapData.roadmap_steps || [];
  const recommendedCourses =
    roadmapData.recommendedCoursesInCollege ||
    roadmapData.recommended_courses ||
    [];
  const primarySkills =
    roadmapData.primarySkills ||
    roadmapData.coreSkills ||
    roadmapData.primary_skills ||
    [];
  const secondarySkills =
    roadmapData.secondarySkills || roadmapData.secondary_skills || [];
  const toolsAndFrameworks =
    roadmapData.toolsAndFrameworks || roadmapData.tools_and_frameworks || [];
  const topRecruiters = roadmapData.topRecruiters ||
    roadmapData.top_recruiters || ["Campus Top Recruiters", "Tech MNCs"];
  const certifications =
    roadmapData.keyCertifications || roadmapData.certifications || [];
  const projectIdeas =
    roadmapData.projectIdeas || roadmapData.project_ideas || [];

  const newRoadmap = {
    id:
      roadmapData.id ||
      `roadmap-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    title: roadmapData.title?.trim(),
    category: roadmapData.category || "Software & IT",
    summary: roadmapData.summary || "",
    primary_skills: primarySkills,
    secondary_skills: secondarySkills,
    tools_and_frameworks: toolsAndFrameworks,
    top_recruiters: topRecruiters,
    certifications,
    project_ideas: projectIdeas,
    recommended_courses: recommendedCourses,
    roadmap_steps: roadmapSteps,
    analysisMode: roadmapData.analysisMode || null,
    file_url: roadmapData.file_url || roadmapData.fileUrl || null,
    file_name: roadmapData.file_name || roadmapData.fileName || null,
    file_type: roadmapData.file_type || roadmapData.fileType || null,
    file_size: roadmapData.file_size || roadmapData.fileSize || null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const basePayload = {
    id: newRoadmap.id,
    title: newRoadmap.title,
    category: newRoadmap.category,
    summary: newRoadmap.summary,
    file_url: newRoadmap.file_url,
    file_name: newRoadmap.file_name,
    file_type: newRoadmap.file_type,
    file_size: newRoadmap.file_size,
    primary_skills: newRoadmap.primary_skills,
    secondary_skills: newRoadmap.secondary_skills,
    tools_and_frameworks: newRoadmap.tools_and_frameworks,
    top_recruiters: newRoadmap.top_recruiters,
    certifications: newRoadmap.certifications,
    project_ideas: newRoadmap.project_ideas,
  };

  try {
    const { error } = await supabase.from("course_roadmaps").insert([
      {
        ...basePayload,
        roadmap_steps: newRoadmap.roadmap_steps,
        recommended_courses: newRoadmap.recommended_courses,
      },
    ]);
    if (error) {
      await supabase.from("course_roadmaps").insert([basePayload]);
    }
  } catch (err) {
    console.warn("[dbStore] Supabase roadmaps insert skipped:", err.message);
  }

  const newKey = roadmapKey(newRoadmap);
  memoryStore.roadmaps = [
    newRoadmap,
    ...memoryStore.roadmaps.filter(
      (r) => r.id !== newRoadmap.id && roadmapKey(r) !== newKey,
    ),
  ];
  saveLocalStore(memoryStore);
  await invalidateCache("roadmaps");
  return mapRoadmapRecord(newRoadmap);
}

export async function updateRoadmapInDB(id, updates = {}) {
  const existing = memoryStore.roadmaps.find((r) => r.id === id) || {};
  const nextPrimary =
    updates.primarySkills || updates.coreSkills || updates.primary_skills;
  const nextSecondary = updates.secondarySkills || updates.secondary_skills;
  const nextTools = updates.toolsAndFrameworks || updates.tools_and_frameworks;
  const nextRecruiters = updates.topRecruiters || updates.top_recruiters;
  const nextSteps = updates.roadmapSteps || updates.roadmap_steps;
  const nextCourses =
    updates.recommendedCoursesInCollege || updates.recommended_courses;
  const nextProjects = updates.projectIdeas || updates.project_ideas;

  const updatedRoadmap = {
    ...existing,
    ...updates,
    ...(nextPrimary && { primary_skills: nextPrimary }),
    ...(nextSecondary && { secondary_skills: nextSecondary }),
    ...(nextTools && { tools_and_frameworks: nextTools }),
    ...(nextRecruiters && { top_recruiters: nextRecruiters }),
    ...(nextSteps && { roadmap_steps: nextSteps }),
    ...(nextCourses && { recommended_courses: nextCourses }),
    ...(nextProjects && { project_ideas: nextProjects }),
    id,
    updated_at: new Date().toISOString(),
  };

  const baseUpdate = {
    ...(updates.title && { title: updates.title }),
    ...(updates.category && { category: updates.category }),
    ...(updates.summary !== undefined && { summary: updates.summary }),
    ...(updates.file_url !== undefined && { file_url: updates.file_url }),
    ...(updates.file_name !== undefined && { file_name: updates.file_name }),
    ...(updates.file_type !== undefined && { file_type: updates.file_type }),
    ...(updates.file_size !== undefined && { file_size: updates.file_size }),
    ...(nextPrimary && { primary_skills: nextPrimary }),
    ...(nextSecondary && { secondary_skills: nextSecondary }),
    ...(nextTools && { tools_and_frameworks: nextTools }),
    ...(nextRecruiters && { top_recruiters: nextRecruiters }),
    ...(nextProjects && { project_ideas: nextProjects }),
  };

  try {
    const extendedUpdate = {
      ...baseUpdate,
      ...(nextSteps && { roadmap_steps: nextSteps }),
      ...(nextCourses && { recommended_courses: nextCourses }),
    };
    const { error } = await supabase
      .from("course_roadmaps")
      .update(extendedUpdate)
      .eq("id", id);
    if (error && Object.keys(baseUpdate).length > 0) {
      await supabase.from("course_roadmaps").update(baseUpdate).eq("id", id);
    }
  } catch (err) {
    console.warn("[dbStore] Supabase roadmap update skipped:", err.message);
  }

  memoryStore.roadmaps = memoryStore.roadmaps.map((r) =>
    r.id === id ? updatedRoadmap : r,
  );
  saveLocalStore(memoryStore);
  await invalidateCache("roadmaps");
  return mapRoadmapRecord(updatedRoadmap);
}

export async function deleteRoadmapFromDB(id) {
  const { error } = await supabase.from("course_roadmaps").delete().eq("id", id);
  if (error) {
    throw new Error(error.message || "Failed to delete roadmap from database");
  }

  memoryStore.roadmaps = (memoryStore.roadmaps || []).filter(
    (r) => r.id !== id,
  );
  saveLocalStore(memoryStore);
  await invalidateCache("roadmaps");
  return true;
}

/* =========================================================================
 * 3. LIBRARY ITEMS (Books, Digital Repositories, Portals)
 * ========================================================================= */

export async function getLibraryItemsFromDB({
  resourceType,
  department,
  search,
} = {}) {
  const cached = await getCached("library_items");
  if (cached)
    return filterLibraryItems(cached, resourceType, department, search);

  try {
    const { data, error } = await supabase
      .from("technical_bodies")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      if (data.length === 0 && memoryStore.library_items.length > 0) {
        // Seed initial library items to Supabase
        try {
          await supabase.from("technical_bodies").upsert(
            memoryStore.library_items.map((item) => ({
              id: item.id,
              title: item.title,
              author: item.author || "",
              category: item.category || "General",
              department: item.department || "All Departments",
              resource_type: item.resource_type || item.resourceType || "book",
              url: item.url,
              cover_url: item.cover_url || item.coverUrl || "",
              badge: item.badge || "",
              description: item.description || "",
            })),
          );
        } catch {
          // Ignore seed sync errors; fallback data remains in memory
        }
      } else if (data.length > 0) {
        await setCached("library_items", data);
        return filterLibraryItems(data, resourceType, department, search);
      }
    }
  } catch {
    // Supabase unavailable or table missing - fallback to local store
  }

  return filterLibraryItems(
    memoryStore.library_items || [],
    resourceType,
    department,
    search,
  );
}

export async function addLibraryItemToDB(itemData) {
  const newItem = {
    id:
      itemData.id ||
      `lib-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    title: itemData.title?.trim(),
    author: itemData.author?.trim() || "",
    category: itemData.category || "General",
    department: itemData.department || "All Departments",
    resource_type: itemData.resource_type || itemData.resourceType || "book",
    url: itemData.url?.trim(),
    cover_url: itemData.cover_url || itemData.coverUrl || "",
    badge: itemData.badge || "",
    description: itemData.description?.trim() || "",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  try {
    await supabase.from("technical_bodies").insert([
      {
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
      },
    ]);
  } catch (err) {
    console.warn("[dbStore] Supabase library insert skipped:", err.message);
  }

  const newKey = libraryKey(newItem);
  memoryStore.library_items = [
    newItem,
    ...memoryStore.library_items.filter(
      (l) => l.id !== newItem.id && libraryKey(l) !== newKey,
    ),
  ];
  saveLocalStore(memoryStore);
  await invalidateCache("library_items");
  return newItem;
}

export async function deleteLibraryItemFromDB(id) {
  const { error } = await supabase.from("technical_bodies").delete().eq("id", id);
  if (error) {
    throw new Error(
      error.message || "Failed to delete library item from database",
    );
  }

  memoryStore.library_items = (memoryStore.library_items || []).filter(
    (l) => l.id !== id,
  );
  saveLocalStore(memoryStore);
  await invalidateCache("library_items");
  return true;
}

/* =========================================================================
 * STUDENT PERKS CRUD
 * ========================================================================= */

export async function getStudentPerksFromDB() {
  const cached = await getCached("student_perks");
  if (cached) return cached;

  try {
    const { data, error } = await supabase
      .from("student_perks")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      if (data.length === 0 && memoryStore.student_perks.length > 0) {
        try {
          await supabase.from("student_perks").upsert(
            memoryStore.student_perks.map((item) => ({
              id: item.id,
              name: item.name,
              provider: item.provider || "",
              category: item.category || "ai",
              badge: item.badge || "",
              benefit: item.benefit || "",
              how_to_claim: item.how_to_claim || item.howToClaim || "",
              url: item.url,
            })),
          );
        } catch {
          // Ignore seed sync errors; fallback data remains in memory
        }
      } else if (data.length > 0) {
        await setCached("student_perks", data);
        return data;
      }
    }
  } catch {
    // Supabase unavailable or table missing - fallback to local store
  }

  return memoryStore.student_perks || [];
}

export async function addStudentPerkToDB(perkData) {
  const newPerk = {
    id:
      perkData.id ||
      `perk-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    name: perkData.name?.trim(),
    provider: perkData.provider?.trim() || "",
    category: perkData.category || "ai",
    badge: perkData.badge?.trim() || "Free for Students",
    benefit: perkData.benefit?.trim() || "",
    how_to_claim:
      perkData.how_to_claim?.trim() || perkData.howToClaim?.trim() || "",
    url: perkData.url?.trim(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  try {
    await supabase.from("student_perks").insert([
      {
        id: newPerk.id,
        name: newPerk.name,
        provider: newPerk.provider,
        category: newPerk.category,
        badge: newPerk.badge,
        benefit: newPerk.benefit,
        how_to_claim: newPerk.how_to_claim,
        url: newPerk.url,
      },
    ]);
  } catch (err) {
    console.warn(
      "[dbStore] Supabase student_perks insert skipped:",
      err.message,
    );
  }

  const newKey = studentPerkKey(newPerk);
  memoryStore.student_perks = [
    newPerk,
    ...(memoryStore.student_perks || []).filter(
      (p) => p.id !== newPerk.id && studentPerkKey(p) !== newKey,
    ),
  ];
  saveLocalStore(memoryStore);
  await invalidateCache("student_perks");
  return newPerk;
}

export async function deleteStudentPerkFromDB(id) {
  const { error } = await supabase.from("student_perks").delete().eq("id", id);
  if (error) {
    throw new Error(
      error.message || "Failed to delete student perk from database",
    );
  }

  memoryStore.student_perks = (memoryStore.student_perks || []).filter(
    (p) => p.id !== id,
  );
  saveLocalStore(memoryStore);
  await invalidateCache("student_perks");
  return true;
}

/* =========================================================================
 * 4. STUDENTS (Admin Student Search & Manual Student Directory)
 * ========================================================================= */

export async function getStudentsFromDB() {
  try {
    const client = getSupabaseAdminClient() || supabase;
    const { data, error } = await client.from("students").select("email_id");

    if (!error && Array.isArray(data)) {
      return data.map((row) => ({
        id: row.email_id,
        email_id: row.email_id,
        email: row.email_id,
        full_name: row.email_id ? row.email_id.split("@")[0] : "Student",
      }));
    }
  } catch {
    // Supabase unavailable or table missing - fallback to local store
  }

  return Array.isArray(memoryStore.students) ? memoryStore.students : [];
}

export async function addStudentToDB(studentData) {
  const cleanRoll = studentData.roll_number?.trim().toUpperCase();
  const cleanName = studentData.full_name?.trim();
  const cleanEmail = studentData.email?.trim().toLowerCase() || "";
  const cleanPhone = studentData.phone_number?.trim() || "";
  const cleanDept = studentData.department?.trim() || "";
  const cleanYear = studentData.year ? Number(studentData.year) : null;
  const cleanCourses = Array.isArray(studentData.enrolled_courses)
    ? studentData.enrolled_courses.map((c) => String(c).trim()).filter(Boolean)
    : [];

  const existingLocal = (memoryStore.students || []).find(
    (s) => (s.roll_number || "").toLowerCase() === cleanRoll.toLowerCase(),
  );
  if (existingLocal) {
    throw new Error(
      `A student with roll number "${cleanRoll}" already exists.`,
    );
  }

  const newStudent = {
    id: `stu-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    roll_number: cleanRoll,
    full_name: cleanName,
    email: cleanEmail,
    phone_number: cleanPhone,
    department: cleanDept,
    year: Number.isFinite(cleanYear) ? cleanYear : null,
    enrolled_courses: cleanCourses,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  try {
    const { data, error } = await supabase
      .from("students")
      .insert([
        {
          roll_number: newStudent.roll_number,
          full_name: newStudent.full_name,
          email: newStudent.email || null,
          phone_number: newStudent.phone_number || null,
          department: newStudent.department || null,
          year: newStudent.year,
          enrolled_courses: newStudent.enrolled_courses,
        },
      ])
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new Error(
          `A student with roll number "${cleanRoll}" already exists.`,
        );
      }
      // If table doesn't exist yet in Supabase, fall through to local store
      console.warn("[dbStore] Supabase student insert skipped:", error.message);
    } else if (data) {
      return data;
    }
  } catch (err) {
    if (err.message?.includes("already exists")) throw err;
    console.warn("[dbStore] Supabase student insert fallback:", err.message);
  }

  memoryStore.students = [newStudent, ...(memoryStore.students || [])];
  saveLocalStore(memoryStore);
  return newStudent;
}

async function deleteAuthUserByEmail(email) {
  const adminClient = getSupabaseAdminClient();
  const cleanEmail = String(email || "")
    .trim()
    .toLowerCase();
  if (!adminClient || !cleanEmail) return;

  try {
    let targetUserId = null;

    // Fast lookup via profiles table
    const { data: profile } = await adminClient
      .from("profiles")
      .select("user_id")
      .ilike("email", cleanEmail)
      .maybeSingle();

    if (profile?.user_id) {
      targetUserId = profile.user_id;
    } else {
      // Fallback: search Supabase Auth users
      let page = 1;
      const perPage = 200;
      while (!targetUserId) {
        const { data: listed, error: listErr } =
          await adminClient.auth.admin.listUsers({ page, perPage });
        if (listErr || !listed?.users?.length) break;
        const match = listed.users.find(
          (u) => (u.email || "").trim().toLowerCase() === cleanEmail,
        );
        if (match) {
          targetUserId = match.id;
          break;
        }
        if (listed.users.length < perPage) break;
        page += 1;
      }
    }

    if (targetUserId) {
      const { error: deleteErr } =
        await adminClient.auth.admin.deleteUser(targetUserId);
      if (deleteErr) {
        console.warn(
          "[dbStore] Failed to delete Supabase Auth user:",
          deleteErr.message,
        );
      }
    }

    await adminClient.from("profiles").delete().ilike("email", cleanEmail);
  } catch (err) {
    console.warn("[dbStore] deleteAuthUserByEmail error:", err.message);
  }
}

export async function isStudentAllowedToLogin(email) {
  const cleanEmail = String(email || "")
    .trim()
    .toLowerCase();
  if (!cleanEmail) return false;

  try {
    const client = getSupabaseAdminClient() || supabase;
    const { data, error } = await client
      .from("students")
      .select("email_id")
      .ilike("email_id", cleanEmail)
      .maybeSingle();

    if (!error) {
      return Boolean(data);
    }
  } catch {
    // Fallback to local store if Supabase is unavailable
  }

  if (Array.isArray(memoryStore.students) && memoryStore.students.length > 0) {
    return memoryStore.students.some(
      (s) => (s.email_id || s.email || "").trim().toLowerCase() === cleanEmail,
    );
  }

  return true;
}

export async function deleteStudentFromDB(id) {
  const client = getSupabaseAdminClient() || supabase;
  const { error } = await client.from("students").delete().eq("email_id", id);
  if (error) {
    throw new Error(error.message || "Failed to delete student from database");
  }

  await deleteAuthUserByEmail(id);

  memoryStore.students = (memoryStore.students || []).filter(
    (s) => s.id !== id && s.email_id !== id,
  );
  saveLocalStore(memoryStore);
  return true;
}

export async function bulkAddStudentsToDB(rows) {
  const existing = await getStudentsFromDB();
  const seenRolls = new Set(
    existing
      .map((s) => (s.roll_number || "").trim().toUpperCase())
      .filter(Boolean),
  );

  const toInsert = [];
  const skippedReasons = [];

  rows.forEach((row, index) => {
    const rowNum = index + 2; // 1-indexed + header row
    const cleanRoll = String(row.roll_number || "")
      .trim()
      .toUpperCase();
    const cleanName = String(row.full_name || "").trim();

    if (!cleanRoll || !cleanName) {
      skippedReasons.push(`Row ${rowNum}: Missing Roll Number or Name`);
      return;
    }

    if (seenRolls.has(cleanRoll)) {
      skippedReasons.push(
        `Row ${rowNum}: Duplicate Roll Number "${cleanRoll}"`,
      );
      return;
    }

    seenRolls.add(cleanRoll);

    const parsedYear =
      row.year !== undefined &&
      row.year !== null &&
      String(row.year).trim() !== ""
        ? Number(String(row.year).replace(/[^0-9]/g, ""))
        : null;

    const coursesList = Array.isArray(row.enrolled_courses)
      ? row.enrolled_courses.map((c) => String(c).trim()).filter(Boolean)
      : typeof row.enrolled_courses === "string"
        ? row.enrolled_courses
            .split(/[,;]/)
            .map((c) => c.trim())
            .filter(Boolean)
        : [];

    toInsert.push({
      id: `stu-${Date.now()}-${index}-${Math.random().toString(36).substring(2, 6)}`,
      roll_number: cleanRoll,
      full_name: cleanName,
      email: String(row.email || "")
        .trim()
        .toLowerCase(),
      phone_number: String(row.phone_number || "").trim(),
      department: String(row.department || "").trim(),
      year:
        parsedYear &&
        Number.isFinite(parsedYear) &&
        parsedYear >= 1 &&
        parsedYear <= 6
          ? parsedYear
          : null,
      enrolled_courses: coursesList,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  });

  if (toInsert.length === 0) {
    return {
      imported: [],
      importedCount: 0,
      skippedCount: skippedReasons.length,
      skippedReasons,
    };
  }

  try {
    const supabaseRows = toInsert.map((s) => ({
      roll_number: s.roll_number,
      full_name: s.full_name,
      email: s.email || null,
      phone_number: s.phone_number || null,
      department: s.department || null,
      year: s.year,
      enrolled_courses: s.enrolled_courses,
    }));

    const { data, error } = await supabase
      .from("students")
      .insert(supabaseRows)
      .select();

    if (!error && Array.isArray(data)) {
      return {
        imported: data,
        importedCount: data.length,
        skippedCount: skippedReasons.length,
        skippedReasons,
      };
    }
    if (error) {
      console.warn(
        "[dbStore] Supabase bulk student insert skipped:",
        error.message,
      );
    }
  } catch (err) {
    console.warn(
      "[dbStore] Supabase bulk student insert fallback:",
      err.message,
    );
  }

  memoryStore.students = [...toInsert, ...(memoryStore.students || [])];
  saveLocalStore(memoryStore);

  return {
    imported: toInsert,
    importedCount: toInsert.length,
    skippedCount: skippedReasons.length,
    skippedReasons,
  };
}
