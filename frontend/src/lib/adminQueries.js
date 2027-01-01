import { api } from "@/lib/api";

const EMPTY_TRACKING = {
  profileCompletion: 0,
  completedFieldsCount: 0,
  totalFieldsCount: 10,
  performanceScore: 0,
  performanceTier: "Needs Attention",
};

const normalizeEmail = (value) =>
  String(value || "")
    .trim()
    .toLowerCase();

const mapProfileToTrackedStudent = (p) => ({
  id: p.user_id || p.id,
  profile_id: p.id,
  user_id: p.user_id,
  source: "profile",
  full_name: p.full_name || "Student Member",
  email: p.email || "",
  department: p.department || "",
  year: p.year || null,
  avatar_url: p.avatar_url || null,
  bio: p.bio || "",
  skills: Array.isArray(p.skills) ? p.skills : [],
  github_url: p.github_url || "",
  linkedin_url: p.linkedin_url || "",
  twitter_url: p.twitter_url || "",
  website_url: p.website_url || "",
  enrolled_courses: [],
  tracking: { ...EMPTY_TRACKING },
});

const mapDirectoryStudentToTracked = (s) => ({
  id: `dir_${s.id || s.email_id}`,
  student_id: s.id || s.email_id,
  source: "directory",
  roll_number: s.roll_number || "",
  full_name: s.full_name || "Student",
  email: s.email_id || s.email || "",
  phone_number: s.phone_number || "",
  department: s.department || "",
  year: s.year || null,
  enrolled_courses: Array.isArray(s.enrolled_courses) ? s.enrolled_courses : [],
  tracking: { ...EMPTY_TRACKING },
});

export async function fetchTrackedStudents() {
  try {
    const res = await api.admin.getStudentTracking();
    if (Array.isArray(res?.data)) return res.data;
  } catch (err) {
    console.warn("Falling back to profiles + students list:", err?.message);
  }

  const [profilesRes, studentsRes] = await Promise.allSettled([
    api.profiles.list(),
    api.admin.getStudents(),
  ]);

  const profiles =
    profilesRes.status === "fulfilled" ? profilesRes.value?.data || [] : [];
  const students =
    studentsRes.status === "fulfilled" ? studentsRes.value?.data || [] : [];

  const profileEmails = new Set(
    profiles.map((p) => normalizeEmail(p.email)).filter(Boolean),
  );

  const mappedProfiles = profiles.map(mapProfileToTrackedStudent);
  const mappedStudents = students
    .filter((s) => {
      const semail = normalizeEmail(s.email_id || s.email);
      return !semail || !profileEmails.has(semail);
    })
    .map(mapDirectoryStudentToTracked);

  return [...mappedProfiles, ...mappedStudents];
}
