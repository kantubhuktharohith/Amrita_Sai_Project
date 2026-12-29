import { getSupabaseAdminClient, getSupabaseClient, supabase } from "../supabase.js";
import { memoryStore, saveLocalStore } from "./storeCore.js";

export async function getStudentsFromDB() {
  try {
    const client = getSupabaseAdminClient() || supabase;
    const { data, error } = await client
      .from("profiles")
      .select("id, user_id, email, full_name, department, year");

    if (!error && Array.isArray(data)) {
      return data
        .filter((row) => row.email)
        .map((row) => ({
          id: row.email,
          email_id: row.email,
          email: row.email,
          full_name: row.full_name || row.email.split("@")[0] || "Student",
          department: row.department || "",
          year: row.year || null,
        }));
    }
  } catch {
    // Supabase unavailable - fallback to local store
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

export async function isStudentAllowedToLogin(email, accessToken = null) {
  const cleanEmail = String(email || "")
    .trim()
    .toLowerCase();
  if (!cleanEmail) return false;

  try {
    const client =
      getSupabaseAdminClient() ||
      (accessToken ? getSupabaseClient(accessToken) : supabase);
    const { data: profileData, error: profileError } = await client
      .from("profiles")
      .select("id")
      .ilike("email", cleanEmail)
      .maybeSingle();

    if (!profileError) {
      return Boolean(profileData);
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

  memoryStore.students = [...toInsert, ...(memoryStore.students || [])];
  saveLocalStore(memoryStore);

  return {
    imported: toInsert,
    importedCount: toInsert.length,
    skippedCount: skippedReasons.length,
    skippedReasons,
  };
}
