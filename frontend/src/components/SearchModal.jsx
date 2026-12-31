import { useEffect, useMemo, useRef, useState } from 'react';
import { t } from '../i18n';

export default function SearchModal({ open, onClose, years = [], issues = [], lang = 'en' }) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  const items = useMemo(() => {
    const list = [];
    for (const y of Array.isArray(years) ? years : []) {
      const fy = y.financialYear || String(y.year);
      list.push({
        type: 'Year',
        title: `${fy}${y.unreliable ? ' (Unreliable)' : ''}`,
        subtitle:
          y.revenue === null
            ? 'No accounts filed'
            : `Revenue: ${y.revenue} ${y.unit || 'lakhs'}`,
        href: `#year-${y.year}`,
        searchText: `${fy} ${y.year} ${y.source?.label || ''} ${(y.events || []).join(' ')}`.toLowerCase(),
      });
      for (const ev of Array.isArray(y.events) ? y.events : []) {
        list.push({
          type: 'Event',
          title: `${fy} · ${ev}`,
          subtitle: 'Timeline event',
          href: `#year-${y.year}`,
          searchText: `${fy} ${ev}`.toLowerCase(),
        });
      }
    }

    for (const iss of Array.isArray(issues) ? issues : []) {
      const fy =
        iss.year !== null && iss.year !== undefined
          ? `${iss.year}-${String(iss.year + 1).slice(-2)}`
          : 'All years';
      list.push({
        type: 'Problem',
        title: `${fy} · ${iss.title}`,
        subtitle: iss.detail || '',
        href: iss.year !== null && iss.year !== undefined ? `#year-${iss.year}` : '#problems',
        searchText: `${fy} ${iss.title} ${iss.detail} ${iss.handling}`.toLowerCase(),
      });
    }
    return list;
  }, [years, issues]);

  const trimmed = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!trimmed) return items.slice(0, 8);
    return items.filter((item) => item.searchText.includes(trimmed)).slice(0, 12);
  }, [items, trimmed]);

  useEffect(() => {
    setActiveIndex(0);
  }, [trimmed]);

  if (!open) return null;

  const navigateTo = (href) => {
    onClose?.();
    const id = href.replace(/^#/, '');
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose?.();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length === 0 ? 0 : (prev + 1) % results.length
      );
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length === 0 ? 0 : (prev - 1 + results.length) % results.length
      );
      return;
    }
    if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      navigateTo(results[activeIndex].href);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search filings, years, and problems"
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 p-4 pt-16 print:hidden"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
          <label htmlFor="ctrlk-search-input" className="sr-only">
            Search years, events, and problems
          </label>
          <input
            ref={inputRef}
            id="ctrlk-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(lang, 'search.placeholder')}
            className="min-h-[44px] flex-1 bg-transparent text-sm text-[#1B2838] placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-md border border-slate-200 px-3 text-xs font-semibold text-[#1B2838] hover:bg-slate-50"
          >
            Esc
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {results.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-[#1B2838]/75">
              {t(lang, 'search.noResults', { query })}
            </p>
          ) : (
            <ul role="listbox" className="space-y-1">
              {results.map((item, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <li key={`${item.type}-${idx}-${item.title.slice(0, 20)}`}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => navigateTo(item.href)}
                      className={`flex min-h-[44px] w-full flex-col items-start rounded-lg px-3 py-2 text-left text-sm ${
                        isSelected
                          ? 'bg-[#5B2A66] text-white'
                          : 'text-[#1B2838] hover:bg-slate-50'
                      }`}
                    >
                      <span className="text-[10px] font-semibold uppercase tracking-wider opacity-75">
                        {item.type}
                      </span>
                      <span className="font-medium">{item.title}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
