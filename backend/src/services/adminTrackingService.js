import { getSupabaseAdminClient } from "./supabase.js";

export const PROFILE_INPUT_CHECKS = [
  {
    key: "full_name",
    label: "Full Name",
    check: (p) => Boolean(p?.full_name?.trim()),
  },
  {
    key: "department",
    label: "Department",
    check: (p) => Boolean(p?.department?.trim()),
  },
  { key: "year", label: "Year of Study", check: (p) => Boolean(p?.year) },
  {
    key: "avatar_url",
    label: "Profile Photo",
    check: (p) => Boolean(p?.avatar_url?.trim()),
  },
  { key: "bio", label: "Bio", check: (p) => Boolean(p?.bio?.trim()) },
  {
    key: "skills",
    label: "Skills",
    check: (p) => Array.isArray(p?.skills) && p.skills.length > 0,
  },
  {
    key: "github_url",
    label: "GitHub",
    check: (p) => Boolean(p?.github_url?.trim()),
  },
  {
    key: "linkedin_url",
    label: "LinkedIn",
    check: (p) => Boolean(p?.linkedin_url?.trim()),
  },
  {
    key: "twitter_url",
    label: "Twitter / X",
    check: (p) => Boolean(p?.twitter_url?.trim()),
  },
  {
    key: "website_url",
    label: "Portfolio / Website",
    check: (p) => Boolean(p?.website_url?.trim()),
  },
];

export function pendingUploadsCount(notes, papers) {
  return (
    notes.filter((n) => n.status === "pending").length +
    papers.filter((p) => p.status === "pending").length
  );
}

export function computeStudentTracking(
  profile,
  studentRecord,
  userNotes,
  userPapers,
  userActivity = null,
) {
  const fieldBreakdown = PROFILE_INPUT_CHECKS.map((item) => ({
    key: item.key,
    label: item.label,
    completed: profile ? item.check(profile) : false,
  }));
  const completedFieldsCount = fieldBreakdown.filter((f) => f.completed).length;
  const profileCompletion = Math.round(
    (completedFieldsCount / PROFILE_INPUT_CHECKS.length) * 100,
  );

  const approvedNotes = userNotes.filter((n) => n.status === "approved").length;
  const pendingNotes = userNotes.filter((n) => n.status === "pending").length;
  const notesDownloads = userNotes.reduce(
    (sum, n) => sum + (Number(n.downloads) || 0),
    0,
  );

  const approvedPapers = userPapers.filter(
    (p) => p.status === "approved",
  ).length;
  const pendingPapers = userPapers.filter((p) => p.status === "pending").length;
  const papersDownloads = userPapers.reduce(
    (sum, p) => sum + (Number(p.downloads) || 0),
    0,
  );

  const totalUploads = userNotes.length + userPapers.length;
  const approvedUploads = approvedNotes + approvedPapers;
  const totalDownloads = notesDownloads + papersDownloads;

  // Per-user learning activity (courses, study time, note downloads, mock interviews)
  const courseProgress = userActivity?.courseProgress || {};
  const progressEntries = Object.values(courseProgress);
  const enrolledFromActivity = progressEntries.filter(
    (e) => e?.enrolled,
  ).length;
  const completedCoursesCount = progressEntries.filter(
    (e) => e?.completed,
  ).length;
  const totalStudySeconds = progressEntries.reduce(
    (sum, e) => sum + (Number(e?.studySeconds) || 0),
    0,
  );

  const noteDownloadsObj = userActivity?.noteDownloads || {
    totalDownloads: 0,
    noteIds: [],
  };
  const notesDownloadedCount = Number(noteDownloadsObj.totalDownloads) || 0;
  const uniqueNotesDownloadedCount = Array.isArray(noteDownloadsObj.noteIds)
    ? noteDownloadsObj.noteIds.length
    : 0;

  const interviewHistory = Array.isArray(userActivity?.interviewHistory)
    ? userActivity.interviewHistory
    : [];
  const interviewSessionsCount = interviewHistory.length;
  const avgInterviewScore =
    interviewSessionsCount > 0
      ? Math.round(
          interviewHistory.reduce(
            (acc, item) => acc + (Number(item?.overallScore) || 0),
            0,
          ) / interviewSessionsCount,
        )
      : 0;
  const latestReadiness =
    interviewHistory[0]?.readinessLevel || "Ready to start";

  const skillsCount = Array.isArray(profile?.skills)
    ? profile.skills.length
    : 0;
  const socialLinksCount = [
    "github_url",
    "linkedin_url",
    "twitter_url",
    "website_url",
  ].filter((k) => Boolean(profile?.[k]?.trim())).length;
  const enrolledCoursesCount = Math.max(
    enrolledFromActivity,
    Array.isArray(studentRecord?.enrolled_courses)
      ? studentRecord.enrolled_courses.length
      : 0,
  );

  // Weighted performance score (0 - 100)
  const profileScore = (profileCompletion / 100) * 30;
  const learningScore = Math.min(
    30,
    enrolledCoursesCount * 5 +
      completedCoursesCount * 10 +
      Math.min(10, Math.round(totalStudySeconds / 1800) * 2) +
      Math.min(10, interviewSessionsCount * 5) +
      Math.min(5, notesDownloadedCount),
  );
  const contributionScore = Math.min(
    25,
    approvedUploads * 8 +
      pendingUploadsCount(userNotes, userPapers) * 3,
  );
  const readinessScore = Math.min(15, skillsCount * 2 + socialLinksCount * 2);
  const performanceScore = Math.min(
    100,
    Math.round(
      profileScore + learningScore + contributionScore + readinessScore,
    ),
  );

  let performanceTier = "Needs Attention";
  if (performanceScore >= 80) performanceTier = "Excellent";
  else if (performanceScore >= 55) performanceTier = "Good";
  else if (performanceScore >= 30) performanceTier = "Average";

  const recentActivity = [
    ...userNotes.map((n) => ({
      id: n.id,
      type: "Note",
      title: n.title,
      subject: n.subject,
      status: n.status || "approved",
      downloads: Number(n.downloads) || 0,
      created_at: n.created_at,
    })),
    ...userPapers.map((p) => ({
      id: p.id,
      type: "Exam Paper",
      title: p.title,
      subject: p.subject,
      status: p.status || "approved",
      downloads: Number(p.downloads) || 0,
      created_at: p.created_at,
    })),
  ]
    .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
    .slice(0, 8);

  return {
    profileCompletion,
    completedFieldsCount,
    totalFieldsCount: PROFILE_INPUT_CHECKS.length,
    fieldBreakdown,
    notesCount: userNotes.length,
    approvedNotes,
    pendingNotes,
    papersCount: userPapers.length,
    approvedPapers,
    pendingPapers,
    totalUploads,
    approvedUploads,
    totalDownloads,
    skillsCount,
    socialLinksCount,
    enrolledCoursesCount,
    completedCoursesCount,
    totalStudySeconds,
    notesDownloadedCount,
    uniqueNotesDownloadedCount,
    interviewSessionsCount,
    avgInterviewScore,
    latestReadiness,
    performanceScore,
    performanceTier,
    authProvider: profile?.auth_provider || "email",
    lastLoginAt: profile?.last_login_at || null,
    recentActivity,
  };
}

export async function getAuthEmailsByUserId() {
  const adminClient = getSupabaseAdminClient();
  const emailMap = new Map();
  if (!adminClient) return emailMap;

  try {
    let page = 1;
    const perPage = 1000;
    while (true) {
      const { data, error } = await adminClient.auth.admin.listUsers({
        page,
        perPage,
      });
      if (error) break;
      const users = data?.users || [];
      for (const u of users) {
        if (u?.id && u?.email) {
          emailMap.set(u.id, u.email.trim().toLowerCase());
        }
      }
      if (users.length < perPage) break;
      page += 1;
    }
  } catch (err) {
    console.warn("[admin] Failed to list auth user emails:", err.message);
  }
  return emailMap;
}
