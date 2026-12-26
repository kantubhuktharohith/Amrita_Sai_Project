import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ArrowLeft } from "lucide-react";
import {
  LIBRARY_OVERVIEW_ITEMS,
  COLLEGE_RESOURCES,
} from "@/components/library/libraryData";
import { LibraryResourceDetail } from "@/components/library/LibraryResourceDetail";

export const LibraryPage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview"); // "overview" | "ieee" | "delnet" | "magzter" | "ndl" | "inflibnet" | "nptel"

  return (
    <div
      className={`container mx-auto px-4 ${
        activeTab === "overview"
          ? "max-w-6xl py-8 sm:py-10"
          : "max-w-7xl py-4 space-y-4"
      }`}
    >
      {/* Header Banner */}
      {activeTab === "overview" ? (
        <div className="mb-7">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
            Library
          </h1>
          <div className="mt-1.5 h-1 w-10 rounded-full bg-primary" />
        </div>
      ) : (
        <>
          <div>
            <h1 className="font-display text-2xl font-semibold">Library</h1>
          </div>
          <div>
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 px-3 text-muted-foreground -ml-2"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Library
            </button>
          </div>
        </>
      )}

      {/* TAB: Overview (Horizontal Pastel Tiles) */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {LIBRARY_OVERVIEW_ITEMS.map(
            ({ id, title, desc, href, Illustration, tileClass }) => (
              <button
                key={id}
                type="button"
                onClick={() => (href ? navigate(href) : setActiveTab(id))}
                className={`group flex items-center gap-4 sm:gap-5 rounded-2xl border p-5 sm:p-6 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${tileClass}`}
              >
                <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-card/90 p-2 shadow-xs">
                  <Illustration />
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-foreground leading-snug">
                    {title}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-muted-foreground leading-relaxed">
                    {desc}
                  </p>
                </div>

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white dark:bg-card/90 text-slate-700 dark:text-foreground shadow-xs transition-transform duration-200 group-hover:translate-x-1">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </div>
              </button>
            ),
          )}
        </div>
      )}

      {/* Institutional Digital Resource Details */}
      {COLLEGE_RESOURCES[activeTab] && (
        <LibraryResourceDetail
          resource={COLLEGE_RESOURCES[activeTab]}
          overviewItem={LIBRARY_OVERVIEW_ITEMS.find((i) => i.id === activeTab)}
        />
      )}
    </div>
  );
};

export default LibraryPage;
