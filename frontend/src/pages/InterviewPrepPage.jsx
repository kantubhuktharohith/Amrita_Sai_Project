import React from "react";
import { BranchInterviewPrepView } from "@/components/InterviewPrepComponents";

const InterviewPrepPage = () => {
  return (
    <div className="min-h-screen pb-16">
      <div className="container mt-8 max-w-7xl mx-auto px-4 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h1 className="font-display text-2xl md:text-3xl font-extrabold text-foreground mt-1">
            Interview Preparation Hub
          </h1>
        </div>

        <BranchInterviewPrepView />
      </div>
    </div>
  );
};

export default InterviewPrepPage;
