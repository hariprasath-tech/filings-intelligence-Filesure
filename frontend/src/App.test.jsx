import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

import { analyzeFile, getStory } from './api/client';
import AskChat from './components/AskChat';
import CompareYears from './components/CompareYears';
import ExplorePanel from './components/ExplorePanel';
import FinancialChart, { formatAxisTick } from './components/FinancialChart';
import IssueList from './components/IssueList';
import OverviewCards from './components/OverviewCards';
import RawVsStory from './components/RawVsStory';
import SearchModal from './components/SearchModal';
import SettingsPanel from './components/SettingsPanel';
import Timeline from './components/Timeline';
import UploadBox from './components/UploadBox';
import { DICTIONARIES } from './i18n';
import App from './App';

const LIVE_STORY = {
  company: { name: 'Tarangini Packaging Private Limited' },
  summary:
    'In 2024-25, Tarangini Packaging Private Limited reported 1124.6 lakhs in revenue and was profitable (102.3 lakhs profit).',
  years: [
    {
      year: 2016,
      financialYear: '2016-17',
      revenue: 18.4,
      profit: -3.1,
      unit: 'lakhs',
      originalRevenue: 1840000,
      originalProfit: -310000,
      originalUnit: 'rupees',
      unreliable: false,
      source: { id: 'S1014', label: 'Accounts filed 28 Oct 2017' },
      events: ['Company started with Meera Joshi and Arvind Rao — filed 11 Jul 2016.'],
    },
    {
      year: 2020,
      financialYear: '2020-21',
      revenue: null,
      profit: null,
      unit: 'lakhs',
      unreliable: false,
      source: null,
      events: ['Farah Khan joined the board — filed 2 Dec 2020.'],
    },
    {
      year: 2024,
      financialYear: '2024-25',
      revenue: 1124.6,
      profit: 102.3,
      unit: 'lakhs',
      unreliable: false,
      source: { id: 'S1266', label: 'Accounts filed 30 Oct 2025' },
      events: ['Accounts filed 30 Oct 2025: revenue 1124.6 lakhs, profit 102.3 lakhs.'],
    },
  ],
  issues: [
    {
      year: 2020,
      title: 'Missing accounts for 2020-21',
      detail: 'No Accounts filing was found for financial year 2020-21.',
      handling: 'Shown as "Not available" with a gap on the chart rather than 0.',
    },
  ],
};

describe('api/client.js', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches GET /api/story when API succeeds', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => LIVE_STORY,
    });

    const story = await getStory();
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/story',
      expect.objectContaining({ method: 'GET' })
    );
    expect(story.isSnapshot).toBe(false);
    expect(story.company.cin).toBe('Not available');
  });

  it('falls back to story.snapshot.json with isSnapshot=true when GET fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network down'));
    const story = await getStory();
    expect(story.isSnapshot).toBe(true);
    expect(story.company.name).toBe('Tarangini Packaging Private Limited');
  });

  it('gives clear errors for empty, invalid JSON, wrong shape, and API down in analyzeFile()', async () => {
    await expect(analyzeFile('')).rejects.toThrow(/No JSON provided/i);
    await expect(analyzeFile('   ')).rejects.toThrow(/input is empty/i);
    await expect(analyzeFile('{bad')).rejects.toThrow(/Invalid JSON syntax/i);
    await expect(analyzeFile([])).rejects.toThrow(/Wrong JSON shape/i);

    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('ECONNREFUSED'));
    await expect(analyzeFile({ company: 'Test', filings: [] })).rejects.toThrow(
      /Could not reach the backend server/i
    );

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 500,
      headers: new Headers({ 'content-type': 'text/plain' }),
      text: async () => '',
    });
    await expect(analyzeFile({ company: 'Test', filings: [] })).rejects.toThrow(
      /Could not reach the backend server/i
    );
  });
});

describe('States & edge cases', () => {
  it('handles only one year, very long names, and very large/negative amounts', () => {
    const longName = 'A'.repeat(120) + ' Private Limited';
    render(
      <div>
        <h1>{longName}</h1>
        <FinancialChart
          years={[
            {
              year: 2024,
              financialYear: '2024-25',
              revenue: 999999.5,
              profit: -45000.25,
              unit: 'lakhs',
            },
          ]}
        />
      </div>
    );
    expect(screen.getByText(longName)).toBeInTheDocument();
    expect(formatAxisTick(-400)).toBe('-₹400L');

    fireEvent.click(screen.getByRole('button', { name: 'Table' }));
    expect(screen.getByText(/₹10,000 crore/i)).toBeInTheDocument();
    expect(screen.getByText(/-₹450 crore \(Loss\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Revenue' }));
    expect(screen.queryByText(/-₹450 crore \(Loss\)/i)).not.toBeInTheDocument();
  });

  it('FinancialChart labels 2020-21 "No accounts filed" and 2023-24 "Unreliable" across Bar, Line, Area, and Table', () => {
    render(<FinancialChart years={LIVE_STORY.years.concat([{
      year: 2023,
      financialYear: '2023-24',
      revenue: 8.91,
      profit: 0.77,
      unit: 'lakhs',
      unreliable: true,
    }])} />);

    expect(screen.getByText(/2020-21: No accounts filed/i)).toBeInTheDocument();
    expect(screen.getByText(/2023-24: Unreliable/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Line' }));
    expect(screen.getByRole('button', { name: 'Line' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Area' }));
    expect(screen.getByRole('button', { name: 'Area' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Table' }));
    expect(screen.getByRole('cell', { name: 'No accounts filed' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Unreliable' })).toBeInTheDocument();
  });

  it('handles 30+ years in Timeline newest first and expands source filings', () => {
    const thirtyTwoYears = Array.from({ length: 32 }, (_, idx) => ({
      year: 1994 + idx,
      financialYear: `${1994 + idx}-${String(1995 + idx).slice(-2)}`,
      revenue: 10 + idx,
      profit: 2 + idx,
      source: { id: `S${idx}`, label: `Accounts filed 14 Mar ${1995 + idx}` },
      events: [`Accounts filed 14 Mar ${1995 + idx}`],
    }));

    render(<Timeline years={thirtyTwoYears} />);
    const headings = screen.getAllByRole('heading', { level: 3 });
    expect(headings[0]).toHaveTextContent('2025-26');
    expect(screen.getByRole('button', { name: /Show all 32 years/i })).toBeInTheDocument();

    const expandBtn = screen.getAllByRole('button', { name: /Show source filings/i })[0];
    fireEvent.click(expandBtn);
    expect(expandBtn).toHaveAttribute('aria-expanded', 'true');
    const firstYearLi = document.getElementById('year-2025');
    expect(firstYearLi).toHaveTextContent(/Primary accounts filing:/i);
  });

  it('shows latest reliable year on every OverviewCard and never compares against unreliable 2023-24', () => {
    render(
      <OverviewCards
        years={[
          {
            year: 2023,
            financialYear: '2023-24',
            revenue: 8.91,
            profit: 0.77,
            unit: 'lakhs',
            unreliable: true,
          },
          {
            year: 2024,
            financialYear: '2024-25',
            revenue: 1124.6,
            profit: 102.3,
            unit: 'lakhs',
            unreliable: false,
            source: { id: 'S1266', label: 'Accounts filed 30 Oct 2025' },
          },
        ]}
        issues={LIVE_STORY.issues}
      />
    );

    expect(screen.getByText(/Latest reliable revenue · 2024-25/i)).toBeInTheDocument();
    expect(screen.getByText(/Latest reliable profit · 2024-25/i)).toBeInTheDocument();
    expect(screen.getByText(/Data problems · Through 2024-25/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Not compared with 2023-24 \(unreliable\)/i)).toHaveLength(2);
    expect(screen.getByText(/Company health: Profitable in 2024-25/i)).toBeInTheDocument();
    expect(screen.getByText(/Source year: 2024-25/i)).toBeInTheDocument();
  });

  it('refuses to calculate change using missing (2020-21) or unreliable (2023-24) years in CompareYears', () => {
    render(
      <CompareYears
        years={[
          { year: 2016, financialYear: '2016-17', revenue: 18.4, profit: -3.1, unit: 'lakhs', unreliable: false },
          { year: 2020, financialYear: '2020-21', revenue: null, profit: null, unit: 'lakhs', unreliable: false },
          { year: 2023, financialYear: '2023-24', revenue: 8.91, profit: 0.77, unit: 'lakhs', unreliable: true },
          { year: 2024, financialYear: '2024-25', revenue: 1124.6, profit: 102.3, unit: 'lakhs', unreliable: false },
        ]}
      />
    );

    const toSelect = screen.getByLabelText(/To year/i);
    fireEvent.change(toSelect, { target: { value: '2023' } });
    expect(screen.getByText(/Revenue change not calculated because 2023-24 is marked unreliable/i)).toBeInTheDocument();

    fireEvent.change(toSelect, { target: { value: '2020' } });
    expect(screen.getByText(/Revenue change not calculated because 2020-21 has no accounts figure/i)).toBeInTheDocument();
  });

  it('shows clear message when Timeline search has no results', () => {
    render(<Timeline years={LIVE_STORY.years} />);
    fireEvent.change(screen.getByLabelText(/Search events, directors/i), {
      target: { value: 'zzznonexistent' },
    });
    expect(screen.getByText(/No timeline entries match your search or filter/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Clear search and filters/i }));
    expect(screen.getByText('2024-25')).toBeInTheDocument();
  });

  it('links problems to the year they affect and renders contextual notes', () => {
    render(
      <IssueList
        issues={LIVE_STORY.issues}
        notes={[
          {
            year: 2017,
            title: 'Revenue jump in 2017-18 follows partial first year',
            detail: '2017-18 follows a first year that started on 11 Jul 2016.',
          },
        ]}
      />
    );
    expect(screen.getByRole('link', { name: /Jump to 2020-21/i })).toHaveAttribute(
      'href',
      '#year-2020'
    );
    expect(screen.getByText(/Notes \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Revenue jump in 2017-18 follows partial first year/i)).toBeInTheDocument();
  });

  it('validates empty, wrong, malformed, and >1MB files and pasted JSON in UploadBox', async () => {
    render(<UploadBox onAnalyze={vi.fn()} />);

    // Empty paste
    fireEvent.click(screen.getByRole('button', { name: /Analyze pasted JSON/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/empty/i);

    // Invalid pasted JSON
    fireEvent.change(screen.getByLabelText(/Or paste filings JSON/i), {
      target: { value: '{not json' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Analyze pasted JSON/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Invalid JSON syntax/i);

    // Wrong file type & oversized file
    const input = screen.getByLabelText(/Upload JSON file/i);
    const wrongType = new File(['hi'], 'notes.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [wrongType] } });
    expect(await screen.findByRole('alert')).toHaveTextContent(/Wrong file type/i);

    const bigFile = new File(['{}'], 'big.json', { type: 'application/json' });
    Object.defineProperty(bigFile, 'size', { value: 1024 * 1024 + 512 });
    fireEvent.change(input, { target: { files: [bigFile] } });
    expect(await screen.findByRole('alert')).toHaveTextContent(/too large/i);
  });
});

describe('App integration', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows "Saved copy" badge when live API fails and falls back to snapshot', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('API down'));
    render(<App />);
    expect(screen.getByText(/Loading company story/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Tarangini Packaging Private Limited/i })
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/Saved copy/i)).toBeInTheDocument();
    expect(screen.getAllByText(/CIN:/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Status:/i)).toBeInTheDocument();

    const topNav = screen.getByRole('navigation', { name: /Dashboard sections/i });
    expect(topNav).toBeInTheDocument();
    expect(topNav).toHaveTextContent(/Overview/i);
    expect(topNav).toHaveTextContent(/Settings/i);
    expect(screen.getByRole('link', { name: /See the problems/i })).toHaveAttribute('href', '#problems');
    expect(screen.getByRole('button', { name: /Tools/i })).toBeInTheDocument();
    expect(screen.getByText('Built by Hari Prasath as a take-home project.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'GitHub repository' })).toHaveAttribute(
      'href',
      'https://github.com/hariprasath-tech/filings-intelligence-Filesure'
    );
    expect(screen.getByRole('link', { name: 'Visit filesure.in' })).toHaveAttribute(
      'href',
      'https://www.filesure.in'
    );
    expect(screen.getByText('Illustration')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Directors & Loans/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Settings/i })).toBeInTheDocument();
  });

  it('AskChat sends suggested question with payload, shows basic mode label, and offers Retry on failure', async () => {
    const customPayload = { company: 'Test Co', filings: [] };
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({
          answer: 'In 2024-25, revenue was 1124.6 lakhs.',
          mode: 'basic',
        }),
      });

    render(<AskChat companyName="Test Co" uploadedPayload={customPayload} />);
    fireEvent.click(screen.getByRole('button', { name: /Ask about this company/i }));
    fireEvent.click(screen.getByRole('button', { name: /How is the company doing\?/i }));

    expect(await screen.findByRole('button', { name: /Retry/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));

    expect(await screen.findByText(/In 2024-25, revenue was 1124\.6 lakhs\./i)).toBeInTheDocument();
    expect(screen.getByText(/basic mode/i)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/ask',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          question: 'How is the company doing?',
          payload: customPayload,
          lang: 'en',
        }),
      })
    );
  });

  it('RawVsStory renders actual raw records from rawFilings without hardcoding', () => {
    const raw = [
      { id: 'S1081', form: 'Accounts', filed: '29/10/2019', financial_year: '2018-19', unit: 'lakhs', revenue: 214.7, profit: 18.2 },
      { id: 'S1239', form: 'Accounts', filed: '2024-10-30', financial_year: '2023-24', unit: 'lakhs', revenue: 8.91, profit: 0.77 },
    ];
    const { container } = render(
      <RawVsStory rawFilings={raw} years={LIVE_STORY.years} issues={LIVE_STORY.issues} />
    );
    expect(screen.getByText(/Raw filings vs the story/i)).toBeInTheDocument();
    expect(screen.getByText(/29\/10\/2019/)).toBeInTheDocument();

    const preBlocks = Array.from(container.querySelectorAll('pre'));
    const pre2023 = preBlocks.find((el) => el.textContent.includes('S1239'));
    expect(pre2023).toBeTruthy();
    expect(pre2023.textContent).toContain('"revenue": 8.91');
    expect(pre2023.textContent).toContain('"unit": "lakhs"');
  });

  it('SearchModal filters results, shows no results message, and closes on Escape', () => {
    const onClose = vi.fn();
    render(
      <SearchModal
        open={true}
        onClose={onClose}
        years={LIVE_STORY.years}
        issues={LIVE_STORY.issues}
      />
    );
    const input = screen.getByLabelText(/Search years, events, and problems/i);
    fireEvent.change(input, { target: { value: 'zzznonexistent' } });
    expect(screen.getByText(/No results found/i)).toBeInTheDocument();

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('AskChat hides mic & speaker when unsupported and handles denied mic permission when supported', async () => {
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;

    const { unmount } = render(<AskChat companyName="Test Co" />);
    fireEvent.click(screen.getByRole('button', { name: /Ask about this company/i }));
    expect(screen.queryByRole('button', { name: /Listening/i })).not.toBeInTheDocument();
    unmount();

    // Mock SpeechRecognition throwing not-allowed
    window.SpeechRecognition = class MockRecognition {
      start() {
        this.onerror?.({ error: 'not-allowed' });
      }
      stop() {}
    };
    render(<AskChat companyName="Test Co" />);
    fireEvent.click(screen.getByRole('button', { name: /Ask about this company/i }));
    fireEvent.click(screen.getByRole('button', { name: /Listening/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Microphone permission was denied/i);

    delete window.SpeechRecognition;
  });

  it('ExplorePanel switches tabs with keyboard and reveals numbered dot explanations', () => {
    render(
      <ExplorePanel
        story={{
          ...LIVE_STORY,
          years: LIVE_STORY.years.concat([
            {
              year: 2023,
              financialYear: '2023-24',
              revenue: 8.91,
              profit: 0.77,
              unit: 'lakhs',
              unreliable: true,
              events: [],
            },
          ]),
          rawFilings: [{ id: 'S1' }, { id: 'S2' }],
        }}
      />
    );

    const overviewTab = screen.getByRole('tab', { name: 'Overview' });
    fireEvent.keyDown(overviewTab, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'Financials' })).toHaveAttribute('aria-selected', 'true');

    const dot1 = screen.getByRole('button', { name: /Note 1: 2023-24 unreliable/i });
    fireEvent.click(dot1);
    expect(screen.getByRole('note')).toHaveTextContent(/8\.91 lakhs vs 638 lakhs/i);
  });

  it('i18n dictionaries have every English key in Tamil and Hindi', () => {
    const enKeys = Object.keys(DICTIONARIES.en);
    expect(enKeys.length).toBeGreaterThan(50);

    for (const lang of ['ta', 'hi']) {
      const dict = DICTIONARIES[lang];
      const missing = enKeys.filter(
        (key) => typeof dict[key] !== 'string' || dict[key].trim() === ''
      );
      expect(missing, `Missing or empty keys in ${lang}`).toEqual([]);
    }
  });

  it('SettingsPanel switches language, theme, and text size and App updates html attributes', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network down'));

    render(<App />);
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Tarangini Packaging Private Limited/i })
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'தமிழ்' }));
    expect(document.documentElement.lang).toBe('ta');
    expect(window.localStorage.getItem('filesure.lang')).toBe('ta');

    fireEvent.click(screen.getByRole('button', { name: DICTIONARIES.ta['settings.themeDark'] }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem('filesure.theme')).toBe('dark');

    fireEvent.click(screen.getByRole('button', { name: DICTIONARIES.ta['settings.sizeLarge'] }));
    expect(document.documentElement.dataset.textSize).toBe('large');
    expect(window.localStorage.getItem('filesure.textSize')).toBe('large');

    // Reset back to English/light/normal for isolation
    fireEvent.click(screen.getByRole('button', { name: 'English' }));
    fireEvent.click(screen.getByRole('button', { name: 'Light' }));
    fireEvent.click(screen.getByRole('button', { name: 'Standard' }));
  });

  it('AskChat hides speaker button when no voice exists for chosen language and shows it when available', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        answer: 'பதில் கிடைத்தது.',
        mode: 'basic',
      }),
    });

    const origSpeech = window.speechSynthesis;
    const origUtterance = window.SpeechSynthesisUtterance;
    window.SpeechSynthesisUtterance = function MockUtterance() {};

    // Case 1: Only en-IN voice available -> hidden when lang="ta"
    window.speechSynthesis = {
      getVoices: () => [{ lang: 'en-IN', name: 'English India' }],
      cancel: vi.fn(),
      speak: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };

    const { unmount } = render(<AskChat companyName="Test Co" lang="ta" />);
    fireEvent.click(screen.getByRole('button', { name: DICTIONARIES.ta['chat.button'] }));
    fireEvent.click(screen.getByRole('button', { name: DICTIONARIES.ta['chat.q1'] }));
    expect(await screen.findByText('பதில் கிடைத்தது.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: DICTIONARIES.ta['chat.listen'] })).not.toBeInTheDocument();
    unmount();

    // Case 2: ta-IN voice available -> shown when lang="ta"
    window.speechSynthesis.getVoices = () => [{ lang: 'ta-IN', name: 'Tamil India' }];
    render(<AskChat companyName="Test Co" lang="ta" />);
    fireEvent.click(screen.getByRole('button', { name: DICTIONARIES.ta['chat.button'] }));
    fireEvent.click(screen.getByRole('button', { name: DICTIONARIES.ta['chat.q1'] }));
    expect(await screen.findByText('பதில் கிடைத்தது.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: DICTIONARIES.ta['chat.listen'] })).toBeInTheDocument();

    window.speechSynthesis = origSpeech;
    window.SpeechSynthesisUtterance = origUtterance;
  });
});
