import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import AskChat from './AskChat';
import VoiceOrb from './VoiceOrb';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('voice orb', () => {
  it('shows while the microphone is listening and stops cleanly', () => {
    class Recognition {
      start() {}
      stop() { this.onend?.(); }
    }
    vi.stubGlobal('SpeechRecognition', Recognition);
    render(<AskChat companyName="Test Co" />);
    fireEvent.click(screen.getByRole('button', { name: /Ask about this company/i }));
    fireEvent.click(screen.getByRole('button', { name: /Listening/i }));
    const orb = screen.getByRole('dialog', { name: /Listening/i });
    expect(orb).toBeInTheDocument();
    fireEvent.click(within(orb).getByRole('button', { name: 'Stop' }));
    expect(screen.queryByRole('dialog', { name: /Listening/i })).not.toBeInTheDocument();
  });

  it('provides an Escape shortcut for the speaking screen', () => {
    const stop = vi.fn();
    render(<VoiceOrb mode="speaking" onStop={stop} />);
    const dialog = screen.getByRole('dialog', { name: /Speaking/i });
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(stop).toHaveBeenCalledOnce();
  });
});
