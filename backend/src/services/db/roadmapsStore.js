import { getSupabaseAdminClient, supabase } from "../supabase.js";
import { deleteStorageFileByUrl } from "../supabaseStorage.js";
import {
  memoryStore,
  saveLocalStore,
  getCached,
  setCached,
  invalidateCache,
} from "./storeCore.js";

const roadmapKey = (r) =>
  `${(r.title || "").trim().toLowerCase()}::${(r.category || "").trim().toLowerCase()}`;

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
              department: r.department || "All Departments",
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
    department: roadmapData.department || "All Departments",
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
    department: newRoadmap.department,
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

  const writeClient = getSupabaseAdminClient() || supabase;
  let { error } = await writeClient.from("course_roadmaps").insert([
    {
      ...basePayload,
      roadmap_steps: newRoadmap.roadmap_steps,
      recommended_courses: newRoadmap.recommended_courses,
    },
  ]);
  if (error) {
    ({ error } = await writeClient.from("course_roadmaps").insert([basePayload]));
  }
  if (error) {
    throw new Error(error.message || "Failed to create roadmap in database");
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
    ...(updates.department && { department: updates.department }),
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

  const writeClient = getSupabaseAdminClient() || supabase;
  const extendedUpdate = {
    ...baseUpdate,
    ...(nextSteps && { roadmap_steps: nextSteps }),
    ...(nextCourses && { recommended_courses: nextCourses }),
  };
  let { error } = await writeClient
    .from("course_roadmaps")
    .update(extendedUpdate)
    .eq("id", id);
  if (error && Object.keys(baseUpdate).length > 0) {
    ({ error } = await writeClient.from("course_roadmaps").update(baseUpdate).eq("id", id));
  }
  if (error) {
    throw new Error(error.message || "Failed to update roadmap in database");
  }

  memoryStore.roadmaps = memoryStore.roadmaps.map((r) =>
    r.id === id ? updatedRoadmap : r,
  );
  saveLocalStore(memoryStore);
  await invalidateCache("roadmaps");
  return mapRoadmapRecord(updatedRoadmap);
}

export async function deleteRoadmapFromDB(id) {
  const writeClient = getSupabaseAdminClient() || supabase;
  const { data: existing } = await writeClient
    .from("course_roadmaps")
    .select("file_url")
    .eq("id", id)
    .maybeSingle();

  const { error } = await writeClient.from("course_roadmaps").delete().eq("id", id);
  if (error) {
    throw new Error(error.message || "Failed to delete roadmap from database");
  }

  if (existing?.file_url) {
    try {
      await deleteStorageFileByUrl(existing.file_url, {
        useAdminClient: Boolean(getSupabaseAdminClient()),
      });
    } catch (storageErr) {
      console.warn("[RoadmapsStorageDeleteWarning]", storageErr?.message || storageErr);
    }
  }

  memoryStore.roadmaps = (memoryStore.roadmaps || []).filter(
    (r) => r.id !== id,
  );
  saveLocalStore(memoryStore);
  await invalidateCache("roadmaps");
  return true;
}
