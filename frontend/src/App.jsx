import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { analyzeFile, getStory } from './api/client';
import { LANGUAGES, t } from './i18n';

const STORAGE_KEYS = {
  lang: 'filesure.lang',
  theme: 'filesure.theme',
  textSize: 'filesure.textSize',
};

function readSetting(key, fallback, allowed) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    return allowed.includes(raw) ? raw : fallback;
  } catch {
    return fallback;
  }
}

function writeSetting(key, value) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage failures in private browsing or restricted contexts
  }
}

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
import SettingsPanel from './components/SettingsPanel';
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
  const [toolsOpen, setToolsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [shareNote, setShareNote] = useState('');
  const [lang, setLang] = useState(() =>
    readSetting(STORAGE_KEYS.lang, 'en', LANGUAGES.map((l) => l.id))
  );
  const [theme, setTheme] = useState(() =>
    readSetting(STORAGE_KEYS.theme, 'light', ['light', 'dark'])
  );
  const [textSize, setTextSize] = useState(() =>
    readSetting(STORAGE_KEYS.textSize, 'normal', ['normal', 'large'])
  );
  const spotlightRef = useRef(null);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.documentElement.dataset.theme = theme;
      document.documentElement.dataset.textSize = textSize;
    }
    writeSetting(STORAGE_KEYS.lang, lang);
    writeSetting(STORAGE_KEYS.theme, theme);
    writeSetting(STORAGE_KEYS.textSize, textSize);
  }, [lang, theme, textSize]);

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
      showTemporaryNote(t(lang, 'app.shareUploadedOnly'));
      return;
    }

    const url =
      typeof window !== 'undefined' ? `${window.location.origin}/` : '/';
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
      showTemporaryNote(t(lang, 'app.copiedLink'));
    } catch {
      showTemporaryNote(t(lang, 'app.shareUrl', { url }));
    }
  }, [isCustomStory, lang]);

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

  const reliableYearsForHero = (story?.years || []).filter(
    (y) => !y.unreliable && y.revenue !== null
  );
  const latestReliableForHero =
    reliableYearsForHero[reliableYearsForHero.length - 1] ?? null;

  const heroSummaryText = (() => {
    if (!story?.summary) return '';
    if (lang === 'en' || !latestReliableForHero) {
      return `${story.summary.split('. ')[0]}.`;
    }
    const prof = latestReliableForHero.profit;
    const profitText =
      prof === null
        ? t(lang, 'app.notAvailable')
        : prof > 0
          ? t(lang, 'app.summaryProfitable', {
              profit: prof,
              unit: latestReliableForHero.unit || 'lakhs',
            })
          : prof < 0
            ? t(lang, 'app.summaryLoss', {
                profit: prof,
                unit: latestReliableForHero.unit || 'lakhs',
              })
            : t(lang, 'app.summaryBreakEven');
    return t(lang, 'app.summarySentence', {
      fy: latestReliableForHero.financialYear || String(latestReliableForHero.year),
      company: story.company?.name || '',
      revenue: latestReliableForHero.revenue,
      unit: latestReliableForHero.unit || 'lakhs',
      profitText,
    });
  })();

  return (
    <div className="relative min-h-screen bg-white text-[#1B2838] antialiased">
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
        lang={lang}
      />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Sticky top bar: logo, section nav links, search, Tools menu */}
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 py-2.5 sm:px-8 print:hidden">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <a
                href="/"
                className="inline-flex min-h-[44px] shrink-0 items-center"
                aria-label="FileSure home"
              >
                <img
                  src="/logo.png"
                  alt="Filesure"
                  className="h-6 w-auto object-contain"
                />
              </a>

              <nav aria-label="Dashboard sections" className="hidden items-center gap-1 md:flex">
                {NAV_ITEMS.map((item) => {
                  const isActive = activeSection === item.id;
                  return (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      onClick={() => setActiveSection(item.id)}
                      aria-current={isActive ? 'location' : undefined}
                      className={`inline-flex min-h-[38px] items-center rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#5B2A66] text-white'
                          : 'text-[#1B2838] hover:bg-[#5B2A66]/10'
                      }`}
                    >
                      {t(lang, item.labelKey)}
                    </a>
                  );
                })}
              </nav>

              {story?.isSnapshot && !isCustomStory && (
                <span className="rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium text-[#1B2838]/80">
                  {t(lang, 'app.savedCopy')}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-medium text-[#1B2838]/80 hover:border-[#5B2A66]"
              >
                <span>{t(lang, 'app.searchBtn')}</span>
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
                  {t(lang, 'app.toolsBtn')} ▾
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
                      {t(lang, 'tools.compare')}
                    </a>
                    <a
                      role="menuitem"
                      href="#upload"
                      onClick={() => setToolsOpen(false)}
                      className="flex min-h-[44px] items-center rounded-lg px-3 text-sm text-[#1B2838] hover:bg-slate-50"
                    >
                      {t(lang, 'tools.upload')}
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
                      {t(lang, 'tools.print')}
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
                      {t(lang, 'tools.share')}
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
              title={t(lang, 'app.loadingTitle')}
              message={t(lang, 'app.loadingMsg')}
              lang={lang}
            />
          )}

          {!loading && error && (
            <StateMessage
              type="error"
              title={t(lang, 'app.errorTitle')}
              message={error}
              actionLabel={t(lang, 'app.retry')}
              onAction={loadStory}
              lang={lang}
            />
          )}

          {isStoryEmpty && (
            <StateMessage
              type="empty"
              title={t(lang, 'app.emptyTitle')}
              message={t(lang, 'app.emptyMsg')}
              actionLabel={t(lang, 'app.retry')}
              onAction={loadStory}
              lang={lang}
            />
          )}

          {!loading && !error && !isStoryEmpty && story && (
            <main className="space-y-10 pt-6">
              <section id="overview" className="scroll-mt-6">
                <div className="rounded-2xl bg-gradient-to-br from-[#5B2A66] to-[#A862B8] p-6 text-white shadow-sm sm:p-8 print:bg-none print:p-0 print:text-[#1B2838]">
                  <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
                    <div className="max-w-[70ch]">
                      <p className="text-xs font-semibold uppercase tracking-wider text-white/85 print:text-[#5B2A66]">
                        {t(lang, 'app.eyebrow')}
                      </p>

                      <h1 className="mt-2 break-words text-2xl font-bold tracking-tight text-white sm:text-4xl print:text-[#1B2838]">
                        {story.company?.name || 'Unnamed Company'}
                      </h1>

                      <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm text-white/90 tabular-nums print:text-[#1B2838]">
                        <div>
                          <dt className="inline font-semibold">{t(lang, 'app.cinLabel')}: </dt>
                          <dd className="inline">{story.company?.cin || t(lang, 'app.notAvailable')}</dd>
                        </div>
                        <div>
                          <dt className="inline font-semibold">{t(lang, 'app.statusLabel')}: </dt>
                          <dd className="inline">{story.company?.status || t(lang, 'app.notAvailable')}</dd>
                        </div>
                      </dl>

                      {heroSummaryText && (
                        <p className="mt-4 text-base leading-relaxed text-white/95 print:text-[#1B2838]">
                          {heroSummaryText}
                        </p>
                      )}

                      <div className="mt-5 flex flex-wrap items-center gap-3 print:hidden">
                        <a
                          href="#problems"
                          className="inline-flex min-h-[44px] items-center rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#5B2A66] shadow-xs hover:bg-slate-100"
                        >
                          {t(lang, 'app.seeProblems', { count: story.issues?.length || 0 })}
                        </a>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="inline-flex min-h-[44px] items-center rounded-lg border border-white/50 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
                        >
                          {t(lang, 'app.printBtn')}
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

                <OverviewCards years={story.years} issues={story.issues} lang={lang} />
                <div className="mt-6">
                  <ExplorePanel story={story} lang={lang} />
                </div>
              </section>

              <RevealSection
                id="problems"
                className="scroll-mt-6 rounded-2xl bg-[#F7F2FA] p-5 sm:p-8 print:bg-white print:p-0"
              >
                <IssueList
                  issues={story.issues}
                  notes={story.notes}
                  rawFilings={story.rawFilings}
                  lang={lang}
                />
                <div className="mt-10">
                  <RawVsStory
                    rawFilings={story.rawFilings}
                    years={story.years}
                    issues={story.issues}
                    lang={lang}
                  />
                </div>
              </RevealSection>

              <RevealSection id="financials" className="scroll-mt-6 rounded-2xl bg-white p-2 sm:p-4">
                <Suspense
                  fallback={
                    <div className="border border-slate-200 p-6 text-sm text-[#1B2838]/75">
                      {t(lang, 'app.chartLoading')}
                    </div>
                  }
                >
                  <FinancialChart years={story.years} lang={lang} />
                </Suspense>
                <div id="compare-years" className="scroll-mt-6">
                  <CompareYears years={story.years} lang={lang} />
                </div>
              </RevealSection>

              <RevealSection
                id="timeline"
                className="scroll-mt-6 rounded-2xl bg-[#F7F2FA] p-5 sm:p-8 print:bg-white print:p-0"
              >
                <Timeline years={story.years} rawFilings={story.rawFilings} lang={lang} />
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
                    {t(lang, 'directors.heading')}
                  </h2>
                  <p className="mt-1 text-sm text-[#1B2838]/75">
                    {t(lang, 'directors.subtitle')}
                  </p>
                  {boardAndLoanItems.length === 0 ? (
                    <p className="mt-4 text-sm text-[#1B2838]/75">
                      {t(lang, 'directors.empty')}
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
                  lang={lang}
                />
              </div>

              <section
                id="settings"
                aria-label={t(lang, 'settings.heading')}
                className="scroll-mt-6 rounded-2xl bg-white p-2 sm:p-4 print:hidden"
              >
                <SettingsPanel
                  lang={lang}
                  onChangeLang={setLang}
                  theme={theme}
                  onChangeTheme={setTheme}
                  textSize={textSize}
                  onChangeTextSize={setTextSize}
                />
              </section>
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
                  {t(lang, 'footer.tagline')}
                </p>
              </div>

              <div>
                <p className="inline-block border-b-2 border-[#A862B8] pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white">
                  {t(lang, 'footer.colPage')}
                </p>
                <ul className="mt-3 space-y-2.5 text-slate-300">
                  <li>
                    <a href="#overview" className="hover:text-white">
                      {t(lang, 'nav.overview')}
                    </a>
                  </li>
                  <li>
                    <a href="#problems" className="hover:text-white">
                      {t(lang, 'nav.problems')}
                    </a>
                  </li>
                  <li>
                    <a href="#financials" className="hover:text-white">
                      {t(lang, 'nav.financials')}
                    </a>
                  </li>
                  <li>
                    <a href="#timeline" className="hover:text-white">
                      {t(lang, 'nav.timeline')}
                    </a>
                  </li>
                  <li>
                    <a href="#directors-loans" className="hover:text-white">
                      {t(lang, 'nav.directorsLoans')}
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <p className="inline-block border-b-2 border-[#A862B8] pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white">
                  {t(lang, 'footer.colTools')}
                </p>
                <ul className="mt-3 space-y-2.5 text-slate-300">
                  <li>
                    <a href="#compare-years" className="hover:text-white">
                      {t(lang, 'tools.compare')}
                    </a>
                  </li>
                  <li>
                    <a href="#upload" className="hover:text-white">
                      {t(lang, 'tools.upload')}
                    </a>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setSearchOpen(true)}
                      className="text-left hover:text-white"
                    >
                      {t(lang, 'app.searchBtn')} (Ctrl+K)
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="text-left hover:text-white"
                    >
                      {t(lang, 'tools.print')}
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setChatOpen(true)}
                      className="text-left hover:text-white"
                    >
                      {t(lang, 'chat.button')}
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <p className="inline-block border-b-2 border-[#A862B8] pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white">
                  {t(lang, 'footer.colProject')}
                </p>
                <ul className="mt-3 space-y-2.5 text-slate-300">
                  <li>
                    <a
                      href="https://github.com/hariprasath-tech/filings-intelligence-Filesure"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-white"
                    >
                      {t(lang, 'footer.github')}
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://render.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-white"
                    >
                      {t(lang, 'footer.render')}
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://www.mongodb.com/atlas"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-white"
                    >
                      {t(lang, 'footer.mongo')}
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://www.filesure.in"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-white"
                    >
                      {t(lang, 'footer.filesure')}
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
                {t(lang, 'footer.disclaimer')}
              </p>
            </div>

            <div className="border-t border-slate-800 pt-5 text-[11px] text-slate-400">
              <p className="font-medium text-white">
                {t(lang, 'footer.bottom')}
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
            lang={lang}
          />
          <AskChat
            companyName={story.company?.name}
            uploadedPayload={uploadedPayload}
            open={chatOpen}
            onOpenChange={setChatOpen}
            lang={lang}
          />
        </>
      )}
    </div>
  );
}
