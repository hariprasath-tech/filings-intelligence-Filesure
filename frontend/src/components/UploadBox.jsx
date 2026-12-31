import { useRef, useState } from 'react';
import { analyzeFile } from '../api/client';

const MAX_FILE_SIZE_BYTES = 1024 * 1024; // 1 MB

export default function UploadBox({
  onAnalyze,
  onResetToSample,
  isAnalyzing = false,
  isCustomStory = false,
  error: externalError = '',
}) {
  const inputRef = useRef(null);
  const [localError, setLocalError] = useState('');
  const [localAnalyzing, setLocalAnalyzing] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [analyzedFileName, setAnalyzedFileName] = useState('');

  const busy = isAnalyzing || localAnalyzing;
  const displayError = localError || externalError;

  const resetFileInput = () => {
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    setLocalError('');

    if (!file) {
      return;
    }

    setSelectedFileName(file.name);

    const isJsonExtension = file.name.toLowerCase().endsWith('.json');
    const isJsonMime =
      file.type === 'application/json' ||
      file.type === 'text/json' ||
      file.type === '';

    if (!isJsonExtension && !isJsonMime) {
      setLocalError('Wrong file type. Please choose a .json file.');
      resetFileInput();
      return;
    }

    if (file.size === 0) {
      setLocalError(
        'This file is empty. Please choose a JSON file with company data.'
      );
      resetFileInput();
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
      setLocalError(
        `File is too large (${sizeMB} MB). Maximum allowed size is 1 MB.`
      );
      resetFileInput();
      return;
    }

    let text = '';
    try {
      text = await file.text();
    } catch {
      setLocalError('Could not read the selected file. Please try again.');
      resetFileInput();
      return;
    }

    if (!text.trim()) {
      setLocalError(
        'This file is empty. Please choose a JSON file with company data.'
      );
      resetFileInput();
      return;
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      setLocalError(
        'Invalid JSON file. Please check the file syntax and try again.'
      );
      resetFileInput();
      return;
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      setLocalError(
        'Wrong JSON structure. The root of the file must be a JSON object.'
      );
      resetFileInput();
      return;
    }

    setLocalAnalyzing(true);
    try {
      if (typeof onAnalyze === 'function') {
        const ok = await onAnalyze(parsed);
        if (ok !== false) {
          setAnalyzedFileName(file.name);
        }
      } else {
        await analyzeFile(parsed);
        setAnalyzedFileName(file.name);
      }
    } catch (err) {
      setLocalError(err?.message || 'Unable to analyze this JSON file.');
    } finally {
      setLocalAnalyzing(false);
      resetFileInput();
    }
  };

  const handleBackToSample = () => {
    setLocalError('');
    setSelectedFileName('');
    setAnalyzedFileName('');
    resetFileInput();
    if (typeof onResetToSample === 'function') {
      onResetToSample();
    }
  };

  return (
    <section aria-labelledby="upload-box-heading" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="upload-box-heading"
          className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl"
        >
          Analyze Another Filing
        </h2>
        <span className="text-xs text-slate-500">JSON only, max 1 MB</span>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-slate-900">
              Upload a company filing JSON file
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Choose a `.json` file (up to 1 MB) to view its financial story on
              this page.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:ring-offset-2">
              <span>{busy ? 'Analyzing...' : 'Choose JSON file'}</span>
              <input
                ref={inputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                disabled={busy}
                className="sr-only"
              />
            </label>

            {(isCustomStory || analyzedFileName) && (
              <button
                type="button"
                onClick={handleBackToSample}
                disabled={busy}
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
              >
                Back to sample
              </button>
            )}
          </div>
        </div>

        {selectedFileName && !displayError && !busy && analyzedFileName && (
          <div className="mt-4 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-3 text-sm text-indigo-900">
            Showing analyzed results from{' '}
            <span className="font-semibold">{analyzedFileName}</span>.
          </div>
        )}

        {displayError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            {displayError}
          </div>
        )}
      </div>
    </section>
  );
}
