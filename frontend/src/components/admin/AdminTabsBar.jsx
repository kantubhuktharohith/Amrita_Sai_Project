export function AdminTabsBar({ tabs, activeTab, onSelectTab }) {
  return (
    <div
      role="tablist"
      className="inline-flex items-center rounded-md bg-muted p-1 text-muted-foreground mb-6 flex-wrap h-auto min-h-10 gap-1 justify-start"
    >
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={activeTab === tab.value}
          onClick={() => onSelectTab(tab.value)}
          className={`inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            activeTab === tab.value
              ? "bg-background text-foreground shadow-sm"
              : "hover:text-foreground"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
