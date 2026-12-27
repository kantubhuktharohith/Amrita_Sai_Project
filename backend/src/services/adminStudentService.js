import {
  supabase,
  getSupabaseClient,
  getSupabaseAdminClient,
  createEphemeralSupabaseClient,
} from "./supabase.js";

export function normalizeStudentRow(rawRow) {
  const normalized = {};
  for (const [rawKey, value] of Object.entries(rawRow)) {
    const key = String(rawKey)
      .trim()
      .toLowerCase()
      .replace(/[\s_-]+/g, " ");
    if (
      key === "roll number" ||
      key === "roll no" ||
      key === "rollno" ||
      key === "reg no" ||
      key === "registration number" ||
      key === "htno" ||
      key === "hall ticket"
    ) {
      normalized.roll_number = value;
    } else if (
      key === "full name" ||
      key === "name" ||
      key === "student name"
    ) {
      normalized.full_name = value;
    } else if (
      key === "email" ||
      key === "email address" ||
      key === "email id" ||
      key === "e mail" ||
      key === "mail" ||
      key === "student email" ||
      key === "student email id" ||
      key === "student id" ||
      key === "user id" ||
      key === "id"
    ) {
      normalized.email = value;
    } else if (
      key === "password" ||
      key === "pass" ||
      key === "passcode"
    ) {
      normalized.password = value;
    } else if (
      key === "phone number" ||
      key === "phone" ||
      key === "mobile" ||
      key === "mobile number" ||
      key === "contact"
    ) {
      normalized.phone_number = value;
    } else if (key === "department" || key === "dept" || key === "branch") {
      normalized.department = value;
    } else if (
      key === "year" ||
      key === "study year" ||
      key === "academic year"
    ) {
      normalized.year = value;
    } else if (
      key === "enrolled courses" ||
      key === "courses" ||
      key === "subjects"
    ) {
      normalized.enrolled_courses = value;
    }
  }
  return normalized;
}

export async function findAuthUserByEmail(adminClient, email) {
  const target = email.trim().toLowerCase();

  // 1. O(1) indexed lookup via profiles table first
  try {
    const { data: profile } = await adminClient
      .from("profiles")
      .select("user_id")
      .ilike("email", target)
      .limit(1)
      .maybeSingle();

    if (profile?.user_id) {
      const { data: userRes, error: userErr } = await adminClient.auth.admin.getUserById(
        profile.user_id,
      );
      if (!userErr && userRes?.user) {
        return userRes.user;
      }
    }
  } catch {
    // Fallback to paginated Auth scan below
  }

  // 2. Fallback: paginated Auth Admin API scan
  let page = 1;
  const perPage = 1000;

  while (true) {
    const { data, error } = await adminClient.auth.admin.listUsers({
      page,
      perPage,
    });
    if (error) throw error;
    const users = data?.users || [];
    const match = users.find(
      (u) => (u.email || "").trim().toLowerCase() === target,
    );
    if (match) return match;
    if (users.length < perPage) return null;
    page += 1;
  }
}

export async function createOrUpdateStudentAccount({
  email,
  password,
  fullName,
  department,
  year,
  authHeader,
}) {
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanFullName = fullName?.trim() || cleanEmail.split("@")[0];
  const cleanDept = department?.trim() || null;
  const cleanYear = year ? Number(year) : null;
  const userMetadata = {
    full_name: cleanFullName,
    department: cleanDept || "",
    year: cleanYear ? String(cleanYear) : "",
  };

  const adminClient = getSupabaseAdminClient();
  let user = null;
  let session = null;
  let requiresEmailConfirmation = false;
  let updatedExisting = false;

  if (adminClient) {
    const { data, error } = await adminClient.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      user_metadata: userMetadata,
    });

    if (error) {
      const isAlreadyRegistered =
        error.code === "email_exists" ||
        /already\s*(been\s*)?registered|already\s*exists/i.test(
          error.message || "",
        );

      if (!isAlreadyRegistered) {
        throw new Error(error.message);
      }

      const existingUser = await findAuthUserByEmail(adminClient, cleanEmail);
      if (!existingUser) {
        throw new Error(error.message);
      }

      const { data: updatedData, error: updateError } =
        await adminClient.auth.admin.updateUserById(existingUser.id, {
          password,
          email_confirm: true,
          user_metadata: userMetadata,
        });

      if (updateError) {
        throw new Error(updateError.message);
      }

      user = updatedData.user;
      updatedExisting = true;
    } else {
      user = data.user;
    }
  } else {
    const ephemeralClient = createEphemeralSupabaseClient();
    const { data, error } = await ephemeralClient.auth.signUp({
      email: cleanEmail,
      password,
      options: { data: userMetadata },
    });
    if (error) {
      throw new Error(error.message);
    }
    if (
      !data.user ||
      (Array.isArray(data.user.identities) &&
        data.user.identities.length === 0)
    ) {
      throw new Error(
        "An account with this email already exists in Supabase Auth.",
      );
    }
    user = data.user;
    session = data.session;
    requiresEmailConfirmation = !session;
  }

  if (!user?.id) {
    throw new Error("Supabase did not return a created user.");
  }

  const profileClient = adminClient
    ? adminClient
    : session?.access_token
      ? getSupabaseClient(session.access_token)
      : authHeader
        ? getSupabaseClient(authHeader)
        : supabase;

  const baseProfilePayload = {
    user_id: user.id,
    full_name: cleanFullName,
    department: cleanDept,
    year: cleanYear,
    updated_at: new Date().toISOString(),
  };

  let { error: profileError } = await profileClient.from("profiles").upsert(
    { ...baseProfilePayload, email: cleanEmail },
    { onConflict: "user_id" },
  );

  if (
    profileError &&
    /profiles\.email|column .*email.* does not exist/i.test(
      profileError.message || "",
    )
  ) {
    ({ error: profileError } = await profileClient.from("profiles").upsert(
      baseProfilePayload,
      { onConflict: "user_id" },
    ));
  }

  if (profileError) {
    throw new Error(
      `User created in Auth, but failed to save profile in Supabase: ${profileError.message}`,
    );
  }

  return {
    user: {
      id: user.id,
      email: user.email,
      user_metadata: user.user_metadata,
    },
    requiresEmailConfirmation,
    updatedExisting,
  };
}
