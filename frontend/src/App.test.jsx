import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
import { analyzeFile, getStory, SAMPLE_STORY } from './api/client';
import SummaryCards from './components/SummaryCards';
import Timeline from './components/Timeline';
import UploadBox from './components/UploadBox';
import App from './App';

describe('api/client.js (with VITE_USE_MOCK=false)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it('fetches relative /api/story when VITE_USE_MOCK is false', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'false');
    vi.resetModules();
    const { getStory: liveGetStory, USE_MOCK: liveUseMock } = await import('./api/client');

    expect(liveUseMock).toBe(false);
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => SAMPLE_STORY,
    });

    const story = await liveGetStory();
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/story',
      expect.objectContaining({ method: 'GET' })
    );
    expect(story.company.name).toContain('Northstar Components Ltd.');
    expect(story.years.find((y) => y.year === 2022)?.profit).toBeNull();
  });

  it('never silently falls back to sample data when API fails', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'false');
    vi.resetModules();
    const { getStory: liveGetStory } = await import('./api/client');

    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('ECONNREFUSED'));
    await expect(liveGetStory()).rejects.toThrow(/Unable to reach the server/i);
  });

  it('rejects empty input in analyzeFile()', async () => {
    await expect(analyzeFile('')).rejects.toThrow(/No file data provided/i);
    await expect(analyzeFile(null)).rejects.toThrow(/No file data provided/i);
  });

  it('rejects wrong / malformed JSON in analyzeFile()', async () => {
    await expect(analyzeFile('{bad json')).rejects.toThrow(/Invalid JSON file/i);
    await expect(analyzeFile([1, 2, 3])).rejects.toThrow(/root JSON value must be an object/i);
  });

  it('posts very long valid JSON input to relative /api/analyze', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'false');
    vi.resetModules();
    const { analyzeFile: liveAnalyzeFile } = await import('./api/client');

    const longYears = Array.from({ length: 12 }, (_, i) => ({
      year: 2012 + i,
      revenue: 100 + i * 10,
      profit: i % 3 === 0 ? null : 10 + i,
      events: Array.from({ length: 8 }, (__, j) => `Milestone ${j + 1} in ${2012 + i}`),
    }));
    const payload = {
      company: { name: 'Long History Corp' },
      summary: 'Twelve years of steady filings.',
      years: longYears,
      issues: [],
    };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => payload,
    });

    const result = await liveAnalyzeFile(payload);
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/analyze',
      expect.objectContaining({ method: 'POST' })
    );
    expect(result.years).toHaveLength(12);
    expect(result.years[0].profit).toBeNull();
  });
});

describe('SummaryCards & Timeline', () => {
  it('renders "Not available" for null profit instead of 0', () => {
    render(
      <SummaryCards
        years={[
          { year: 2022, revenue: 500000, profit: 100000, events: [] },
          { year: 2023, revenue: 600000, profit: null, events: [] },
        ]}
        issues={[]}
      />
    );
    expect(screen.getByText('Not available')).toBeInTheDocument();
  });

  it('collapses long year and event lists with "Show more"', () => {
    const manyYears = Array.from({ length: 6 }, (_, i) => ({
      year: 2018 + i,
      revenue: 100,
      profit: 20,
      events: ['Event 1', 'Event 2', 'Event 3', 'Event 4', 'Event 5'],
    }));
    render(<Timeline years={manyYears} />);
    expect(screen.getAllByText(/Show more/i).length).toBeGreaterThan(0);
    expect(screen.queryByText('2023')).not.toBeInTheDocument();
  });
});

describe('UploadBox validation', () => {
  function makeFile(content, name = 'test.json', type = 'application/json') {
    const file = new File([content], name, { type });
    file.text = async () => (typeof content === 'string' ? content : '');
    return file;
  }

  it('shows clear error for empty file', async () => {
    render(<UploadBox onAnalyze={vi.fn()} />);
    const input = screen.getByLabelText(/Choose JSON file/i);
    const emptyFile = makeFile('', 'empty.json');
    Object.defineProperty(emptyFile, 'size', { value: 0 });
    fireEvent.change(input, { target: { files: [emptyFile] } });
    expect(await screen.findByRole('alert')).toHaveTextContent(/empty/i);
  });

  it('shows clear error for wrong file type and malformed JSON', async () => {
    render(<UploadBox onAnalyze={vi.fn()} />);
    const input = screen.getByLabelText(/Choose JSON file/i);

    const wrongType = makeFile('hello', 'notes.txt', 'text/plain');
    fireEvent.change(input, { target: { files: [wrongType] } });
    expect(await screen.findByRole('alert')).toHaveTextContent(/Wrong file type/i);

    const badJson = makeFile('{not-json', 'broken.json');
    fireEvent.change(input, { target: { files: [badJson] } });
    expect(await screen.findByRole('alert')).toHaveTextContent(/Invalid JSON file/i);
  });

  it('shows clear error for very large file (> 1 MB)', async () => {
    render(<UploadBox onAnalyze={vi.fn()} />);
    const input = screen.getByLabelText(/Choose JSON file/i);
    const bigFile = makeFile('{}', 'big.json');
    Object.defineProperty(bigFile, 'size', { value: 1024 * 1024 + 512 });
    fireEvent.change(input, { target: { files: [bigFile] } });
    expect(await screen.findByRole('alert')).toHaveTextContent(/too large/i);
  });
});

describe('App routing', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps "/" public, shows "Server is waking up" while loading, and renders story page', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => SAMPLE_STORY,
    });
    render(<App />);
    expect(screen.getByText(/Server is waking up/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Northstar Components Ltd\./i })
      ).toBeInTheDocument();
    });
  });

  it('shows Retry button when API is down', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'false');
    vi.resetModules();
    const { default: LiveApp } = await import('./App');
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network down'));
    render(<LiveApp />);
    expect(
      await screen.findByRole('button', { name: /Retry/i })
    ).toBeInTheDocument();
  });

  it('renders LoginPage with "Demo only" at "/login"', () => {
    window.history.pushState({}, '', '/login');
    render(<App />);
    expect(screen.getByText('Demo only')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Continue without signing in/i })).toHaveAttribute('href', '/');
  });
});
