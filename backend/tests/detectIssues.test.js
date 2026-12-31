import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildStory } from '../src/services/buildStory.js';
import { detectIssues, detectNotes } from '../src/services/detectIssues.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const filingsJson = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../data/filings.json'), 'utf8')
);

describe('detectIssues & buildStory on data/filings.json', () => {
  it('detects all 7 approved data problems and 2 contextual notes in filings.json', () => {
    const issues = detectIssues(filingsJson);
    const notes = detectNotes(filingsJson);
    const titles = issues.map((i) => i.title);

    expect(issues).toHaveLength(7);
    expect(titles.some((t) => /Non-standard date format/i.test(t))).toBe(true);
    expect(titles.some((t) => /Duplicate filing ID \(S1081\)/i.test(t))).toBe(true);
    expect(titles.some((t) => /Mixed monetary units/i.test(t))).toBe(true);
    expect(titles.some((t) => /Revised accounts filed for 2021-22/i.test(t))).toBe(true);
    expect(titles.some((t) => /Missing accounts for 2020-21/i.test(t))).toBe(true);

    const loanIssue = issues.find((i) => /Loan repayment dated before loan registration/i.test(i.title));
    expect(loanIssue).toBeTruthy();
    expect(loanIssue.detail).toMatch(/S1190.*may be wrong/i);

    const drop2023 = issues.find((i) => /Unusual revenue drop in 2023-24/i.test(i.title));
    expect(drop2023).toBeTruthy();
    expect(drop2023.detail).toMatch(/side effect, 2024-25/i);
    expect(titles.some((t) => /2024-25/i.test(t))).toBe(false);

    expect(notes).toHaveLength(2);
    expect(notes.some((n) => /2017-18/i.test(n.title) && /Jul 2016/i.test(n.detail))).toBe(true);
    expect(notes.some((n) => /2016-17, 2017-18, 2022-23/i.test(n.detail))).toBe(true);
  });

  it('builds years sorted oldest first, uses revised 2021-22, and sets missing 2020 to null', () => {
    const story = buildStory(filingsJson);

    expect(story.company).toEqual({ name: 'Tarangini Packaging Private Limited' });
    expect(story.years[0].year).toBe(2016);
    expect(story.years[story.years.length - 1].year).toBe(2024);

    // 2016-17 converted from rupees (1840000 / -310000) to lakhs
    const y2016 = story.years.find((y) => y.year === 2016);
    expect(y2016.revenue).toBe(18.4);
    expect(y2016.profit).toBe(-3.1);

    // 2020-21 missing -> null (never 0)
    const y2020 = story.years.find((y) => y.year === 2020);
    expect(y2020.revenue).toBeNull();
    expect(y2020.profit).toBeNull();

    // 2021-22 revised filing S1171 (412.9 / 29.8)
    const y2021 = story.years.find((y) => y.year === 2021);
    expect(y2021.revenue).toBe(412.9);
    expect(y2021.profit).toBe(29.8);

    // 2022-23 converted from crores (6.38 / 0.54) to lakhs
    const y2022 = story.years.find((y) => y.year === 2022);
    expect(y2022.revenue).toBe(638);
    expect(y2022.profit).toBe(54);
  });

  it('returns zero issues for clean data', () => {
    const clean = {
      company: 'Clean Co Ltd',
      filings: [
        {
          id: 'C1',
          form: 'Accounts',
          filed: '2023-10-10',
          financial_year: '2022-23',
          unit: 'lakhs',
          revenue: 100,
          profit: 15,
        },
        {
          id: 'C2',
          form: 'Accounts',
          filed: '2024-10-10',
          financial_year: '2023-24',
          unit: 'lakhs',
          revenue: 120,
          profit: 20,
        },
      ],
    };

    expect(detectIssues(clean)).toEqual([]);
    const story = buildStory(clean);
    expect(story.issues).toEqual([]);
    expect(story.years).toHaveLength(2);
  });
});
