import { useCallback, useEffect, useState } from 'react';
import { analyzeFile, getStory, USE_MOCK } from './api/client';
import FinancialChart from './components/FinancialChart';
import IssueList from './components/IssueList';
import LoginPage from './components/LoginPage';
import StateMessage from './components/StateMessage';
import SummaryCards from './components/SummaryCards';
import Timeline from './components/Timeline';
import UploadBox from './components/UploadBox';

export default function App() {
  const isLoginRoute =
    typeof window !== 'undefined' && window.location.pathname === '/login';

  if (isLoginRoute) {
    return <LoginPage />;
  }

  return <StoryPage />;
}

function StoryPage() {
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
      setUploadError(err?.message || 'Unable to analyze the uploaded file.');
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
    <div className="min-h-screen bg-slate-50 text-slate-900 antialiased selection:bg-indigo-100 selection:text-indigo-900">
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
        {loading && (
          <StateMessage
            type="loading"
            title="Server is waking up"
            message="Loading company story, financial history, and filing insights..."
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
            title="No company story available"
            message="We could not find any yearly figures or filing events to display."
            actionLabel="Retry"
            onAction={loadStory}
          />
        )}

        {!loading && !error && !isStoryEmpty && story && (
          <div className="space-y-10 sm:space-y-14">
            <header className="border-b border-slate-200/80 pb-8 sm:pb-10">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <a href="/" className="inline-flex items-center">
                  <img
                    src="/logo.png"
                    alt="Filesure"
                    className="h-7 w-auto object-contain sm:h-8"
                  />
                </a>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium tracking-wide text-indigo-700 ring-1 ring-inset ring-indigo-600/15">
                    A Company&apos;s Story
                  </span>
                  {USE_MOCK && (
                    <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-300/60">
                      Sample Data
                    </span>
                  )}
                </div>
              </div>

              <h1 className="mt-4 text-2xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
                {story.company?.name || 'Unnamed Company'}
              </h1>

              {story.summary && (
                <p className="mt-3 line-clamp-2 max-w-3xl text-base leading-relaxed text-slate-600 sm:text-lg">
                  {story.summary}
                </p>
              )}
            </header>

            <main className="space-y-10 sm:space-y-12">
              <SummaryCards years={story.years} issues={story.issues} />

              <IssueList issues={story.issues} />

              <FinancialChart years={story.years} />

              <Timeline years={story.years} />

              <UploadBox
                onAnalyze={handleAnalyze}
                onResetToSample={loadStory}
                isAnalyzing={analyzing}
                isCustomStory={isCustomStory}
                error={uploadError}
              />
            </main>
          </div>
        )}
      </div>
    </div>
  );
}
