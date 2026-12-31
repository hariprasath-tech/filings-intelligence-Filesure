export default {
  'app.eyebrow': "A company's story",
  'app.savedCopy': 'Saved copy',
  'app.searchBtn': 'Search filings...',
  'app.toolsBtn': 'Tools',
  'app.seeProblems': 'See the problems ({count})',
  'app.printBtn': 'Print / Save PDF',
  'app.cinLabel': 'CIN',
  'app.statusLabel': 'Status',
  'app.notAvailable': 'Not available',
  'app.illustrationLabel': 'Illustration',
  'app.loadingTitle': 'Loading company story',
  'app.loadingMsg': 'Reading MCA filings and checking figures...',
  'app.errorTitle': 'Could not load company story',
  'app.emptyTitle': 'No filings found',
  'app.emptyMsg': 'This filing has no yearly figures or events to display.',
  'app.retry': 'Retry',
  'app.copiedLink': 'Copied sample company link.',
  'app.shareUploadedOnly':
    'Share link is for the sample company only — uploaded filings stay on your device.',
  'app.shareUrl': 'Share URL: {url}',
  'app.chartLoading': 'Loading financial chart...',
  'app.summarySentence':
    'In {fy}, {company} reported {revenue} {unit} in revenue and {profitText}.',
  'app.summaryProfitable': 'was profitable ({profit} {unit} profit)',
  'app.summaryLoss': 'recorded a loss ({profit} {unit})',
  'app.summaryBreakEven': 'broke even',

  'nav.overview': 'Overview',
  'nav.overviewShort': 'Overview',
  'nav.problems': 'Problems',
  'nav.problemsShort': 'Problems',
  'nav.financials': 'Financials',
  'nav.financialsShort': 'Money',
  'nav.timeline': 'Timeline',
  'nav.timelineShort': 'Timeline',
  'nav.directorsLoans': 'Directors & Loans',
  'nav.directorsLoansShort': 'Board',
  'nav.upload': 'Upload',
  'nav.uploadShort': 'Upload',
  'nav.settings': 'Settings',
  'nav.settingsShort': 'Settings',
  'nav.expandSidebar': 'Expand sidebar',
  'nav.collapseSidebar': 'Collapse sidebar',
  'nav.sidebarFooter': 'FileSure · Public filings view',

  'tools.compare': 'Compare years',
  'tools.upload': 'Upload JSON',
  'tools.print': 'Print / Save PDF',
  'tools.share': 'Copy share link',

  'overview.revTitle': 'Latest reliable revenue · {fy}',
  'overview.profitTitle': 'Latest reliable profit · {fy}',
  'overview.lossTitle': 'Latest reliable loss · {fy}',
  'overview.problemsTitle': 'Data problems · Through {fy}',
  'overview.noFiling': 'No reliable filing available',
  'overview.firstYear': 'First year on record',
  'overview.notComparedUnreliable': 'Not compared with {fy} (unreliable)',
  'overview.notComparedMissing': 'Not compared with {fy} (missing figure)',
  'overview.unchangedVs': 'Unchanged vs {fy}',
  'overview.problemsZero': 'No inconsistencies found',
  'overview.problemsOne': '1 problem flagged below',
  'overview.problemsMany': '{count} problems flagged below',
  'overview.healthPrefix': 'Company health:',
  'overview.healthNoAccounts': 'No reliable accounts available',
  'overview.healthNoProfit': 'Revenue reported in {fy}; profit not available',
  'overview.healthLoss': 'Loss-making in {fy}',
  'overview.healthProfit': 'Profitable in {fy}',
  'overview.sourceYear': 'Source year: {fy}',

  'problems.heading': 'Problems found',
  'problems.none': 'No inconsistencies were detected in the filings.',
  'problems.countOne': '1 inconsistency found in the underlying filings.',
  'problems.countMany': '{count} inconsistencies found in the underlying filings.',
  'problems.badge': 'Problem · {fy}',
  'problems.allYears': 'All years',
  'problems.jumpTo': 'Jump to {fy}',
  'problems.whatWrong': 'What is wrong:',
  'problems.whyMatters': 'Why it matters:',
  'problems.howHandled': 'How this page handled it:',
  'problems.original': 'Original: {val}',
  'problems.used': 'Used: {val}',
  'problems.notesHeading': 'Notes ({count})',
  'problems.noteBadge': 'Note',

  'issue.nonStandardDate.title': 'Non-standard date format on {id}',
  'issue.nonStandardDate.detail':
    'Filing {id} used "{date}" (DD/MM/YYYY) instead of YYYY-MM-DD.',
  'issue.nonStandardDate.why':
    'Inconsistent date formats can cause filings to sort in the wrong order.',
  'issue.nonStandardDate.handling':
    'Parsed DD/MM/YYYY safely for sorting without changing the stored record.',

  'issue.duplicateId.title': 'Duplicate filing ID ({id})',
  'issue.duplicateId.detail':
    'Filing {id} ({form}) appears more than once for {fy}.',
  'issue.duplicateId.why':
    'Counting the same filing twice would double that year’s numbers.',
  'issue.duplicateId.handling':
    'Counted only once so the year’s figures are not doubled.',

  'issue.mixedUnits.title': 'Mixed monetary units across filings',
  'issue.mixedUnits.detail': 'Accounts filings use multiple units ({units}).',
  'issue.mixedUnits.why':
    'Comparing rupees, lakhs, and crores directly would distort earlier and later years.',
  'issue.mixedUnits.handling':
    'Converted all Accounts figures to lakhs for one consistent unit while keeping original values visible.',

  'issue.revisedAccounts.title': 'Revised accounts filed for {fy}',
  'issue.revisedAccounts.detail':
    '{firstId} ({firstDate}) was replaced by revised filing {latestId} ({latestDate}).',
  'issue.revisedAccounts.why':
    'Using the superseded filing would show outdated revenue and profit figures.',
  'issue.revisedAccounts.handling':
    'Used the later revised filing ({latestId}) for this year’s numbers and noted the revision in the timeline.',

  'issue.missingAccounts.title': 'Missing accounts for {fy}',
  'issue.missingAccounts.detail':
    'No Accounts filing was found for financial year {fy}.',
  'issue.missingAccounts.why':
    'Treating a missing year as zero would make it look like the business had no sales that year.',
  'issue.missingAccounts.handling':
    'Shown as "Not available" with a gap on the chart rather than 0, and left out of comparisons.',

  'issue.loanOrder.title': 'Loan repayment dated before loan registration',
  'issue.loanOrder.detail':
    '{repaidId} ("Loan repaid" on {repaidDate}) is dated earlier than {regId} ("Loan registered" on {regDate}). Because ID {repaidId} suggests a later filing than {regId}, the date may be wrong.',
  'issue.loanOrder.why':
    'A repayment dated before the loan was registered indicates a clerical date error in the filing.',
  'issue.loanOrder.handling':
    'Kept both dates as filed without correcting them, and sorted the timeline by date.',

  'issue.unusualDrop.title': 'Unusual revenue drop in {fy}',
  'issue.unusualDrop.detail':
    '{id} reports {rev} {unit} vs {prevRev} lakhs in {prevFy}.{sideEffect}',
  'issue.unusualDrop.sideEffect':
    ' As a side effect, {nextFy} ({nextRev} lakhs) appears as a sharp jump when compared with this year.',
  'issue.unusualDrop.why':
    'A sudden drop of this size usually points to a mislabelled unit and would distort growth rates.',
  'issue.unusualDrop.handling':
    'Shown as reported and marked unreliable, so it is left out of year-over-year comparisons.',

  'note.partialFirstYear.title': 'Revenue jump in {fy} follows partial first year',
  'note.partialFirstYear.detail':
    '{fy} ({rev} lakhs) follows a first year ({firstFy}: {firstRev} lakhs) that started on {incDate}.',
  'note.annualReturns.title': 'Annual return coverage',
  'note.annualReturns.detail':
    'Annual returns appear only for {years} in this data.',

  'raw.heading': 'Raw filings vs the story',
  'raw.subtitle':
    'Exact records from the filings JSON beside how this page presents them without altering the underlying data.',
  'raw.rawLabel': 'Raw filing record(s)',
  'raw.storyLabel': 'What the page says',

  'chart.heading': 'Revenue and profit by year',
  'chart.subtitle':
    'All figures converted to ₹ lakh for one consistent scale. Losses go below zero; missing years stay blank.',
  'chart.bar': 'Bar',
  'chart.line': 'Line',
  'chart.area': 'Area',
  'chart.table': 'Table',
  'chart.both': 'Both',
  'chart.revenue': 'Revenue',
  'chart.profit': 'Profit',
  'chart.loss': 'Loss',
  'chart.revSeries': 'Revenue (₹ lakh)',
  'chart.profSeries': 'Profit / Loss (₹ lakh)',
  'chart.unreliableSeries': 'Unreliable (not connected)',
  'chart.missingChip': '{fy}: No accounts filed',
  'chart.unreliableChip': '{fy}: Unreliable (separate marker, not connected)',
  'chart.colFy': 'Financial year',
  'chart.colRev': 'Revenue',
  'chart.colProf': 'Profit / Loss',
  'chart.colNote': 'Note',
  'chart.verified': 'Verified',
  'chart.noAccounts': 'No accounts filed',
  'chart.unreliable': 'Unreliable',

  'compare.heading': 'Compare two years',
  'compare.subtitle':
    'Pick any two financial years. Missing or unreliable years are never used in change calculations.',
  'compare.from': 'From year',
  'compare.to': 'To year',
  'compare.blockedUnreliable':
    '{label} change not calculated because {years} is marked unreliable.',
  'compare.blockedMissing':
    '{label} change not calculated because {years} has no accounts figure.',
  'compare.same': '{label} stayed the same ({fyA} to {fyB}).',
  'compare.grew': '{label} grew by {diff} ({pct}%) from {fyA} to {fyB}.',
  'compare.fell': '{label} fell by {diff} ({pct}%) from {fyA} to {fyB}.',

  'timeline.heading': 'Year-by-year timeline',
  'timeline.subtitle':
    'Newest financial year first. Search or filter events, and expand any year to inspect its source filing details.',
  'timeline.searchPlaceholder':
    'Search events, directors, loans, or year (e.g. 2021)...',
  'timeline.filterAll': 'All',
  'timeline.filterAccounts': 'Accounts',
  'timeline.filterDirectors': 'Directors',
  'timeline.filterLoans': 'Loans & Shares',
  'timeline.filterProblems': 'Unreliable / Missing',
  'timeline.noResults': 'No timeline entries match your search or filter.',
  'timeline.clearFilters': 'Clear search and filters',
  'timeline.showSources': 'Show source filings ({count})',
  'timeline.hideSources': 'Hide source filings',
  'timeline.noEvents': 'No filings were recorded in this financial year.',
  'timeline.primarySource': 'Primary accounts filing:',
  'timeline.noAccountsFy': 'No Accounts form was filed for {fy}.',
  'timeline.showAllYears': 'Show all {count} years',
  'timeline.showFewerYears': 'Show fewer years',

  'event.incorporation':
    'Company started with {directors} (capital INR {capital}) — filed {date}.',
  'event.accounts':
    'Accounts filed {date}{note}: revenue {revenue} {unit}, profit {profit} {unit}.',
  'event.annualReturn':
    'Annual return filed {date} ({shareholders} shareholders).',
  'event.shareAllotment':
    'Issued {shares} new shares, raising INR {raised} — filed {date}.',
  'event.loanRegistered':
    'Registered loan of INR {amount} with {lender} — filed {date}.',
  'event.loanRepaid':
    'Recorded loan repayment of INR {amount} to {lender} — filed {date}.',
  'event.directorJoined': '{name} joined the board — filed {date}.',
  'event.directorLeft': '{name} stepped down from the board — filed {date}.',

  'directors.heading': 'Directors & Loans',
  'directors.subtitle':
    'Board changes, share allotments, and loan filings recorded in the dataset.',
  'directors.empty': 'No director or loan filings recorded.',

  'upload.heading': 'Try other filings',
  'upload.subtitle':
    'Upload a .json file (max 1 MB) or paste filings JSON below. Uploaded data is analyzed in memory and never saved.',
  'upload.btn': 'Upload JSON file',
  'upload.analyzing': 'Analyzing...',
  'upload.reset': 'Reset to sample company',
  'upload.pasteLabel': 'Or paste filings JSON',
  'upload.pasteBtn': 'Analyze pasted JSON',
  'upload.showing': 'Showing results from {label}.',
  'upload.errEmpty':
    'The input is empty. Upload a .json file or paste a JSON object with "company" and "filings".',
  'upload.errSyntax':
    'Invalid JSON syntax. Check for missing quotes, commas, or brackets and try again.',
  'upload.errShape':
    'Wrong JSON shape: the root value must be an object like { "company": "...", "filings": [...] }.',
  'upload.errType': 'Wrong file type. Please choose a .json file.',
  'upload.errLarge':
    'File is too large ({size} MB). Maximum allowed size is 1 MB.',

  'settings.heading': 'Settings',
  'settings.subtitle':
    'Preferences are saved locally in your browser when available.',
  'settings.language': 'Language',
  'settings.theme': 'Appearance',
  'settings.themeLight': 'Light',
  'settings.themeDark': 'Dark',
  'settings.textSize': 'Text size',
  'settings.sizeNormal': 'Standard',
  'settings.sizeLarge': 'Large',

  'explore.heading': 'Explore the company',
  'explore.hint': 'Tap or focus numbered dots for filing notes',
  'explore.tabOverview': 'Overview',
  'explore.tabFinancials': 'Financials',
  'explore.tabDirectors': 'Directors',
  'explore.tabLoans': 'Loans',
  'explore.tabFilings': 'Filings',

  'search.placeholder': 'Search years, events, directors, problems...',
  'search.noResults': 'No results found for "{query}".',

  'chat.button': 'Ask about this company',
  'chat.title': 'Ask about {company}',
  'chat.subtitle': 'Answers strictly from the processed filings',
  'chat.close': 'Close',
  'chat.suggested': 'Suggested questions',
  'chat.q1': 'How is the company doing?',
  'chat.q2': 'What problems were found?',
  'chat.q3': 'What happened in 2023-24?',
  'chat.q4': 'Who are the directors and lenders?',
  'chat.basicMode': 'basic mode',
  'chat.listen': 'Listen',
  'chat.stop': 'Stop',
  'chat.checking': 'Checking filings...',
  'chat.placeholder': 'Ask about revenue, years, issues...',
  'chat.listening': 'Listening...',
  'chat.askBtn': 'Ask',
  'chat.micDenied':
    'Microphone permission was denied. Please allow mic access in your browser or type your question.',
  'chat.micError':
    'Could not capture voice input. Please try typing your question.',

  'footer.tagline': "Take-home demo: a company's story",
  'footer.colPage': 'This page',
  'footer.colTools': 'Tools',
  'footer.colProject': 'Project',
  'footer.github': 'GitHub repository',
  'footer.render': 'Hosted on Render',
  'footer.mongo': 'MongoDB Atlas',
  'footer.filesure': 'Visit filesure.in',
  'footer.disclaimer':
    "This is a take-home demo. Tarangini Packaging Private Limited and every figure are made up. It is not FileSure's official product.",
  'footer.bottom': 'Built by Hari Prasath as a take-home project.',
};
