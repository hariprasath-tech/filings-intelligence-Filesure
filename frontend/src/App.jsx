import { useCallback, useEffect, useRef, useState } from 'react';
import { analyzeFile, getStory } from './api/client';

function RevealSection({ id, className = '', children }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    if (typeof window.IntersectionObserver !== 'function') return true;
    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return true;
    }
    return false;
  });

  useEffect(() => {
    if (visible) return undefined;
    const el = ref.current;
    if (!el || typeof window.IntersectionObserver !== 'function') {
      setVisible(true);
      return undefined;
    }

    const fallbackTimer = setTimeout(() => setVisible(true), 600);
    const observer = new window.IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(el);

    return () => {
      clearTimeout(fallbackTimer);
      observer.disconnect();
    };
  }, [visible]);

  return (
    <div
      ref={ref}
      id={id}
      className={`reveal-section ${visible ? 'is-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}
import AskChat from './components/AskChat';
import CompareYears from './components/CompareYears';
import FinancialChart from './components/FinancialChart';
import IssueList from './components/IssueList';
import OverviewCards from './components/OverviewCards';
import RawVsStory from './components/RawVsStory';
import SearchModal from './components/SearchModal';
import SidebarNav, { NAV_ITEMS } from './components/SidebarNav';
import StateMessage from './components/StateMessage';
import Timeline from './components/Timeline';
import UploadBox from './components/UploadBox';

export default function App() {
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isCustomStory, setIsCustomStory] = useState(false);
  const [uploadedPayload, setUploadedPayload] = useState(null);
  const [activeSection, setActiveSection] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [shareNote, setShareNote] = useState('');

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setToolsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleCopyShareLink = useCallback(async () => {
    if (isCustomStory) {
      setShareNote(
        'Share link is for the sample company only — uploaded filings stay on your device.'
      );
      return;
    }

    const url =
      typeof window !== 'undefined' ? `${window.location.origin}/` : '/';
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
      setShareNote('Copied sample company link.');
    } catch {
      setShareNote(`Share URL: ${url}`);
    }
  }, [isCustomStory]);

  const loadStory = useCallback(async () => {
    setLoading(true);
    setError('');
    setUploadError('');
    try {
      const data = await getStory();
      setStory(data);
      setIsCustomStory(false);
      setUploadedPayload(null);
    } catch (err) {
      setError(err?.message || 'Unable to load the company story.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStory();
  }, [loadStory]);

  useEffect(() => {
    if (loading || !story || typeof window === 'undefined' || !window.IntersectionObserver) {
      return undefined;
    }

    const observer = new window.IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible?.target?.id) {
          setActiveSection(visible.target.id);
        }
      },
      { rootMargin: '-20% 0px -65% 0px', threshold: 0 }
    );

    for (const item of NAV_ITEMS) {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [loading, story]);

  const handleAnalyze = useCallback(async (json) => {
    setAnalyzing(true);
    setUploadError('');
    try {
      const analyzed = await analyzeFile(json);
      setStory(analyzed);
      setIsCustomStory(true);
      setUploadedPayload(json);
      return true;
    } catch (err) {
      setUploadError(
        err?.message || 'Could not analyze the uploaded JSON. Please check its format.'
      );
      return false;
    } finally {
      setAnalyzing(false);
    }
  }, []);

  const isStoryEmpty =
    !loading &&
    !error &&
    (!story ||
      (story.years?.length === 0 &&
        story.issues?.length === 0 &&
        !story.summary));

  const boardAndLoanItems = (story?.years || [])
    .slice()
    .sort((a, b) => Number(b.year) - Number(a.year))
    .flatMap((y) =>
      (y.events || [])
        .filter((ev) => /director|board|loan|share|started/i.test(ev))
        .map((ev) => ({
          fy: y.financialYear || String(y.year),
          text: ev,
        }))
    );

  return (
    <div className="min-h-screen bg-white text-[#1B2838] antialiased md:flex">
      <SidebarNav
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
      />

      <div className="min-w-0 flex-1 pb-20 md:pb-10">
        {/* Slim top bar: logo, search, Tools menu */}
        <header className="border-b border-slate-200 bg-white px-4 py-3 sm:px-8 print:hidden">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <a
                href="/"
                className="inline-flex min-h-[44px] items-center"
                aria-label="FileSure home"
              >
                <img
                  src="/logo.png"
                  alt="Filesure"
                  className="h-6 w-auto object-contain"
                />
              </a>
              {story?.isSnapshot && !isCustomStory && (
                <span className="rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium text-[#1B2838]/80">
                  Saved copy
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-medium text-[#1B2838]/80 hover:border-[#5B2A66]"
              >
                <span>Search filings...</span>
                <kbd className="hidden rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#1B2838]/70 sm:inline">
                  Ctrl+K
                </kbd>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setToolsOpen((prev) => !prev)}
                  aria-expanded={toolsOpen}
                  aria-haspopup="menu"
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-[#5B2A66] bg-white px-3.5 text-xs font-semibold text-[#5B2A66] hover:bg-[#5B2A66]/5"
                >
                  Tools ▾
                </button>

                {toolsOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 z-40 mt-1.5 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
                  >
                    <a
                      role="menuitem"
                      href="#compare-years"
                      onClick={() => setToolsOpen(false)}
                      className="flex min-h-[44px] items-center rounded-lg px-3 text-sm text-[#1B2838] hover:bg-slate-50"
                    >
                      Compare years
                    </a>
                    <a
                      role="menuitem"
                      href="#upload"
                      onClick={() => setToolsOpen(false)}
                      className="flex min-h-[44px] items-center rounded-lg px-3 text-sm text-[#1B2838] hover:bg-slate-50"
                    >
                      Upload JSON
                    </a>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setToolsOpen(false);
                        window.print();
                      }}
                      className="flex min-h-[44px] w-full items-center rounded-lg px-3 text-left text-sm text-[#1B2838] hover:bg-slate-50"
                    >
                      Print / Save PDF
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setToolsOpen(false);
                        handleCopyShareLink();
                      }}
                      className="flex min-h-[44px] w-full items-center rounded-lg px-3 text-left text-sm text-[#1B2838] hover:bg-slate-50"
                    >
                      Copy share link
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-8 sm:py-10">

          {loading && (
            <StateMessage
              type="loading"
              title="Loading company story"
              message="Reading MCA filings and checking figures..."
            />
          )}

          {!loading && error && (
            <StateMessage
              type="error"
              title="Could not load company story"
              message={error}
              actionLabel="Retry"
              onAction={loadStory}
            />
          )}

          {isStoryEmpty && (
            <StateMessage
              type="empty"
              title="No filings found"
              message="This filing has no yearly figures or events to display."
              actionLabel="Retry"
              onAction={loadStory}
            />
          )}

          {!loading && !error && !isStoryEmpty && story && (
            <main className="space-y-12 pt-8">
              <section id="overview" className="scroll-mt-6 max-w-[70ch]">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5B2A66]">
                  A company&apos;s story
                </p>

                <h1 className="mt-2 break-words text-2xl font-bold tracking-tight text-[#1B2838] sm:text-4xl">
                  {story.company?.name || 'Unnamed Company'}
                </h1>

                <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm text-[#1B2838]/85 tabular-nums">
                  <div>
                    <dt className="inline font-semibold text-[#1B2838]">CIN: </dt>
                    <dd className="inline">{story.company?.cin || 'Not available'}</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold text-[#1B2838]">Status: </dt>
                    <dd className="inline">{story.company?.status || 'Not available'}</dd>
                  </div>
                </dl>

                {story.summary && (
                  <p className="mt-4 max-w-[70ch] text-base leading-relaxed text-[#1B2838]/90">
                    {story.summary.split('. ')[0]}.
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-3 print:hidden">
                  <a
                    href="#problems"
                    className="inline-flex min-h-[44px] items-center rounded-lg bg-[#5B2A66] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#492152]"
                  >
                    See the problems ({story.issues?.length || 0})
                  </a>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#1B2838] hover:bg-slate-50"
                  >
                    Print / Save PDF
                  </button>
                </div>

                {shareNote && (
                  <p
                    role="status"
                    className="mt-2.5 text-xs font-medium text-[#5B2A66] print:hidden"
                  >
                    {shareNote}
                  </p>
                )}

                <OverviewCards years={story.years} issues={story.issues} />
              </section>

              <RevealSection id="problems" className="scroll-mt-6">
                <IssueList issues={story.issues} />
                <div className="mt-10">
                  <RawVsStory
                    rawFilings={story.rawFilings}
                    years={story.years}
                    issues={story.issues}
                  />
                </div>
              </RevealSection>

              <RevealSection id="financials" className="scroll-mt-6">
                <FinancialChart years={story.years} />
                <div id="compare-years" className="scroll-mt-6">
                  <CompareYears years={story.years} />
                </div>
              </RevealSection>

              <RevealSection id="timeline" className="scroll-mt-6">
                <Timeline years={story.years} />
              </RevealSection>

              <section
                id="directors-loans"
                aria-labelledby="directors-loans-heading"
                className="scroll-mt-6 border-t border-slate-200 pt-10"
              >
                <div className="max-w-[70ch]">
                  <h2
                    id="directors-loans-heading"
                    className="text-xl font-bold tracking-tight text-[#1B2838] sm:text-2xl"
                  >
                    Directors &amp; Loans
                  </h2>
                  <p className="mt-1 text-sm text-[#1B2838]/75">
                    Board changes, share allotments, and loan filings recorded in
                    the dataset.
                  </p>
                  {boardAndLoanItems.length === 0 ? (
                    <p className="mt-4 text-sm text-[#1B2838]/75">
                      No director or loan filings recorded.
                    </p>
                  ) : (
                    <ul className="mt-5 divide-y divide-slate-200 border-y border-slate-200">
                      {boardAndLoanItems.map((item, idx) => (
                        <li key={idx} className="py-3.5 text-sm text-[#1B2838]/90">
                          <span className="mr-2 font-semibold text-[#5B2A66] tabular-nums">
                            {item.fy}:
                          </span>
                          <span>{item.text}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>

              <div id="upload" className="scroll-mt-6">
                <UploadBox
                  onAnalyze={handleAnalyze}
                  onResetToSample={loadStory}
                  isAnalyzing={analyzing}
                  isCustomStory={isCustomStory}
                  error={uploadError}
                />
              </div>

              <section
                id="settings"
                aria-labelledby="settings-heading"
                className="scroll-mt-6 border-t border-slate-200 pt-10 print:hidden"
              >
                <div className="max-w-[70ch]">
                  <h2
                    id="settings-heading"
                    className="text-xl font-bold tracking-tight text-[#1B2838] sm:text-2xl"
                  >
                    Settings
                  </h2>
                  <p className="mt-1 text-sm text-[#1B2838]/75">
                    Display preferences (theme, units, text size, reduced motion)
                    will be configured here.
                  </p>
                </div>
              </section>
            </main>
          )}

        </div>

        <footer className="mt-12 bg-[#1B2838] px-4 py-8 text-xs text-slate-200 sm:px-8">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2">
            <p className="font-medium text-white">
              Take-home demo. The company is made up.
            </p>
            <p className="text-slate-300">
              FileSure · Figures are shown as reported in the underlying filings.
            </p>
          </div>
        </footer>
      </div>

      {!loading && !error && !isStoryEmpty && story && (
        <>
          <SearchModal
            open={searchOpen}
            onClose={() => setSearchOpen(false)}
            years={story.years}
            issues={story.issues}
          />
          <AskChat
            companyName={story.company?.name}
            uploadedPayload={uploadedPayload}
          />
        </>
      )}
    </div>
  );
}
