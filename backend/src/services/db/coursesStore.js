import { getSupabaseAdminClient, supabase } from "../supabase.js";
import {
  memoryStore,
  saveLocalStore,
  getCached,
  setCached,
  invalidateCache,
} from "./storeCore.js";

const courseKey = (c) =>
  `${(c.title || "").trim().toLowerCase()}::${(c.dept || "").trim().toLowerCase()}`;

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

  const writeClient = getSupabaseAdminClient() || supabase;
  // Write to Supabase and surface real DB errors instead of swallowing them
  const basePayload = {
    id: newCourse.id,
    title: newCourse.title,
    dept: newCourse.dept,
    level: newCourse.level,
    topics: newCourse.topics,
    description: newCourse.description,
  };
  let { error } = await writeClient.from("free_courses").insert([
    {
      ...basePayload,
      ...(newCourse.youtube_url
        ? { youtube_url: newCourse.youtube_url }
        : {}),
    },
  ]);
  if (error && newCourse.youtube_url) {
    ({ error } = await writeClient.from("free_courses").insert([basePayload]));
  }
  if (error) {
    throw new Error(error.message || "Failed to create course in database");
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
  const writeClient = getSupabaseAdminClient() || supabase;
  const { error } = await writeClient.from("free_courses").delete().eq("id", id);
  if (error) {
    throw new Error(error.message || "Failed to delete course from database");
  }

  memoryStore.courses = (memoryStore.courses || []).filter((c) => c.id !== id);
  saveLocalStore(memoryStore);
  await invalidateCache("courses");
  return true;
}
