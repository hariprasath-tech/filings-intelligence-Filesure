const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', short: 'Overview' },
  { id: 'problems', label: 'Problems', short: 'Problems' },
  { id: 'financials', label: 'Financials', short: 'Money' },
  { id: 'timeline', label: 'Timeline', short: 'Timeline' },
  { id: 'directors-loans', label: 'Directors & Loans', short: 'Board' },
  { id: 'upload', label: 'Upload', short: 'Upload' },
  { id: 'settings', label: 'Settings', short: 'Settings' },
];

export { NAV_ITEMS };

export default function SidebarNav({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
}) {
  return (
    <>
      {/* Desktop / tablet left sidebar */}
      <aside
        aria-label="Primary sections"
        className={`hidden shrink-0 border-r border-slate-200 bg-white md:flex md:flex-col print:hidden ${
          collapsed ? 'w-20' : 'w-60'
        }`}
      >
        <div className="sticky top-0 flex h-screen flex-col justify-between p-4">
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-4">
              <a
                href="/"
                className="inline-flex min-h-[44px] items-center"
                aria-label="FileSure home"
              >
                <img
                  src="/logo.png"
                  alt="Filesure"
                  className={collapsed ? 'h-5 w-auto object-contain' : 'h-6 w-auto object-contain'}
                />
              </a>

              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-expanded={!collapsed}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-slate-200 text-xs font-semibold text-[#1B2838] hover:bg-slate-50"
              >
                {collapsed ? '»' : '«'}
              </button>
            </div>

            <nav aria-label="Dashboard sections" className="mt-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={() => onSelectSection?.(item.id)}
                    aria-current={isActive ? 'location' : undefined}
                    title={item.label}
                    className={`flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium ${
                      isActive
                        ? 'bg-[#5B2A66] font-semibold text-white'
                        : 'text-[#1B2838] hover:bg-[#5B2A66]/8'
                    }`}
                  >
                    <span className={collapsed ? 'sr-only' : 'truncate'}>
                      {item.label}
                    </span>
                    {collapsed && (
                      <span aria-hidden="true" className="mx-auto text-xs font-bold">
                        {item.short.slice(0, 2)}
                      </span>
                    )}
                  </a>
                );
              })}
            </nav>
          </div>

          {!collapsed && (
            <p className="border-t border-slate-200 pt-3 text-xs text-[#1B2838]/65">
              FileSure · Public filings view
            </p>
          )}
        </div>
      </aside>

      {/* Mobile bottom bar (< 768px) */}
      <nav
        aria-label="Mobile sections"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white md:hidden print:hidden"
      >
        <div className="flex items-center gap-1 overflow-x-auto px-2 py-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => onSelectSection?.(item.id)}
                aria-current={isActive ? 'location' : undefined}
                className={`inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-md px-3 text-xs font-semibold ${
                  isActive
                    ? 'bg-[#5B2A66] text-white'
                    : 'text-[#1B2838] hover:bg-slate-100'
                }`}
              >
                {item.short}
              </a>
            );
          })}
        </div>
      </nav>
    </>
  );
}
