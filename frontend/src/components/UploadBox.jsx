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
  const [pastedJson, setPastedJson] = useState('');
  const [localError, setLocalError] = useState('');
  const [localAnalyzing, setLocalAnalyzing] = useState(false);
  const [analyzedLabel, setAnalyzedLabel] = useState('');

  const busy = isAnalyzing || localAnalyzing;
  const displayError = localError || externalError;

  const resetFileInput = () => {
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const submitParsedJson = async (rawText, label) => {
    if (!rawText || !rawText.trim()) {
      setLocalError(
        'The input is empty. Upload a .json file or paste a JSON object with "company" and "filings".'
      );
      return;
    }

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      setLocalError(
        'Invalid JSON syntax. Check for missing quotes, commas, or brackets and try again.'
      );
      return;
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      setLocalError(
        'Wrong JSON shape: the root value must be an object like { "company": "...", "filings": [...] }.'
      );
      return;
    }

    setLocalAnalyzing(true);
    try {
      if (typeof onAnalyze === 'function') {
        const ok = await onAnalyze(parsed, label);
        if (ok !== false) {
          setAnalyzedLabel(label);
        }
      } else {
        await analyzeFile(parsed);
        setAnalyzedLabel(label);
      }
    } catch (err) {
      setLocalError(
        err?.message || 'Could not analyze this JSON. Check its structure and try again.'
      );
    } finally {
      setLocalAnalyzing(false);
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    setLocalError('');
    if (!file) return;

    const isJsonExt = file.name.toLowerCase().endsWith('.json');
    const isJsonMime =
      file.type === 'application/json' ||
      file.type === 'text/json' ||
      file.type === '';

    if (!isJsonExt && !isJsonMime) {
      setLocalError('Wrong file type. Please choose a .json file.');
      resetFileInput();
      return;
    }

    if (file.size === 0) {
      setLocalError('This file is empty. Please choose a JSON file with filings data.');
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

    try {
      const text = await file.text();
      await submitParsedJson(text, file.name);
    } catch {
      setLocalError('Could not read the selected file. Please try again.');
    } finally {
      resetFileInput();
    }
  };

  const handlePasteSubmit = async (event) => {
    event.preventDefault();
    setLocalError('');
    await submitParsedJson(pastedJson, 'pasted JSON');
  };

  const handleReset = () => {
    setLocalError('');
    setPastedJson('');
    setAnalyzedLabel('');
    resetFileInput();
    onResetToSample?.();
  };

  return (
    <section
      aria-labelledby="try-filings-heading"
      className="border-t border-slate-200 pt-10 print:hidden"
    >
      <div className="max-w-[70ch]">
        <h2
          id="try-filings-heading"
          className="text-xl font-bold tracking-tight text-[#1B2838] sm:text-2xl"
        >
          Try other filings
        </h2>
        <p className="mt-1 text-sm text-[#1B2838]/75">
          Upload a `.json` file (max 1 MB) or paste filings JSON below. Uploaded
          data is analyzed in memory and never saved.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-md bg-[#5B2A66] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#492152]">
            <span>{busy ? 'Analyzing...' : 'Upload JSON file'}</span>
            <input
              ref={inputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              disabled={busy}
              className="sr-only"
            />
          </label>

          {(isCustomStory || analyzedLabel) && (
            <button
              type="button"
              onClick={handleReset}
              disabled={busy}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#1B2838] hover:bg-slate-50 disabled:opacity-50"
            >
              Reset to sample company
            </button>
          )}
        </div>

        <form onSubmit={handlePasteSubmit} className="mt-6 space-y-3">
          <label
            htmlFor="paste-filings-json"
            className="block text-sm font-semibold text-[#1B2838]"
          >
            Or paste filings JSON
          </label>
          <textarea
            id="paste-filings-json"
            rows={5}
            value={pastedJson}
            onChange={(e) => setPastedJson(e.target.value)}
            disabled={busy}
            placeholder='{ "company": "Example Pvt Ltd", "filings": [ ... ] }'
            className="w-full rounded-md border border-slate-300 bg-white p-3 text-sm text-[#1B2838] placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#5B2A66] bg-white px-5 py-2.5 text-sm font-semibold text-[#5B2A66] hover:bg-[#5B2A66]/5 disabled:opacity-50"
          >
            {busy ? 'Analyzing...' : 'Analyze pasted JSON'}
          </button>
        </form>

        {!displayError && !busy && analyzedLabel && (
          <p className="mt-4 text-sm font-medium text-[#5B2A66]">
            Showing results from {analyzedLabel}.
          </p>
        )}

        {displayError && (
          <div
            role="alert"
            className="mt-4 border-l-4 border-[#8A4B08] bg-[#8A4B08]/10 px-4 py-3 text-sm text-[#8A4B08]"
          >
            <span className="font-semibold">Error: </span>
            {displayError}
          </div>
        )}
      </div>
    </section>
  );
}
