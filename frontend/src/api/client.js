import storySnapshot from '../data/story.snapshot.json';

const API_BASE_URL = (
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) ||
  ''
)
  .trim()
  .replace(/\/+$/, '');

const STORY_TIMEOUT_MS = 4000;
const ANALYZE_TIMEOUT_MS = 30000;

function toNullableNumber(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function normalizeStory(data, { isSnapshot = false } = {}) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Invalid story data: expected a JSON object.');
  }

  const companyName =
    typeof data.company?.name === 'string' && data.company.name.trim()
      ? data.company.name.trim()
      : typeof data.company === 'string' && data.company.trim()
        ? data.company.trim()
        : 'Unknown Company';

  const cin =
    typeof data.company?.cin === 'string' && data.company.cin.trim()
      ? data.company.cin.trim()
      : 'Not available';

  const status =
    typeof data.company?.status === 'string' && data.company.status.trim()
      ? data.company.status.trim()
      : 'Not available';

  const summary = typeof data.summary === 'string' ? data.summary : '';

  const years = Array.isArray(data.years)
    ? data.years.map((item) => ({
        year: toNullableNumber(item?.year),
        financialYear:
          typeof item?.financialYear === 'string'
            ? item.financialYear
            : item?.year !== null && item?.year !== undefined
              ? String(item.year)
              : '',
        revenue: toNullableNumber(item?.revenue),
        profit: toNullableNumber(item?.profit),
        unit: typeof item?.unit === 'string' ? item.unit : 'lakhs',
        originalRevenue: toNullableNumber(item?.originalRevenue),
        originalProfit: toNullableNumber(item?.originalProfit),
        originalUnit:
          typeof item?.originalUnit === 'string' ? item.originalUnit : null,
        unreliable: Boolean(item?.unreliable),
        source:
          item?.source && typeof item.source === 'object'
            ? {
                id: item.source.id ? String(item.source.id) : null,
                label: String(item.source.label || ''),
              }
            : null,
        events: Array.isArray(item?.events)
          ? item.events.map((ev) => String(ev))
          : [],
      }))
    : [];

  const issues = Array.isArray(data.issues)
    ? data.issues.map((issue) => ({
        year: toNullableNumber(issue?.year),
        title: typeof issue?.title === 'string' ? issue.title : 'Untitled Issue',
        detail: typeof issue?.detail === 'string' ? issue.detail : '',
        handling: typeof issue?.handling === 'string' ? issue.handling : '',
        originalValue:
          typeof issue?.originalValue === 'string' ? issue.originalValue : null,
        usedValue:
          typeof issue?.usedValue === 'string' ? issue.usedValue : null,
      }))
    : [];

  const notes = Array.isArray(data.notes)
    ? data.notes.map((n) => ({
        year: toNullableNumber(n?.year),
        title: typeof n?.title === 'string' ? n.title : 'Note',
        detail: typeof n?.detail === 'string' ? n.detail : '',
      }))
    : [];

  return {
    isSnapshot,
    company: { name: companyName, cin, status },
    summary,
    years,
    issues,
    notes,
    rawFilings: Array.isArray(data.rawFilings) ? data.rawFilings : [],
  };
}

async function requestJson(path, options = {}, timeoutMs = ANALYZE_TIMEOUT_MS) {
  const url = `${API_BASE_URL}${path}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  let response;

  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      signal: controller.signal,
      ...options,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error(
        'The server took too long to respond. Please try again in a moment.'
      );
    }
    throw new Error(
      'Could not reach the backend server. Check that the API is running and try again.'
    );
  } finally {
    clearTimeout(timeoutId);
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';

  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      throw new Error(
        `The server returned unreadable JSON (HTTP ${response.status}).`
      );
    }
  } else {
    const text = await response.text();
    if (!response.ok) {
      if (response.status >= 500) {
        throw new Error(
          'Could not reach the backend server. Please check that the API is running and try again.'
        );
      }
      throw new Error(
        text?.trim() ||
          `Server request failed (HTTP ${response.status}). Please try again.`
      );
    }
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      throw new Error('Expected JSON from the server, but received plain text.');
    }
  }

  if (!response.ok) {
    const serverMessage =
      payload?.error ||
      payload?.message ||
      (response.status >= 500
        ? 'Could not reach the backend server. Please check that the API is running and try again.'
        : `Server returned HTTP ${response.status}.`);
    throw new Error(serverMessage);
  }

  return payload;
}

/**
 * Fetches the sample company story from GET {VITE_API_URL}/api/story.
 * If the request fails or takes over 4 seconds, returns src/data/story.snapshot.json
 * marked with isSnapshot: true ("saved copy").
 */
export async function getStory() {
  try {
    const data = await requestJson(
      '/api/story',
      { method: 'GET' },
      STORY_TIMEOUT_MS
    );
    return normalizeStory(data, { isSnapshot: false });
  } catch {
    return normalizeStory(storySnapshot, { isSnapshot: true });
  }
}

/**
 * Sends uploaded/pasted JSON to POST {VITE_API_URL}/api/analyze.
 */
export async function analyzeFile(json) {
  if (json === null || json === undefined || json === '') {
    throw new Error(
      'No JSON provided. Upload a .json file or paste a filings JSON object.'
    );
  }

  let parsed = json;
  if (typeof json === 'string') {
    if (!json.trim()) {
      throw new Error(
        'The input is empty. Paste or upload a valid JSON object with "company" and "filings".'
      );
    }
    try {
      parsed = JSON.parse(json);
    } catch {
      throw new Error(
        'Invalid JSON syntax. Check for missing quotes, commas, or brackets and try again.'
      );
    }
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(
      'Wrong JSON shape: the root value must be an object like { "company": "...", "filings": [...] }.'
    );
  }

  const data = await requestJson('/api/analyze', {
    method: 'POST',
    body: JSON.stringify(parsed),
  });

  return normalizeStory(data, { isSnapshot: false });
}

/**
 * Asks a question about the current company (or uploaded filings payload) via POST /api/ask.
 * Returns { answer, mode }.
 */
export async function askCompany(question, payload = null, lang = 'en') {
  const trimmed = typeof question === 'string' ? question.trim() : '';
  if (!trimmed) {
    throw new Error('Please type a question first.');
  }
  if (trimmed.length > 500) {
    throw new Error('Question is too long (maximum 500 characters).');
  }

  const body = payload
    ? { question: trimmed, payload, lang }
    : { question: trimmed, lang };
  const data = await requestJson('/api/ask', {
    method: 'POST',
    body: JSON.stringify(body),
  });

  return {
    answer: typeof data?.answer === 'string' ? data.answer : 'No answer returned.',
    mode: data?.mode === 'ai' ? 'ai' : 'basic',
  };
}
