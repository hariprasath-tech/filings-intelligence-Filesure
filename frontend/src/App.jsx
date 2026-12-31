import { useCallback, useEffect, useState } from 'react';
import { analyzeFile, getStory } from './api/client';
import CompareYears from './components/CompareYears';
import FinancialChart from './components/FinancialChart';
import IssueList from './components/IssueList';
import OverviewCards from './components/OverviewCards';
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
  const [activeSection, setActiveSection] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [shareNote, setShareNote] = useState('');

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
        <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-8 sm:py-10">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 md:justify-end">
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
              <span className="border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium text-[#1B2838]/80">
                Saved copy (live API unavailable or slow)
              </span>
            )}
          </div>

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
                  <p className="mt-4 text-base leading-relaxed text-[#1B2838]/90">
                    {story.summary}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-3 print:hidden">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex min-h-[44px] items-center rounded-md bg-[#5B2A66] px-4 py-2 text-sm font-semibold text-white hover:bg-[#492152]"
                  >
                    Print / Save PDF
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="inline-flex min-h-[44px] items-center rounded-md border border-[#5B2A66] bg-white px-4 py-2 text-sm font-semibold text-[#5B2A66] hover:bg-[#5B2A66]/5"
                  >
                    Copy share link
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

              <div id="problems" className="scroll-mt-6">
                <IssueList issues={story.issues} />
              </div>

              <div id="financials" className="scroll-mt-6">
                <FinancialChart years={story.years} />
                <CompareYears years={story.years} />
              </div>

              <div id="timeline" className="scroll-mt-6">
                <Timeline years={story.years} />
              </div>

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

          <footer className="mt-14 border-t border-slate-200 pt-6 text-xs text-[#1B2838]/65">
            <p className="max-w-[70ch]">
              FileSure · Figures are shown as reported in the underlying filings
              with consistent units applied for comparison.
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}
