/**
 * API client for "A company's story".
 *
 * Toggle USE_MOCK to switch between clearly labelled local sample data
 * and the backend HTTP API.
 */

export const USE_MOCK =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_USE_MOCK === 'true';

const API_BASE_URL = (
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) ||
  ''
)
  .trim()
  .replace(/\/+$/, '');

const REQUEST_TIMEOUT_MS = 65000;

/**
 * Clearly labelled sample data used when USE_MOCK is true.
 * Missing numeric values are explicitly represented as null.
 */
export const SAMPLE_STORY = {
  company: {
    name: 'Northstar Components Ltd. (Sample Data)',
  },
  summary:
    'Sample dataset: Northstar Components Ltd. grew steadily from 2020 to 2023, navigated a 2021 supply-chain disruption, and recorded an incomplete profit disclosure in 2022.',
  years: [
    {
      year: 2020,
      revenue: 42.5,
      profit: 5.1,
      events: ['Expanded automated assembly line', 'Signed 3-year OEM supply contract'],
    },
    {
      year: 2021,
      revenue: 48.0,
      profit: 3.4,
      events: ['Semiconductor shortage delayed Q3 shipments'],
    },
    {
      year: 2022,
      revenue: 56.2,
      profit: null,
      events: ['Opened second distribution hub', 'Profit figure not disclosed in filing'],
    },
    {
      year: 2023,
      revenue: 64.8,
      profit: 7.9,
      events: ['Renegotiated supplier terms', 'Launched energy-efficient product line'],
    },
  ],
  issues: [
    {
      year: 2021,
      title: 'Component supply bottleneck',
      detail: 'Lead times for microcontroller units doubled, compressing gross margins.',
      handling: 'Dual-sourced critical parts and increased safety stock by 30%.',
    },
    {
      year: 2022,
      title: 'Missing profit figure in annual filing',
      detail: 'Net profit was omitted from the restated summary table (represented as null).',
      handling: 'Flagged for auditor follow-up and excluded from margin trend calculations.',
    },
  ],
};

/**
 * Converts missing or non-numeric values to null.
 */
function toNullableNumber(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

/**
 * Normalizes any story payload into the canonical shape:
 * { company: { name }, summary, years: [{ year, revenue, profit, events }], issues: [{ year, title, detail, handling }] }
 */
function normalizeStory(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Invalid story data: expected a JSON object.');
  }

  const companyName =
    typeof data.company?.name === 'string' && data.company.name.trim()
      ? data.company.name.trim()
      : 'Unknown Company';

  const summary =
    typeof data.summary === 'string' ? data.summary : '';

  const years = Array.isArray(data.years)
    ? data.years.map((item) => ({
        year: toNullableNumber(item?.year),
        revenue: toNullableNumber(item?.revenue),
        profit: toNullableNumber(item?.profit),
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
      }))
    : [];

  return {
    company: { name: companyName },
    summary,
    years,
    issues,
  };
}

/**
 * Performs a JSON HTTP request and throws clear, user-facing error messages.
 */
async function requestJson(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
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
        `Request timed out (${url}). The server may still be waking up — please retry.`
      );
    }
    throw new Error(
      `Unable to reach the server (${url}). Please check your connection or backend status.`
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
        `Server returned malformed JSON (HTTP ${response.status}).`
      );
    }
  } else {
    const text = await response.text();
    if (!response.ok) {
      throw new Error(
        text?.trim() || `Request failed with HTTP ${response.status} ${response.statusText}.`
      );
    }
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      throw new Error(`Expected JSON from server, but received non-JSON response.`);
    }
  }

  if (!response.ok) {
    const serverMessage =
      payload?.error || payload?.message || `HTTP ${response.status} ${response.statusText}`;
    throw new Error(`Request failed: ${serverMessage}`);
  }

  return payload;
}

/**
 * Fetches the company's story.
 * Returns normalized data matching:
 * { company: { name }, summary, years: [{ year, revenue, profit, events }], issues: [{ year, title, detail, handling }] }
 */
export async function getStory() {
  if (USE_MOCK) {
    return normalizeStory(structuredClone(SAMPLE_STORY));
  }

  const data = await requestJson('/api/story', { method: 'GET' });
  return normalizeStory(data);
}

/**
 * Analyzes an uploaded filing JSON object (or JSON string) and returns the company story.
 * @param {object|string} json - Parsed JSON object or raw JSON string to analyze.
 */
export async function analyzeFile(json) {
  if (json === null || json === undefined || json === '') {
    throw new Error('No file data provided. Please select a valid JSON file.');
  }

  let parsed = json;
  if (typeof json === 'string') {
    try {
      parsed = JSON.parse(json);
    } catch {
      throw new Error('Invalid JSON file: could not parse file contents.');
    }
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Invalid filing format: root JSON value must be an object.');
  }

  if (USE_MOCK) {
    const hasStoryFields =
      parsed.company || Array.isArray(parsed.years) || Array.isArray(parsed.issues);

    if (!hasStoryFields) {
      throw new Error(
        'Uploaded JSON is missing expected fields (e.g. "company", "years", or "issues").'
      );
    }

    return normalizeStory({
      ...parsed,
      company: {
        name: parsed.company?.name
          ? `${parsed.company.name} (Mock Analysis)`
          : 'Uploaded Company (Mock Analysis)',
      },
      summary:
        parsed.summary ||
        'Mock analysis generated locally from the uploaded JSON file.',
    });
  }

  const data = await requestJson('/api/analyze', {
    method: 'POST',
    body: JSON.stringify(parsed),
  });

  return normalizeStory(data);
}
