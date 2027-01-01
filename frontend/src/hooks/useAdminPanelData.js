import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, getGenericErrorMessage } from "@/lib/api";
import { fetchTrackedStudents } from "@/lib/adminQueries";
import {
  fetchNotesWithProfiles,
  fetchExamPapersWithProfiles,
} from "@/lib/noteQueries";
import { coursesStore } from "@/lib/coursesStore";
import { roadmapsStore } from "@/lib/roadmapsStore";
import { studentPerksStore } from "@/lib/studentPerksStore";

const DEFAULT_AI_SETTINGS = {
  globalAiEnabled: true,
  yearAiEnabled: { 1: true, 2: true, 3: true, 4: true },
};

const normalizeYearAiEnabled = (yearAi = {}) => ({
  1: yearAi[1] ?? yearAi["1"] ?? true,
  2: yearAi[2] ?? yearAi["2"] ?? true,
  3: yearAi[3] ?? yearAi["3"] ?? true,
  4: yearAi[4] ?? yearAi["4"] ?? true,
});

export function useAdminPanelData(isAuthenticated) {
  const queryClient = useQueryClient();
  const [togglingYearAi, setTogglingYearAi] = useState(null);

  const [collegeBooksList, setCollegeBooksList] = useState([]);
  const [collegeBooksTotal, setCollegeBooksTotal] = useState(0);
  const [coursesList, setCoursesList] = useState(() =>
    coursesStore.getCourses(),
  );
  const [roadmapsList, setRoadmapsList] = useState(() =>
    roadmapsStore.getRoadmaps(),
  );
  const [perksList, setPerksList] = useState(() =>
    studentPerksStore.getStudentPerks(),
  );

  useEffect(() => {
    if (!isAuthenticated) return;

    coursesStore.fetchCourses().then(setCoursesList);
    roadmapsStore.fetchRoadmaps().then(setRoadmapsList);
    studentPerksStore.fetchStudentPerks().then(setPerksList);
    api.library
      .getCollegeBooks({ limit: 100 })
      .then((res) => {
        if (res?.success) {
          setCollegeBooksList(res.data || []);
          setCollegeBooksTotal(res.total ?? (res.data?.length || 0));
        }
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const { data: allNotes = [], isLoading: notesLoading } = useQuery({
    queryKey: ["admin-all-notes"],
    queryFn: () => fetchNotesWithProfiles(),
    enabled: isAuthenticated,
  });

  const { data: allPapers = [], isLoading: papersLoading } = useQuery({
    queryKey: ["admin-all-papers"],
    queryFn: () => fetchExamPapersWithProfiles(),
    enabled: isAuthenticated,
  });

  const { data: questionBanksList = [], isLoading: questionBanksLoading } =
    useQuery({
      queryKey: ["question-banks"],
      queryFn: async () => {
        const res = await api.questionBanks.list();
        return res?.data || [];
      },
      enabled: isAuthenticated,
    });

  const { data: visualRepresentList = [] } = useQuery({
    queryKey: ["visual-represent-items"],
    queryFn: async () => {
      const res = await api.visualRepresent.list();
      return res?.data || [];
    },
    enabled: isAuthenticated,
  });

  const { data: vivaBankData } = useQuery({
    queryKey: ["viva-questions-bank"],
    queryFn: async () => {
      const res = await api.viva.list();
      return {
        items: res?.data || [],
        maxCapacity: res?.maxCapacity || 100,
        sessionSize: res?.sessionSize || 5,
      };
    },
    enabled: isAuthenticated,
  });

  const { data: trackedStudents = [], isLoading: studentsLoading } = useQuery({
    queryKey: ["admin-student-tracking"],
    queryFn: fetchTrackedStudents,
    enabled: isAuthenticated,
  });

  const { data: aiSettingsData } = useQuery({
    queryKey: ["admin-ai-settings"],
    queryFn: async () => {
      const res = await api.admin.getAiSettings();
      return res?.data || DEFAULT_AI_SETTINGS;
    },
    enabled: isAuthenticated,
  });

  const globalAiEnabled = aiSettingsData?.globalAiEnabled !== false;
  const yearAiEnabled = normalizeYearAiEnabled(aiSettingsData?.yearAiEnabled);

  const handleToggleYearAi = async (year) => {
    const nextValue = !(yearAiEnabled[year] !== false);
    setTogglingYearAi(year);
    try {
      const res = await api.admin.updateAiSettings({ year, enabled: nextValue });
      queryClient.setQueryData(["admin-ai-settings"], (old) => ({
        globalAiEnabled:
          res?.data?.globalAiEnabled ?? old?.globalAiEnabled ?? globalAiEnabled,
        yearAiEnabled:
          res?.data?.yearAiEnabled || { ...yearAiEnabled, [year]: nextValue },
      }));
      toast.success(
        res?.message ||
          `AI features turned ${nextValue ? "ON" : "OFF"} for Year ${year} students.`,
      );
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setTogglingYearAi(null);
    }
  };

  return {
    allNotes,
    notesLoading,
    examPapersList: allPapers,
    papersLoading,
    questionBanksList,
    questionBanksLoading,
    coursesList,
    setCoursesList,
    roadmapsList,
    setRoadmapsList,
    collegeBooksList,
    setCollegeBooksList,
    collegeBooksTotal,
    setCollegeBooksTotal,
    perksList,
    setPerksList,
    visualRepresentList,
    vivaQuestionsList: vivaBankData?.items || [],
    vivaMaxCapacity: vivaBankData?.maxCapacity || 100,
    vivaSessionSize: vivaBankData?.sessionSize || 5,
    trackedStudents,
    studentsLoading,
    globalAiEnabled,
    yearAiEnabled,
    togglingYearAi,
    handleToggleYearAi,
  };
}
