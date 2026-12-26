'use client';

import { useState, useRef, useEffect } from 'react';
import Logo from '@/components/Logo';
import VisitorCount from '@/components/VisitorCount';
import { MAX_CHARS } from '@/constants/limits';
import ThemeToggle from '@/components/ThemeToggle';
import Deck from '@/components/Deck';
import LimitPopup from '@/components/LimitPopup';
import Fader from '@/components/Fader';
import StartSound from '@/components/StartSound';
import { VOICES } from '@/constants/voices';

interface VoiceSettings {
  voice_id: string;
  stability: number;
  style: number;
  speed: number;
}

const SAMPLES = [
  { label: 'Story', text: 'The lighthouse had been dark for forty years. Tonight, at exactly nine, its lamp turned on by itself.' },
  { label: 'Hindi', text: 'नमस्ते! आज हम बात करेंगे कि आवाज़ से कहानी कैसे और भी दिलचस्प बन जाती है।' },
  { label: 'Product demo', text: 'Meet your new assistant. Type anything, pick a voice, and hear it in seconds.' },
];

export default function Home() {
  const [text, setText] = useState('"Hello world" is a great phrase to put yourself out there, try something new, and explore new possibilities. You never know what you might find or how surprised you might be. Here\'s to risk-taking, exploration, and saying hello to the world. Cheers.');
  const [loading, setLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState<{ message: string; seconds: number } | null>(null);
  const [settings, setSettings] = useState<VoiceSettings>({
    voice_id: '21m00Tcm4TlvDq8ikWAM',
    stability: 0.5,
    style: 0.0,
    speed: 1.0,
  });
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea based on content
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [text]);

  const handleGenerate = async () => {
    if (!text.trim()) {
      setError('Please enter some text');
      return;
    }

    setLoading(true);
    setError(null);
    setAudioUrl(null);

    try {
      const response = await fetch('/api/text-to-speech', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          ...settings,
        }),
      });

      const data = await response.json();

      if (response.status === 429) {
        setLimit({ message: data.error, seconds: data.retryAfter });
        return;
      }

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate speech');
      }

      setAudioUrl(data.audio);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const voice = VOICES.find((v) => v.id === settings.voice_id) ?? VOICES[0];

  return (
    <div className="room">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-5">
        <nav className="bar">
          <VisitorCount />
          <Logo />
          <div className="flex items-center justify-end gap-2">
            <StartSound />
            <ThemeToggle />
          </div>
        </nav>

        <h1 className="headline">
          Write it down.<br />
          <em>Press record.</em>
        </h1>

        <main className="deck">
          <Deck audioUrl={audioUrl} loading={loading} label={`${voice.name} · ${text.length} characters`} />

          <div className="deck-grid">
            <section className="paper" aria-label="Script">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="text-input" className="title">Script</label>
                <div className="flex flex-wrap gap-2">
                  {SAMPLES.map((sample) => (
                    <button key={sample.label} type="button" onClick={() => setText(sample.text)} className="tab">
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>
              <textarea ref={textareaRef} id="text-input" maxLength={MAX_CHARS} value={text}
                onChange={(e) => setText(e.target.value)} placeholder="Type or paste text here" />
              <p className="count">{text.length} / {MAX_CHARS}</p>
            </section>

            <section className="panel" aria-label="Sound">
              <h2 className="title">Voice</h2>
              <div className="keys" role="radiogroup" aria-label="Voice">
                {VOICES.map((v) => (
                  <button key={v.id} type="button" role="radio" aria-checked={v.id === settings.voice_id}
                    title={v.description} className="key" onClick={() => setSettings({ ...settings, voice_id: v.id })}>
                    {v.name}
                  </button>
                ))}
              </div>
              <div className="mixer">
                <Fader label="Stability" hint="Lower is more expressive" min={0} max={1} value={settings.stability}
                  onChange={(stability) => setSettings({ ...settings, stability })} />
                <Fader label="Style" hint="Higher adds more emotion" min={0} max={1} value={settings.style}
                  onChange={(style) => setSettings({ ...settings, style })} />
                <Fader label="Speed" hint="1.00 is normal" min={0.7} max={1.2} value={settings.speed}
                  onChange={(speed) => setSettings({ ...settings, speed })} />
              </div>
            </section>
          </div>

          {error && <p role="alert" className="alert">{error}</p>}

          <button type="button" onClick={handleGenerate} disabled={loading || !text.trim()} className="record">
            <i aria-hidden="true" />
            {loading ? 'Recording…' : 'Record speech'}
          </button>
        </main>

        {limit && <LimitPopup message={limit.message} seconds={limit.seconds} onClose={() => setLimit(null)} />}

        <p className="foot">
          Voices by <a href="https://elevenlabs.io/" target="_blank" rel="noopener noreferrer">ElevenLabs</a>
        </p>
      </div>
    </div>
  );
}
