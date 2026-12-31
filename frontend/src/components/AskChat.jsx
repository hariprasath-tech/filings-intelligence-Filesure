import { useState } from 'react';
import { askCompany } from '../api/client';

const SUGGESTED_QUESTIONS = [
  'How is the company doing?',
  'What problems were found?',
  'What happened in 2023-24?',
  'Who are the directors and lenders?',
];

export default function AskChat({ companyName = 'this company', uploadedPayload = null }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastQuestion, setLastQuestion] = useState('');

  const sendQuestion = async (questionText, { isRetry = false } = {}) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    setError('');
    setLastQuestion(trimmed);
    if (!isRetry) {
      setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
      setInput('');
    }

    setLoading(true);
    try {
      const res = await askCompany(trimmed, uploadedPayload);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.answer, mode: res.mode },
      ]);
    } catch (err) {
      setError(
        err?.message ||
          'Could not reach the server. It may be slow or down — please retry.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(input);
  };

  return (
    <div className="print:hidden">
      {/* Floating button positioned above mobile bottom bar */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ask about this company"
          className="animate-chat-float fixed bottom-16 right-4 z-40 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#5B2A66] px-4 py-2.5 text-sm font-semibold text-white shadow-lg hover:bg-[#492152] md:bottom-6 md:right-6"
        >
          <span>Ask about this company</span>
        </button>
      )}

      {/* Chat panel: full screen on phones, floating drawer on laptop */}
      {open && (
        <section
          role="dialog"
          aria-label="Ask about this company"
          className="fixed inset-0 z-50 flex flex-col bg-white md:inset-auto md:bottom-6 md:right-6 md:h-[540px] md:w-[380px] md:rounded-xl md:border md:border-slate-300 md:shadow-xl"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-[#5B2A66] px-4 py-3 text-white md:rounded-t-xl">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold">
                Ask about {companyName}
              </h2>
              <p className="text-[11px] text-white/80">
                Answers strictly from the processed filings
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md px-2 text-xs font-semibold text-white hover:bg-white/15"
            >
              Close
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {messages.length === 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#1B2838]/70">
                  Suggested questions
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendQuestion(q)}
                      className="min-h-[44px] rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-left text-xs font-medium text-[#1B2838] hover:border-[#5B2A66] hover:bg-[#5B2A66]/5"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-3.5 py-2.5 leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#5B2A66] text-white'
                      : 'border border-slate-200 bg-slate-50 text-[#1B2838]'
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.role === 'assistant' && msg.mode === 'basic' && (
                    <span className="mt-1.5 inline-block border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#1B2838]/75">
                      basic mode
                    </span>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-1.5 text-xs text-[#1B2838]/70" aria-live="polite">
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#5B2A66]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#5B2A66]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#5B2A66]" />
                <span className="ml-1">Checking filings...</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="border-l-4 border-[#8A4B08] bg-[#8A4B08]/10 p-3 text-xs text-[#8A4B08]"
              >
                <p className="font-semibold">{error}</p>
                {lastQuestion && (
                  <button
                    type="button"
                    onClick={() => sendQuestion(lastQuestion, { isRetry: true })}
                    className="mt-2 inline-flex min-h-[44px] items-center rounded-md bg-[#5B2A66] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#492152]"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200 p-3"
          >
            <label htmlFor="ask-chat-input" className="sr-only">
              Ask a question about this company
            </label>
            <input
              id="ask-chat-input"
              type="text"
              maxLength={500}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              placeholder="Ask about revenue, years, issues..."
              className="min-h-[44px] flex-1 rounded-md border border-slate-300 px-3 text-sm text-[#1B2838] placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#5B2A66] px-4 text-sm font-semibold text-white hover:bg-[#492152] disabled:opacity-50"
            >
              Ask
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
