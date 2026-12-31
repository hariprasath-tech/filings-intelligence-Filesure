import { useCallback, useEffect, useState } from 'react';
import { analyzeFile, getStory } from './api/client';
import FinancialChart from './components/FinancialChart';
import IssueList from './components/IssueList';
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

  return (
    <div className="min-h-screen bg-white text-[#1B2838] antialiased">
      <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <a
            href="/"
            className="inline-flex min-h-[44px] items-center"
            aria-label="FileSure home"
          >
            <img
              src="/logo.png"
              alt="Filesure"
              className="h-6 w-auto object-contain sm:h-7"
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
          <main className="space-y-10 pt-8">
            {/* 1. Company name, CIN, status, and 2-3 sentence summary */}
            <header className="max-w-[70ch]">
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
            </header>

            {/* 2. Problems found */}
            <IssueList issues={story.issues} />

            {/* 3. Revenue and profit by year (chart + table) */}
            <FinancialChart years={story.years} />

            {/* 4. Year-by-year timeline (newest first, expandable) */}
            <Timeline years={story.years} />

            {/* 5. Try other filings */}
            <UploadBox
              onAnalyze={handleAnalyze}
              onResetToSample={loadStory}
              isAnalyzing={analyzing}
              isCustomStory={isCustomStory}
              error={uploadError}
            />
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
  );
}
