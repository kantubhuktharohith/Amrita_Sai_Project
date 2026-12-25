import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, ExternalLink } from "lucide-react";

export const LibraryResourceDetail = ({ resource, overviewItem }) => {
  const Illustration = overviewItem?.Illustration;

  return (
    <div className="max-w-4xl rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        {Illustration && (
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border bg-background p-2 shadow-xs">
            <Illustration />
          </div>
        )}
        <div>
          <h2 className="font-display text-2xl font-semibold text-foreground">
            {resource.title}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{resource.scope}</p>
          {resource.primaryUrl && (
            <a
              href={resource.primaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline break-all"
            >
              <span>{resource.primaryUrl}</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
          )}
        </div>
      </div>

      {Array.isArray(resource.benefits) && resource.benefits.length > 0 && (
        <div className="rounded-2xl border border-border/70 bg-muted/30 p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-foreground mb-3">
            Key Points
          </h3>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3">
            {resource.benefits.map((benefit) => (
              <li
                key={benefit}
                className="flex items-start gap-2.5 text-sm text-muted-foreground leading-relaxed"
              >
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400 mt-0.5"
                  aria-hidden="true"
                />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="rounded-lg border border-amber-200/80 bg-amber-50/80 px-4 py-2.5 text-sm font-medium text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
        For membership, please visit the college library to get ID and password.
      </p>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        {resource.primaryUrl && (
          <a
            href={resource.primaryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
          >
            <span>{resource.primaryLabel}</span>
            <ExternalLink className="h-4 w-4" />
          </a>
        )}
        {resource.secondaryUrl && (
          <a
            href={resource.secondaryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
          >
            <span>{resource.secondaryLabel}</span>
            <ExternalLink className="h-4 w-4" />
          </a>
        )}
        {resource.internalLink && (
          <Link
            to={resource.internalLink}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
          >
            <span>{resource.internalLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </div>
  );
};
