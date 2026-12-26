import { useQuery } from "@tanstack/react-query";
import { CalendarDays, ClipboardList, ExternalLink } from "lucide-react";
import { api } from "@/lib/api";

const MarqueeRow = ({
  label,
  icon: Icon,
  badgeClass,
  dotClass,
  containerClass,
  items,
  emptyText,
  durationSeconds = 36,
}) => {
  // Duplicate items so the marquee loops seamlessly
  const loopItems = items.length > 0 ? [...items, ...items] : [];

  return (
    <div
      className={`flex items-stretch overflow-hidden rounded-lg border bg-white ${containerClass}`}
    >
      {/* Left Label Badge */}
      <div
        className={`flex shrink-0 items-center gap-1.5 px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap ${badgeClass}`}
      >
        <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden="true">
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${dotClass}`}
          />
          <span
            className={`relative inline-flex h-1.5 w-1.5 rounded-full ${dotClass}`}
          />
        </span>
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </div>

      {/* Scrolling Track */}
      <div className="relative flex flex-1 items-center overflow-hidden">
        {items.length === 0 ? (
          <p className="px-3 py-1 text-xs text-muted-foreground truncate">
            {emptyText}
          </p>
        ) : (
          <div
            className="animate-showcase-marquee hover:[animation-play-state:paused] items-center"
            style={{ animationDuration: `${durationSeconds}s` }}
          >
            {loopItems.map((item, idx) => {
              const content = (
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-foreground">
                  {item.display_date && (
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-foreground/80">
                      {item.display_date}
                    </span>
                  )}
                  <span className="font-semibold">{item.title}</span>
                  {item.details && (
                    <span className="text-muted-foreground">
                      — {item.details}
                    </span>
                  )}
                  {item.link_url && (
                    <ExternalLink
                      className="h-3 w-3 text-primary shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </span>
              );

              return (
                <div
                  key={`${item.id}-${idx}`}
                  className="inline-flex items-center px-4 py-1"
                >
                  {item.link_url ? (
                    <a
                      href={item.link_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-primary transition-colors"
                    >
                      {content}
                    </a>
                  ) : (
                    content
                  )}
                  <span
                    className="ml-6 text-border select-none"
                    aria-hidden="true"
                  >
                    •
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

const LiveUpdatesTicker = () => {
  const { data: updates = [] } = useQuery({
    queryKey: ["campus-updates-public"],
    queryFn: async () => {
      const res = await api.campusUpdates.list();
      return res?.data || [];
    },
    staleTime: 60 * 1000,
    refetchInterval: 2 * 60 * 1000,
  });

  const examSchedules = updates.filter(
    (item) => item.category === "exam_schedule" && item.is_active !== false
  );
  const upcomingEvents = updates.filter(
    (item) => item.category === "upcoming_event" && item.is_active !== false
  );

  return (
    <section
      aria-label="Live campus updates"
      className="rounded-xl border border-border/70 bg-white p-2 shadow-xs space-y-1.5"
    >
      <MarqueeRow
        label="Exam Schedules"
        icon={ClipboardList}
        badgeClass="bg-amber-500 text-white"
        dotClass="bg-white"
        containerClass="border-amber-200/80"
        items={examSchedules}
        emptyText="No exam schedule updates posted yet."
        durationSeconds={38}
      />

      <MarqueeRow
        label="Upcoming Events"
        icon={CalendarDays}
        badgeClass="bg-primary text-primary-foreground"
        dotClass="bg-white"
        containerClass="border-primary/25"
        items={upcomingEvents}
        emptyText="No upcoming events posted yet."
        durationSeconds={42}
      />
    </section>
  );
};

export default LiveUpdatesTicker;
