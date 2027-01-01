export function AdminStatsCards({ cards, activeTab, onSelectTab }) {
  return (
    <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {cards.map(({ key, label, count, icon: Icon, iconClassName = "" }) => (
        <button
          key={key}
          type="button"
          onClick={() => onSelectTab(key)}
          className={`rounded-lg border bg-card p-4 text-left transition-colors hover:border-primary/50 ${
            activeTab === key ? "border-primary ring-1 ring-primary/30" : ""
          }`}
        >
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Icon className={`h-4 w-4 ${iconClassName}`} /> {label}
          </div>
          <p className="mt-1 text-2xl font-bold">{count}</p>
        </button>
      ))}
    </div>
  );
}
