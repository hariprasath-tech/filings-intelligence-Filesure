import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { t } from '../i18n';
import './voice-orb.css';

export const voiceLabels = {
  en: { start: 'Ask by voice', speaking: 'Speaking…' },
  ta: { start: 'குரல் மூலம் கேளுங்கள்', speaking: 'பதில் ஒலிக்கிறது…' },
  hi: { start: 'आवाज़ से पूछें', speaking: 'जवाब बोल रहा है…' },
};

export default function VoiceOrb({ lang = 'en', mode = 'listening', onStop }) {
  const stopRef = useRef(null);
  const labels = voiceLabels[lang] || voiceLabels.en;

  useEffect(() => {
    const previous = document.activeElement;
    stopRef.current?.focus();
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="voice-orb-screen"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'speaking' ? labels.speaking : t(lang, 'chat.listening')}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          onStop();
        } else if (event.key === 'Tab') {
          event.preventDefault();
          stopRef.current?.focus();
        }
      }}
    >
      <div className={`voice-orb voice-orb--${mode}`} aria-hidden="true">
        <div className="voice-orb__mist" />
      </div>
      <p className="voice-orb-status" role="status">
        {mode === 'speaking' ? labels.speaking : t(lang, 'chat.listening')}
      </p>
      <button ref={stopRef} type="button" className="voice-orb-stop" onClick={onStop}>
        {t(lang, 'chat.stop')}
      </button>
    </div>,
    document.body
  );
}
