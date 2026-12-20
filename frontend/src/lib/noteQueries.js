import { api } from "@/lib/api";

export async function fetchNotesWithProfiles(filters, options = {}) {
  const params = {
    userId: filters?.userId,
    status: filters?.status,
    orderBy: filters?.orderBy,
    limit: filters?.limit,
  };
  const res = await api.notes.list(params, options);
  return res.data || [];
}

export async function fetchNoteById(id, options = {}) {
  const res = await api.notes.get(id, options);
  return res.data || null;
}

export async function fetchExamPapersWithProfiles(filters, options = {}) {
  const params = {
    userId: filters?.userId,
    status: filters?.status,
    orderBy: filters?.orderBy,
    limit: filters?.limit,
  };
  const res = await api.examPapers.list(params, options);
  return res.data || [];
}

export async function fetchExamPaperById(id, options = {}) {
  const res = await api.examPapers.get(id, options);
  return res.data || null;
}
