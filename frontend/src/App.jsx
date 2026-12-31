import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { analyzeFile, getStory } from './api/client';

function PackagingIllustration() {
  return (
    <figure className="animate-float-gentle shrink-0 text-center">
      <svg
        viewBox="0 0 180 130"
        fill="none"
        role="img"
        aria-label="Illustration of packaging boxes and dispatch"
        className="mx-auto h-28 w-40 sm:h-32 sm:w-44"
      >
        <rect x="14" y="20" width="152" height="92" rx="14" fill="rgba(255,255,255,0.12)" />
        {/* Main corrugated box */}
        <path d="M48 64L84 48L120 64V96L84 112L48 96V64Z" fill="#F8F7F4" fillOpacity="0.95" />
        <path d="M48 64L84 80L120 64" stroke="#5B2A66" strokeWidth="2.5" strokeLinejoin="round" />
        <line x1="84" y1="80" x2="84" y2="112" stroke="#5B2A66" strokeWidth="2.5" />
        <path d="M64 56L100 72" stroke="#A862B8" strokeWidth="3" strokeLinecap="round" />
        {/* Smaller side box */}
        <rect x="114" y="72" width="32" height="28" rx="4" fill="#FDE68A" />
        <line x1="114" y1="82" x2="146" y2="82" stroke="#8A4B08" strokeWidth="2" />
        {/* Subtle check badge */}
        <circle cx="42" cy="40" r="10" fill="#2DD4BF" />
        <path d="M38 40L41 43L47 37" stroke="#1B2838" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <figcaption className="mt-1 text-[11px] font-medium text-white/80">
        Illustration
      </figcaption>
    </figure>
  );
}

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
import ExplorePanel from './components/ExplorePanel';
import IssueList from './components/IssueList';
import OverviewCards from './components/OverviewCards';
import RawVsStory from './components/RawVsStory';
import SearchModal from './components/SearchModal';
import SidebarNav, { NAV_ITEMS } from './components/SidebarNav';
import StateMessage from './components/StateMessage';
import Timeline from './components/Timeline';
import UploadBox from './components/UploadBox';

const FinancialChart = lazy(() => import('./components/FinancialChart'));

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
  const [chatOpen, setChatOpen] = useState(false);
  const [shareNote, setShareNote] = useState('');
  const spotlightRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(hover: none), (pointer: coarse)').matches;
    if (reduced || coarse) return undefined;

    let rafId = null;
    let lastX = -999;
    let lastY = -999;

    const handleMove = (e) => {
      lastX = e.clientX;
      lastY = e.clientY;
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        if (spotlightRef.current) {
          spotlightRef.current.style.setProperty('--mx', `${lastX}px`);
          spotlightRef.current.style.setProperty('--my', `${lastY}px`);
        }
      });
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMove);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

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
    const showTemporaryNote = (msg) => {
      setShareNote(msg);
      setTimeout(() => {
        setShareNote((curr) => (curr === msg ? '' : curr));
      }, 3000);
    };

    if (isCustomStory) {
      showTemporaryNote(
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
      showTemporaryNote('Copied sample company link.');
    } catch {
      showTemporaryNote(`Share URL: ${url}`);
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
    <div className="relative min-h-screen bg-white text-[#1B2838] antialiased md:flex">
      {/* Faint purple plus-mark grid, cursor spotlight, and drifting ambient blobs */}
      <div
        aria-hidden="true"
        className="bg-plus-grid pointer-events-none fixed inset-0 z-0 opacity-75 print:hidden"
      />
      <div
        ref={spotlightRef}
        aria-hidden="true"
        className="bg-plus-spotlight pointer-events-none fixed inset-0 z-0 print:hidden"
      />
      <div
        aria-hidden="true"
        className="animate-blob-drift pointer-events-none fixed -top-28 right-8 z-0 h-72 w-72 rounded-full bg-[#A862B8]/12 blur-3xl print:hidden"
      />
      <div
        aria-hidden="true"
        className="animate-blob-drift pointer-events-none fixed bottom-12 left-16 z-0 h-64 w-64 rounded-full bg-[#5B2A66]/10 blur-3xl print:hidden"
      />

      <SidebarNav
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
      />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Slim top bar: mobile-only logo, search, Tools menu */}
        <header className="border-b border-slate-200 bg-white px-4 py-3 sm:px-8 print:hidden">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <a
                href="/"
                className="inline-flex min-h-[44px] items-center md:hidden"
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
                    className="animate-panel-pop absolute right-0 z-40 mt-1.5 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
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
            <main className="space-y-10 pt-6">
              <section id="overview" className="scroll-mt-6">
                <div className="rounded-2xl bg-gradient-to-br from-[#5B2A66] to-[#A862B8] p-6 text-white shadow-sm sm:p-8 print:bg-none print:p-0 print:text-[#1B2838]">
                  <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
                    <div className="max-w-[70ch]">
                      <p className="text-xs font-semibold uppercase tracking-wider text-white/85 print:text-[#5B2A66]">
                        A company&apos;s story
                      </p>

                      <h1 className="mt-2 break-words text-2xl font-bold tracking-tight text-white sm:text-4xl print:text-[#1B2838]">
                        {story.company?.name || 'Unnamed Company'}
                      </h1>

                      <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm text-white/90 tabular-nums print:text-[#1B2838]">
                        <div>
                          <dt className="inline font-semibold">CIN: </dt>
                          <dd className="inline">{story.company?.cin || 'Not available'}</dd>
                        </div>
                        <div>
                          <dt className="inline font-semibold">Status: </dt>
                          <dd className="inline">{story.company?.status || 'Not available'}</dd>
                        </div>
                      </dl>

                      {story.summary && (
                        <p className="mt-4 text-base leading-relaxed text-white/95 print:text-[#1B2838]">
                          {story.summary.split('. ')[0]}.
                        </p>
                      )}

                      <div className="mt-5 flex flex-wrap items-center gap-3 print:hidden">
                        <a
                          href="#problems"
                          className="inline-flex min-h-[44px] items-center rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#5B2A66] shadow-xs hover:bg-slate-100"
                        >
                          See the problems ({story.issues?.length || 0})
                        </a>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="inline-flex min-h-[44px] items-center rounded-lg border border-white/50 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
                        >
                          Print / Save PDF
                        </button>
                      </div>
                    </div>

                    <div className="print:hidden">
                      <PackagingIllustration />
                    </div>
                  </div>
                </div>

                {shareNote && (
                  <p
                    role="status"
                    className="mt-3 text-xs font-medium text-[#5B2A66] print:hidden"
                  >
                    {shareNote}
                  </p>
                )}

                <OverviewCards years={story.years} issues={story.issues} />
                <div className="mt-6">
                  <ExplorePanel story={story} />
                </div>
              </section>

              <RevealSection
                id="problems"
                className="scroll-mt-6 rounded-2xl bg-[#F7F2FA] p-5 sm:p-8 print:bg-white print:p-0"
              >
                <IssueList issues={story.issues} notes={story.notes} />
                <div className="mt-10">
                  <RawVsStory
                    rawFilings={story.rawFilings}
                    years={story.years}
                    issues={story.issues}
                  />
                </div>
              </RevealSection>

              <RevealSection id="financials" className="scroll-mt-6 rounded-2xl bg-white p-2 sm:p-4">
                <Suspense
                  fallback={
                    <div className="border border-slate-200 p-6 text-sm text-[#1B2838]/75">
                      Loading financial chart...
                    </div>
                  }
                >
                  <FinancialChart years={story.years} />
                </Suspense>
                <div id="compare-years" className="scroll-mt-6">
                  <CompareYears years={story.years} />
                </div>
              </RevealSection>

              <RevealSection
                id="timeline"
                className="scroll-mt-6 rounded-2xl bg-[#F7F2FA] p-5 sm:p-8 print:bg-white print:p-0"
              >
                <Timeline years={story.years} />
              </RevealSection>

              <section
                id="directors-loans"
                aria-labelledby="directors-loans-heading"
                className="scroll-mt-6 rounded-2xl bg-white p-2 sm:p-4"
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

              <div
                id="upload"
                className="scroll-mt-6 rounded-2xl bg-[#F7F2FA] p-5 sm:p-8 print:hidden"
              >
                <UploadBox
                  onAnalyze={handleAnalyze}
                  onResetToSample={loadStory}
                  isAnalyzing={analyzing}
                  isCustomStory={isCustomStory}
                  error={uploadError}
                />
              </div>
            </main>
          )}

        </div>

        <footer className="mt-auto bg-[#0B0D12] px-4 pt-12 pb-28 text-xs text-slate-300 sm:px-8 md:pb-12 print:hidden">
          <div className="mx-auto max-w-4xl space-y-10 md:pr-44">
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <a
                  href="/"
                  className="inline-flex items-center rounded-lg bg-white px-2.5 py-1.5"
                >
                  <img
                    src="/logo.png"
                    alt="Filesure"
                    className="h-5 w-auto object-contain"
                  />
                </a>
                <p className="mt-3 text-xs leading-relaxed text-slate-400">
                  Take-home demo: a company&apos;s story
                </p>
              </div>

              <div>
                <p className="inline-block border-b-2 border-[#A862B8] pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white">
                  This page
                </p>
                <ul className="mt-3 space-y-2.5 text-slate-300">
                  <li>
                    <a href="#overview" className="hover:text-white">
                      Overview
                    </a>
                  </li>
                  <li>
                    <a href="#problems" className="hover:text-white">
                      Problems
                    </a>
                  </li>
                  <li>
                    <a href="#financials" className="hover:text-white">
                      Financials
                    </a>
                  </li>
                  <li>
                    <a href="#timeline" className="hover:text-white">
                      Timeline
                    </a>
                  </li>
                  <li>
                    <a href="#directors-loans" className="hover:text-white">
                      Directors &amp; Loans
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <p className="inline-block border-b-2 border-[#A862B8] pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white">
                  Tools
                </p>
                <ul className="mt-3 space-y-2.5 text-slate-300">
                  <li>
                    <a href="#compare-years" className="hover:text-white">
                      Compare years
                    </a>
                  </li>
                  <li>
                    <a href="#upload" className="hover:text-white">
                      Upload JSON
                    </a>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setSearchOpen(true)}
                      className="text-left hover:text-white"
                    >
                      Search (Ctrl+K)
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="text-left hover:text-white"
                    >
                      Print / Save PDF
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setChatOpen(true)}
                      className="text-left hover:text-white"
                    >
                      Ask about this company
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <p className="inline-block border-b-2 border-[#A862B8] pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white">
                  Project
                </p>
                <ul className="mt-3 space-y-2.5 text-slate-300">
                  <li>
                    <a
                      href="https://github.com/hariprasath-tech/filings-intelligence-Filesure"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-white"
                    >
                      GitHub repository
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://render.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-white"
                    >
                      Hosted on Render
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://www.mongodb.com/atlas"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-white"
                    >
                      MongoDB Atlas
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://www.filesure.in"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-white"
                    >
                      Visit filesure.in
                    </a>
                  </li>
                </ul>
              </div>
            </div>

            {/* Rounded disclaimer box */}
            <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-[#12151C] p-4 text-[11px] leading-relaxed text-slate-300">
              <span
                aria-hidden="true"
                className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#A862B8]/60 text-[10px] font-bold text-[#A862B8]"
              >
                i
              </span>
              <p>
                This is a take-home demo. Tarangini Packaging Private Limited
                and every figure are made up. It is not FileSure&apos;s official
                product.
              </p>
            </div>

            <div className="border-t border-slate-800 pt-5 text-[11px] text-slate-400">
              <p className="font-medium text-white">
                Built by Hari Prasath as a take-home project.
              </p>
            </div>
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
            open={chatOpen}
            onOpenChange={setChatOpen}
          />
        </>
      )}
    </div>
  );
}
