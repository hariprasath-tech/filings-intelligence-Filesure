function normalizeLang(lang) {
  return lang === 'ta' || lang === 'hi' ? lang : 'en';
}

function formatTemplates(lang, key, vars = {}) {
  const templates = {
    en: {
      yearMissing: `Financial year ${vars.fy} is not in the filings for ${vars.companyName}.`,
      yearUnreliable: `For ${vars.fy}, the filing reports revenue of ${vars.revenue} ${vars.unit} and profit of ${vars.profit} ${vars.unit}, but this year is marked unreliable due to a sudden unit/value anomaly and is not treated as a reliable fact.`,
      yearNoAccounts: `No Accounts figures are in the filings for ${vars.fy} (revenue and profit are not available).${vars.evNote}`,
      yearNormal: `In ${vars.fy}, ${vars.companyName} reported revenue of ${vars.revenue} ${vars.unit} and profit of ${vars.profit} ${vars.unit}${vars.sourceNote}.`,
      noReliable: `No reliable revenue or profit figures are in the filings for ${vars.companyName}.`,
      latestReliable: `In the latest reliable year (${vars.fy}), ${vars.companyName} reported revenue of ${vars.revenue} ${vars.unit} and ${vars.profitText}. Note: 2023-24 is excluded from reliable trends because its figure is marked unreliable.`,
      profitUnavailable: 'profit is not available',
      profitLoss: `a loss of ${vars.absProfit} ${vars.unit}`,
      profitGain: `profit of ${vars.profit} ${vars.unit}`,
      noProblems: `No data problems were found in the filings for ${vars.companyName}.`,
      problemsList: `${vars.count} data ${vars.plural} found: ${vars.list}.${vars.notesSuffix}`,
      noBoardLoans: `No director, share, or loan details are in the filings for ${vars.companyName}.`,
      fallback: `That information is not in the filings for ${vars.companyName}. You can ask about revenue, profit, specific years (e.g. 2024-25 or 2020-21), data problems, directors, or loans.`,
    },
    ta: {
      yearMissing: `${vars.companyName} தாக்கல்களில் ${vars.fy} நிதியாண்டு இல்லை.`,
      yearUnreliable: `${vars.fy} ஆண்டிற்கு, தாக்கல் வருவாய் ${vars.revenue} ${vars.unit} மற்றும் லாபம் ${vars.profit} ${vars.unit} எனக் காட்டுகிறது; ஆனால் திடீர் அலகு/மதிப்பு முரண்பாடு காரணமாக இந்த ஆண்டு நம்பகமற்றதாகக் குறிக்கப்பட்டுள்ளது.`,
      yearNoAccounts: `${vars.fy} ஆண்டிற்கு கணக்குத் தாக்கல்கள் எதுவும் இல்லை (வருவாய் மற்றும் லாபம் கிடைக்கவில்லை).${vars.evNote}`,
      yearNormal: `${vars.fy} ஆண்டில், ${vars.companyName} வருவாய் ${vars.revenue} ${vars.unit} மற்றும் லாபம் ${vars.profit} ${vars.unit} என அறிவித்தது${vars.sourceNote}.`,
      noReliable: `${vars.companyName} தாக்கல்களில் நம்பகமான வருவாய் அல்லது லாபத் தரவு இல்லை.`,
      latestReliable: `சமீபத்திய நம்பகமான ஆண்டில் (${vars.fy}), ${vars.companyName} வருவாய் ${vars.revenue} ${vars.unit} மற்றும் ${vars.profitText} என அறிவித்தது. குறிப்பு: 2023-24 நம்பகமற்றதாகக் குறிக்கப்பட்டுள்ளதால் போக்குகளில் சேர்க்கப்படவில்லை.`,
      profitUnavailable: 'லாபம் கிடைக்கவில்லை',
      profitLoss: `${vars.absProfit} ${vars.unit} நஷ்டம்`,
      profitGain: `${vars.profit} ${vars.unit} லாபம்`,
      noProblems: `${vars.companyName} தாக்கல்களில் தரவுச் சிக்கல்கள் எதுவும் இல்லை.`,
      problemsList: `${vars.count} தரவுச் சிக்கல்கள் கண்டறியப்பட்டன: ${vars.list}.${vars.notesSuffix}`,
      noBoardLoans: `${vars.companyName} தாக்கல்களில் இயக்குநர், பங்கு அல்லது கடன் விவரங்கள் இல்லை.`,
      fallback: `${vars.companyName} தாக்கல்களில் அந்தத் தகவல் இல்லை. வருவாய், லாபம், குறிப்பிட்ட ஆண்டுகள் (எ.கா. 2024-25 அல்லது 2020-21), தரவுச் சிக்கல்கள், இயக்குநர்கள் அல்லது கடன்கள் பற்றி கேட்கலாம்.`,
    },
    hi: {
      yearMissing: `${vars.companyName} की फाइलिंग में वित्त वर्ष ${vars.fy} शामिल नहीं है।`,
      yearUnreliable: `${vars.fy} के लिए फाइलिंग में राजस्व ${vars.revenue} ${vars.unit} और लाभ ${vars.profit} ${vars.unit} दर्ज है, लेकिन अचानक इकाई/मान विसंगति के कारण इस वर्ष को अविश्वसनीय चिह्नित किया गया है।`,
      yearNoAccounts: `${vars.fy} के लिए कोई लेखा फाइलिंग नहीं है (राजस्व और लाभ उपलब्ध नहीं हैं)।${vars.evNote}`,
      yearNormal: `${vars.fy} में, ${vars.companyName} ने राजस्व ${vars.revenue} ${vars.unit} और लाभ ${vars.profit} ${vars.unit} दर्ज किया${vars.sourceNote}।`,
      noReliable: `${vars.companyName} की फाइलिंग में कोई विश्वसनीय राजस्व या लाभ आंकड़ा नहीं है।`,
      latestReliable: `नवीनतम विश्वसनीय वर्ष (${vars.fy}) में, ${vars.companyName} ने राजस्व ${vars.revenue} ${vars.unit} और ${vars.profitText} दर्ज किया। नोट: 2023-24 को अविश्वसनीय चिह्नित किए जाने के कारण रुझान में शामिल नहीं किया गया है।`,
      profitUnavailable: 'लाभ उपलब्ध नहीं है',
      profitLoss: `${vars.absProfit} ${vars.unit} की हानि`,
      profitGain: `${vars.profit} ${vars.unit} का लाभ`,
      noProblems: `${vars.companyName} की फाइलिंग में कोई डेटा समस्या नहीं मिली।`,
      problemsList: `${vars.count} डेटा समस्याएँ मिलीं: ${vars.list}।${vars.notesSuffix}`,
      noBoardLoans: `${vars.companyName} की फाइलिंग में कोई निदेशक, शेयर या ऋण विवरण नहीं है।`,
      fallback: `यह जानकारी ${vars.companyName} की फाइलिंग में नहीं है। आप राजस्व, लाभ, किसी विशेष वर्ष (जैसे 2024-25 या 2020-21), डेटा समस्याओं, निदेशकों या ऋण के बारे में पूछ सकते हैं।`,
    },
  };

  return templates[normalizeLang(lang)][key];
}

/**
 * Builds a deterministic, strictly grounded answer in "basic" mode
 * using only the processed story. Never invents numbers or states
 * unreliable figures as fact.
 */
export function buildBasicAnswer(question, story, lang = 'en') {
  const safeLang = normalizeLang(lang);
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
      return formatTemplates(safeLang, 'yearMissing', { fy: yearMatch[0], companyName });
    }
    const fy = entry.financialYear || String(entry.year);
    if (entry.unreliable) {
      return formatTemplates(safeLang, 'yearUnreliable', {
        fy,
        revenue: entry.revenue,
        profit: entry.profit,
        unit: entry.unit,
      });
    }
    if (entry.revenue === null && entry.profit === null) {
      const evNote = entry.events?.length ? ` ${entry.events.join(' ')}` : '';
      return formatTemplates(safeLang, 'yearNoAccounts', { fy, evNote });
    }
    const sourceNote = entry.source?.label ? ` (${entry.source.label})` : '';
    return formatTemplates(safeLang, 'yearNormal', {
      fy,
      companyName,
      revenue: entry.revenue,
      profit: entry.profit,
      unit: entry.unit,
      sourceNote,
    });
  }

  // Revenue / profit / how is the company doing
  if (
    /revenue|sales|profit|loss|doing|health|latest|perform|வருவாய்|லாபம்|நஷ்டம்|நிறுவனம்|राजस्व|लाभ|मुनाफा|नुकसान|कंपनी/i.test(
      q
    )
  ) {
    if (!latestReliable) {
      return formatTemplates(safeLang, 'noReliable', { companyName });
    }
    const fy = latestReliable.financialYear || String(latestReliable.year);
    const profitText =
      latestReliable.profit === null
        ? formatTemplates(safeLang, 'profitUnavailable')
        : latestReliable.profit < 0
          ? formatTemplates(safeLang, 'profitLoss', {
              absProfit: Math.abs(latestReliable.profit),
              unit: latestReliable.unit,
            })
          : formatTemplates(safeLang, 'profitGain', {
              profit: latestReliable.profit,
              unit: latestReliable.unit,
            });
    return formatTemplates(safeLang, 'latestReliable', {
      fy,
      companyName,
      revenue: latestReliable.revenue,
      unit: latestReliable.unit,
      profitText,
    });
  }

  // Problems / issues / unreliable / missing
  if (
    /problem|issue|wrong|error|warning|gap|missing|unreliable|revised|சிக்கல்|தவறு|பிரச்சனை|நம்பக|समस्या|गड़बड़|त्रुटि|अविश्वसनीय/i.test(
      q
    )
  ) {
    if (issues.length === 0) {
      return formatTemplates(safeLang, 'noProblems', { companyName });
    }
    const list = issues
      .map((i) => `${i.year ? `${i.year}-${String(i.year + 1).slice(-2)}: ` : ''}${i.title}`)
      .join('; ');
    const notesCount = Array.isArray(story?.notes) ? story.notes.length : 0;
    const notesSuffix =
      notesCount > 0
        ? safeLang === 'ta'
          ? ` மேலும் ${notesCount} தகவல் குறிப்புகள் உள்ளன.`
          : safeLang === 'hi'
            ? ` साथ ही ${notesCount} सूचनात्मक टिप्पणियाँ हैं।`
            : ` Plus ${notesCount} informational ${notesCount === 1 ? 'note' : 'notes'}.`
        : '';
    return formatTemplates(safeLang, 'problemsList', {
      count: issues.length,
      plural: issues.length === 1 ? 'problem was' : 'problems were',
      list,
      notesSuffix,
    });
  }

  // Directors / board / loans / shares
  if (
    /director|board|loan|lender|bank|share|incorporat|started|இயக்குநர்|கடன்|பங்கு|निदेशक|ऋण|कर्ज|शेयर/i.test(
      q
    )
  ) {
    const matched = years.flatMap((y) =>
      (y.events || [])
        .filter((ev) => /director|board|loan|share|started/i.test(ev))
        .map((ev) => `${y.financialYear || y.year}: ${ev}`)
    );
    if (matched.length === 0) {
      return formatTemplates(safeLang, 'noBoardLoans', { companyName });
    }
    return matched.join(' ');
  }

  // Summary fallback only if question is general
  if (/summary|about|overview|story|what happened|சுருக்கம்|கதை|सारांश|कहानी/i.test(q)) {
    return story?.summary || `${companyName} has ${years.length} years of filings on record.`;
  }

  return formatTemplates(safeLang, 'fallback', { companyName });
}

/**
 * Answers a question about the company using an OpenAI-compatible chat API
 * when LLM_API_KEY is configured, or falls back to "basic" mode.
 */
export async function answerQuestion({ question, story, lang = 'en' }) {
  const safeLang = normalizeLang(lang);
  const apiKey = (process.env.LLM_API_KEY || '').trim();
  if (!apiKey) {
    return {
      answer: buildBasicAnswer(question, story, safeLang),
      mode: 'basic',
    };
  }

  const baseUrl = (process.env.LLM_BASE_URL || 'https://api.openai.com/v1')
    .trim()
    .replace(/\/+$/, '');
  const model = (process.env.LLM_MODEL || 'gpt-4o-mini').trim();
  const langInstruction =
    safeLang === 'ta'
      ? 'Reply in Tamil, keeping company names, person names, filing IDs, numbers, and dates unchanged.'
      : safeLang === 'hi'
        ? 'Reply in Hindi, keeping company names, person names, filing IDs, numbers, and dates unchanged.'
        : 'Keep answers concise and in plain English.';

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
            content: `You answer questions about an Indian company using ONLY the JSON story provided. Always cite the financial year. Never invent numbers, never state unreliable years (unreliable: true) as reliable facts, and if the answer is not in the filings say "That is not in the filings." ${langInstruction}`,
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
      answer: buildBasicAnswer(question, story, safeLang),
      mode: 'basic',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
