import React, { useEffect, useRef, useState, useCallback } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/components/AuthContext";
import { api, getErrorMessage } from "@/lib/api";
import ResumeAnalyzerPanel from "@/components/ResumeAnalyzerPanel";
import { parseResumeFile } from "@/lib/resumeParser";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

const ResumeAnalyzerPage = () => {
  const { user, loading: authLoading } = useAuth();
  const fileInputRef = useRef(null);

  const [isLoadingUsage, setIsLoadingUsage] = useState(true);
  const [usage, setUsage] = useState(null);
  const [isImporting, setIsImporting] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [resume, setResume] = useState(null);
  const [fileName, setFileName] = useState("");
  const [analysis, setAnalysis] = useState(null);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    setIsLoadingUsage(true);

    api.career
      .getResumeAnalyzeUsage()
      .then((res) => {
        if (cancelled) return;
        const data = res?.data || null;
        setUsage(data);
        if (data?.lastAnalysis) {
          setAnalysis(data.lastAnalysis);
          setFileName(data.lastFileName || "");
        }
      })
      .catch(() => {
        // Non-fatal: backend still enforces limit on POST
      })
      .finally(() => {
        if (!cancelled) setIsLoadingUsage(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const runAnalysis = useCallback(async (targetResume, targetFileName = "") => {
    if (!targetResume) return;
    setIsAnalyzing(true);
    setError("");
    try {
      const res = await api.career.analyzeResume(targetResume, targetFileName);
      const result = res?.data || null;
      if (!result) {
        throw new Error("Gemini AI returned an empty analysis result.");
      }
      setAnalysis(result);
      if (res?.usage) {
        setUsage(res.usage);
      }
      toast.success("Resume analyzed successfully!");
    } catch (err) {
      if (err?.data?.usage) {
        setUsage(err.data.usage);
      }
      const message = getErrorMessage(
        err,
        "Failed to analyze resume with Gemini AI."
      );
      setError(message);
      toast.error(message);
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  const limitReached = usage ? usage.remaining <= 0 : false;

  const importAndAnalyzeFile = async (file) => {
    if (!file) return;
    if (limitReached) {
      const resetLabel = usage?.resetsAt
        ? new Date(usage.resetsAt).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })
        : "next week";
      toast.error(
        `Weekly limit reached (${usage?.limit || 1}/week). Next upload available after ${resetLabel}.`
      );
      return;
    }

    setError("");
    setIsImporting(true);
    try {
      const parsedResume = await parseResumeFile(file);
      setResume(parsedResume);
      setFileName(file.name);
      setIsImporting(false);
      await runAnalysis(parsedResume, file.name);
    } catch (err) {
      setIsImporting(false);
      const message = err?.message || "Could not read this resume file.";
      setError(message);
      toast.error(message);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    await importAndAnalyzeFile(file);
  };

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen pb-16">
      <div className="container mx-auto max-w-5xl px-4 py-6 space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-foreground">
            Resume Analyzer
          </h1>
          <p className="text-sm text-muted-foreground">
            Upload your resume once per week to get an instant Gemini AI ATS score, section breakdown, and actionable improvements.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt,.md,.json,application/pdf,application/json,text/plain"
          className="hidden"
          onChange={handleFileChange}
        />

        <ResumeAnalyzerPanel
          fileName={fileName}
          analysis={analysis}
          usage={usage}
          isLoadingUsage={isLoadingUsage}
          isImporting={isImporting}
          isAnalyzing={isAnalyzing}
          error={error}
          canRetry={Boolean(resume) && !limitReached}
          onRetry={() => runAnalysis(resume, fileName)}
          onTriggerUpload={() => fileInputRef.current?.click()}
          onFileDrop={importAndAnalyzeFile}
        />
      </div>
    </div>
  );
};

export default ResumeAnalyzerPage;
