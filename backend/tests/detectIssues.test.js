import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildStory } from '../src/services/buildStory.js';
import { detectIssues } from '../src/services/detectIssues.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const filingsJson = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../data/filings.json'), 'utf8')
);

describe('detectIssues & buildStory on data/filings.json', () => {
  it('detects all approved data problems in filings.json', () => {
    const issues = detectIssues(filingsJson);
    const titles = issues.map((i) => i.title);

    expect(titles.some((t) => /Non-standard date format/i.test(t))).toBe(true);
    expect(titles.some((t) => /Duplicate filing ID \(S1081\)/i.test(t))).toBe(true);
    expect(titles.some((t) => /Mixed monetary units/i.test(t))).toBe(true);
    expect(titles.some((t) => /Revised accounts filed for 2021-22/i.test(t))).toBe(true);
    expect(titles.some((t) => /Missing accounts for 2020-21/i.test(t))).toBe(true);
    expect(titles.some((t) => /Loan repayment dated before loan registration/i.test(t))).toBe(true);
    expect(titles.some((t) => /Unusual revenue drop in 2023-24/i.test(t))).toBe(true);
    expect(titles.some((t) => /Unusual revenue jump in 2024-25/i.test(t))).toBe(true);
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
