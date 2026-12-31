import { useEffect, useRef, useState } from 'react';
import { askCompany } from '../api/client';
import { LANGUAGES, t } from '../i18n';
import VoiceOrb from './VoiceOrb';

export default function AskChat({
  companyName = 'this company',
  uploadedPayload = null,
  open: controlledOpen,
  onOpenChange,
  lang = 'en',
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = (next) => {
    if (controlledOpen === undefined) {
      setInternalOpen(next);
    }
    onOpenChange?.(next);
  };
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastQuestion, setLastQuestion] = useState('');
  const [listening, setListening] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState(null);
  const [voices, setVoices] = useState([]);
  const recognitionRef = useRef(null);

  const speechLang =
    LANGUAGES.find((item) => item.id === lang)?.speechLang || 'en-IN';

  const SpeechRecognitionCtor =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition || null
      : null;
  const supportsSpeechInput = Boolean(SpeechRecognitionCtor);
  const supportsSpeechOutput =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';

  useEffect(() => {
    if (!supportsSpeechOutput) return undefined;

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices?.() || [];
      setVoices(Array.isArray(available) ? available : []);
    };

    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis?.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, [supportsSpeechOutput]);

  const matchingVoice = voices.find((v) =>
    String(v?.lang || '')
      .toLowerCase()
      .startsWith(lang.toLowerCase())
  );
  const canSpeakCurrentLang = supportsSpeechOutput && Boolean(matchingVoice);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop?.();
      if (supportsSpeechOutput) {
        window.speechSynthesis?.cancel?.();
      }
    };
  }, [supportsSpeechOutput]);

  const stopVoice = () => {
    recognitionRef.current?.stop?.();
    setListening(false);
    if (supportsSpeechOutput) {
      window.speechSynthesis.cancel();
    }
    setSpeakingIndex(null);
  };

  const handleToggleMic = () => {
    if (!SpeechRecognitionCtor || loading) return;
    setError('');

    if (listening) {
      recognitionRef.current?.stop?.();
      setListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = speechLang;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event?.results?.[0]?.[0]?.transcript?.trim() || '';
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };

      recognition.onerror = (event) => {
        setListening(false);
        if (
          event?.error === 'not-allowed' ||
          event?.error === 'service-not-allowed'
        ) {
          setError(t(lang, 'chat.micDenied'));
        } else if (event?.error !== 'aborted') {
          setError(t(lang, 'chat.micError'));
        }
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      setError(t(lang, 'chat.micError'));
    }
  };

  const handleSpeak = (text, idx) => {
    if (!canSpeakCurrentLang) return;

    if (speakingIndex === idx) {
      window.speechSynthesis.cancel();
      setSpeakingIndex(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = matchingVoice?.lang || speechLang;
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }
    utterance.onend = () => setSpeakingIndex(null);
    utterance.onerror = () => setSpeakingIndex(null);
    setSpeakingIndex(idx);
    window.speechSynthesis.speak(utterance);
  };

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
      const res = await askCompany(trimmed, uploadedPayload, lang);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.answer, mode: res.mode },
      ]);
    } catch (err) {
      setError(err?.message || t(lang, 'app.retry'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const suggestedQuestions = [
    t(lang, 'chat.q1'),
    t(lang, 'chat.q2'),
    t(lang, 'chat.q3'),
    t(lang, 'chat.q4'),
  ];

  return (
    <div className="print:hidden">
      {/* Floating button positioned above mobile bottom bar */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t(lang, 'chat.button')}
          className="animate-chat-float fixed bottom-16 right-4 z-40 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#5B2A66] px-4 py-2.5 text-sm font-semibold text-white shadow-lg hover:bg-[#492152] md:bottom-6 md:right-6"
        >
          <span>{t(lang, 'chat.button')}</span>
        </button>
      )}

      {/* Chat panel: full screen on phones, floating drawer on laptop */}
      {open && (
        <section
          role="dialog"
          aria-label={t(lang, 'chat.button')}
          className="animate-panel-pop fixed inset-0 z-50 flex flex-col bg-white md:inset-auto md:bottom-6 md:right-6 md:h-[540px] md:w-[380px] md:rounded-xl md:border md:border-slate-300 md:shadow-xl"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-[#5B2A66] px-4 py-3 text-white md:rounded-t-xl">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold">
                {t(lang, 'chat.title', { company: companyName })}
              </h2>
              <p className="text-[11px] text-white/80">
                {t(lang, 'chat.subtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                stopVoice();
                setOpen(false);
              }}
              aria-label={t(lang, 'chat.close')}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md px-2 text-xs font-semibold text-white hover:bg-white/15"
            >
              {t(lang, 'chat.close')}
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {messages.length === 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#1B2838]/70">
                  {t(lang, 'chat.suggested')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {suggestedQuestions.map((q) => (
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
                  {msg.role === 'assistant' && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {msg.mode === 'basic' && (
                        <span className="inline-block border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#1B2838]/75">
                          {t(lang, 'chat.basicMode')}
                        </span>
                      )}
                      {canSpeakCurrentLang && (
                        <button
                          type="button"
                          onClick={() => handleSpeak(msg.text, idx)}
                          aria-label={
                            speakingIndex === idx
                              ? t(lang, 'chat.stop')
                              : t(lang, 'chat.listen')
                          }
                          className="inline-flex min-h-[32px] items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-[#5B2A66] hover:bg-slate-100"
                        >
                          <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5" aria-hidden="true">
                            <path d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 5.343a1 1 0 010 1.414A4.98 4.98 0 0116 10a4.98 4.98 0 01-1.343 3.243 1 1 0 11-1.414-1.414A2.98 2.98 0 0014 10a2.98 2.98 0 00-.757-1.829 1 1 0 010-1.414z" />
                          </svg>
                          <span>
                            {speakingIndex === idx
                              ? t(lang, 'chat.stop')
                              : t(lang, 'chat.listen')}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-1.5 text-xs text-[#1B2838]/70" aria-live="polite">
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#5B2A66]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#5B2A66]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#5B2A66]" />
                <span className="ml-1">{t(lang, 'chat.checking')}</span>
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
                    {t(lang, 'app.retry')}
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
              {t(lang, 'chat.placeholder')}
            </label>
            <input
              id="ask-chat-input"
              type="text"
              maxLength={500}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              placeholder={listening ? t(lang, 'chat.listening') : t(lang, 'chat.placeholder')}
              className="min-h-[44px] min-w-0 flex-1 rounded-md border border-slate-300 px-3 text-sm text-[#1B2838] placeholder:text-slate-400"
            />
            {supportsSpeechInput && (
              <button
                type="button"
                onClick={handleToggleMic}
                disabled={loading}
                aria-label={listening ? t(lang, 'chat.stop') : t(lang, 'chat.listening')}
                aria-pressed={listening}
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border px-2.5 text-xs font-semibold ${
                  listening
                    ? 'border-[#8A4B08] bg-[#8A4B08] text-white'
                    : 'border-slate-300 bg-white text-[#5B2A66] hover:bg-slate-50'
                }`}
              >
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                  <path d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" />
                </svg>
              </button>
            )}
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#5B2A66] px-4 text-sm font-semibold text-white hover:bg-[#492152] disabled:opacity-50"
            >
              {t(lang, 'chat.askBtn')}
            </button>
          </form>
        </section>
      )}
      {open && (listening || speakingIndex !== null) && (
        <VoiceOrb
          lang={lang}
          mode={speakingIndex !== null ? 'speaking' : 'listening'}
          onStop={stopVoice}
        />
      )}
    </div>
  );
}
