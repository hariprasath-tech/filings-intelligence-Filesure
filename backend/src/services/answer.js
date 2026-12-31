/**
 * Builds a deterministic, strictly grounded answer in "basic" mode
 * using only the processed story. Never invents numbers or states
 * unreliable figures as fact.
 */
export function buildBasicAnswer(question, story) {
  const q = String(question || '').trim().toLowerCase();
  const companyName = story?.company?.name || 'this company';
  const years = Array.isArray(story?.years) ? story.years : [];
  const issues = Array.isArray(story?.issues) ? story.issues : [];

  const reliableYears = years.filter((y) => !y.unreliable && y.revenue !== null);
  const latestReliable = reliableYears[reliableYears.length - 1] ?? null;

  // Check if user asked about a specific financial year (e.g. 2023-24 or 2020)
  const yearMatch = /\b(19\d{2}|20\d{2})(?:-(\d{2}))?\b/.exec(q);
  if (yearMatch) {
    const startYear = Number(yearMatch[1]);
    const entry = years.find((y) => Number(y.year) === startYear);
    if (!entry) {
      return `Financial year ${yearMatch[0]} is not in the filings for ${companyName}.`;
    }
    const fy = entry.financialYear || String(entry.year);
    if (entry.unreliable) {
      return `For ${fy}, the filing reports revenue of ${entry.revenue} ${entry.unit} and profit of ${entry.profit} ${entry.unit}, but this year is marked unreliable due to a sudden unit/value anomaly and is not treated as a reliable fact.`;
    }
    if (entry.revenue === null && entry.profit === null) {
      const evNote = entry.events?.length ? ` Recorded events: ${entry.events.join(' ')}` : '';
      return `No Accounts figures are in the filings for ${fy} (revenue and profit are not available).${evNote}`;
    }
    return `In ${fy}, ${companyName} reported revenue of ${entry.revenue} ${entry.unit} and profit of ${entry.profit} ${entry.unit}${entry.source?.label ? ` (${entry.source.label})` : ''}.`;
  }

  // Revenue / profit / how is the company doing
  if (/revenue|sales|profit|loss|doing|health|latest|perform/i.test(q)) {
    if (!latestReliable) {
      return `No reliable revenue or profit figures are in the filings for ${companyName}.`;
    }
    const fy = latestReliable.financialYear || String(latestReliable.year);
    const profitText =
      latestReliable.profit === null
        ? 'profit is not available'
        : latestReliable.profit < 0
          ? `a loss of ${Math.abs(latestReliable.profit)} ${latestReliable.unit}`
          : `profit of ${latestReliable.profit} ${latestReliable.unit}`;
    return `In the latest reliable year (${fy}), ${companyName} reported revenue of ${latestReliable.revenue} ${latestReliable.unit} and ${profitText}. Note: 2023-24 is excluded from reliable trends because its figure is marked unreliable.`;
  }

  // Problems / issues / unreliable / missing
  if (/problem|issue|wrong|error|warning|gap|missing|unreliable|revised/i.test(q)) {
    if (issues.length === 0) {
      return `No data problems were found in the filings for ${companyName}.`;
    }
    const summaryList = issues
      .map((i) => `${i.year ? `${i.year}-${String(i.year + 1).slice(-2)}: ` : ''}${i.title}`)
      .join('; ');
    const notesCount = Array.isArray(story?.notes) ? story.notes.length : 0;
    const notesSuffix = notesCount > 0 ? ` Plus ${notesCount} informational ${notesCount === 1 ? 'note' : 'notes'}.` : '';
    return `${issues.length} data ${issues.length === 1 ? 'problem was' : 'problems were'} found: ${summaryList}.${notesSuffix}`;
  }

  // Directors / board / loans / shares
  if (/director|board|loan|lender|bank|share|incorporat|started/i.test(q)) {
    const matched = years
      .flatMap((y) =>
        (y.events || [])
          .filter((ev) => /director|board|loan|share|started/i.test(ev))
          .map((ev) => `${y.financialYear || y.year}: ${ev}`)
      );
    if (matched.length === 0) {
      return `No director, share, or loan details are in the filings for ${companyName}.`;
    }
    return matched.join(' ');
  }

  // Summary fallback only if question is general
  if (/summary|about|overview|story|what happened/i.test(q)) {
    return story?.summary || `${companyName} has ${years.length} years of filings on record.`;
  }

  return `That information is not in the filings for ${companyName}. You can ask about revenue, profit, specific years (e.g. 2024-25 or 2020-21), data problems, directors, or loans.`;
}

/**
 * Answers a question about the company using an OpenAI-compatible chat API
 * when LLM_API_KEY is configured, or falls back to "basic" mode.
 */
export async function answerQuestion({ question, story }) {
  const apiKey = (process.env.LLM_API_KEY || '').trim();
  if (!apiKey) {
    return {
      answer: buildBasicAnswer(question, story),
      mode: 'basic',
    };
  }

  const baseUrl = (process.env.LLM_BASE_URL || 'https://api.openai.com/v1')
    .trim()
    .replace(/\/+$/, '');
  const model = (process.env.LLM_MODEL || 'gpt-4o-mini').trim();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_tokens: 280,
        messages: [
          {
            role: 'system',
            content:
              'You answer questions about an Indian company using ONLY the JSON story provided. Always cite the financial year. Never invent numbers, never state unreliable years (unreliable: true) as reliable facts, and if the answer is not in the filings say "That is not in the filings." Keep answers concise and in plain English.',
          },
          {
            role: 'user',
            content: `Company story JSON:\n${JSON.stringify(story)}\n\nQuestion: ${question}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`LLM HTTP ${response.status}`);
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new Error('Empty LLM response');
    }

    return { answer: content, mode: 'ai' };
  } catch {
    return {
      answer: buildBasicAnswer(question, story),
      mode: 'basic',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
