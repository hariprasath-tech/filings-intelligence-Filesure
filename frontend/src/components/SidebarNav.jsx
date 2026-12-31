import { t } from '../i18n';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', short: 'Overview', labelKey: 'nav.overview', shortKey: 'nav.overviewShort' },
  { id: 'problems', label: 'Problems', short: 'Problems', labelKey: 'nav.problems', shortKey: 'nav.problemsShort' },
  { id: 'financials', label: 'Financials', short: 'Money', labelKey: 'nav.financials', shortKey: 'nav.financialsShort' },
  { id: 'timeline', label: 'Timeline', short: 'Timeline', labelKey: 'nav.timeline', shortKey: 'nav.timelineShort' },
  { id: 'directors-loans', label: 'Directors & Loans', short: 'Board', labelKey: 'nav.directorsLoans', shortKey: 'nav.directorsLoansShort' },
  { id: 'upload', label: 'Upload', short: 'Upload', labelKey: 'nav.upload', shortKey: 'nav.uploadShort' },
  { id: 'settings', label: 'Settings', short: 'Settings', labelKey: 'nav.settings', shortKey: 'nav.settingsShort' },
];

export { NAV_ITEMS };

export default function SidebarNav({
  activeSection,
  onSelectSection,
  lang = 'en',
}) {
  return (
    /* Mobile bottom bar (< 768px) */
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
              {t(lang, item.shortKey)}
            </a>
          );
        })}
      </div>
    </nav>
  );
}
