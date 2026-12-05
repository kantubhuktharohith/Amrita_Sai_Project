import { api } from "@/lib/api";

export async function fetchNotesWithProfiles(filters) {
  const params = {
    userId: filters?.userId,
    status: filters?.status,
    orderBy: filters?.orderBy,
    limit: filters?.limit,
  };
  const res = await api.notes.list(params);
  return res.data || [];
}

export async function fetchNoteById(id) {
  const res = await api.notes.get(id);
  return res.data || null;
}

export async function fetchExamPapersWithProfiles(filters) {
  const params = {
    userId: filters?.userId,
    status: filters?.status,
    orderBy: filters?.orderBy,
    limit: filters?.limit,
  };
  const res = await api.examPapers.list(params);
  return res.data || [];
}

export async function fetchExamPaperById(id) {
  const res = await api.examPapers.get(id);
  return res.data || null;
}
