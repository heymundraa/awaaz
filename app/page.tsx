'use client';

import { useState, useRef, useEffect } from 'react';
import VoicePicker from '@/components/VoicePicker';
import Slider from '@/components/Slider';
import Wave from '@/components/Wave';
import VisitorCount from '@/components/VisitorCount';
import { MAX_CHARS } from '@/constants/limits';
import AudioPlayer from '@/components/AudioPlayer';
import ThemeToggle from '@/components/ThemeToggle';
import TiltCard from '@/components/TiltCard';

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="scene fixed inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div className="orb o1"></div>
        <div className="orb o2"></div>
        <div className="orb o3"></div>
      </div>

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6">
        <nav className="nav">
          <VisitorCount />
          <a href="https://elevenlabs.io/" target="_blank" rel="noopener noreferrer" className="hover:opacity-80">
            <img src="/logos/elevenlabs.png" alt="ElevenLabs" className="w-28 h-auto dark:hidden" />
            <img src="/logos/dark/elevenlabs.png" alt="ElevenLabs" className="w-28 h-auto hidden dark:block" />
          </a>
          <div className="justify-self-end">
            <ThemeToggle />
          </div>
        </nav>

        <div className="mt-8 mb-8 text-center">
          <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Give your words <span className="text-indigo-600 dark:text-indigo-400">a voice</span>
          </h1>
          <p className="mt-3 text-base sm:text-lg text-slate-600 dark:text-slate-400">
            Type, pick one of nine voices, and listen.
          </p>
          <Wave active={loading} />
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr] items-start">
          <TiltCard>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <label htmlFor="text-input" className="text-sm font-medium text-slate-700 dark:text-slate-300">Your text</label>
              <div className="flex flex-wrap gap-2">
                {SAMPLES.map((sample) => (
                  <button key={sample.label} type="button" onClick={() => setText(sample.text)} className="chip">
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              ref={textareaRef}
              id="text-input"
              maxLength={MAX_CHARS}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type or paste text here"
              className="w-full min-h-56 px-5 py-4 text-lg leading-relaxed rounded-2xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-slate-950/50 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none overflow-hidden"
            />
            <div className="mt-2 text-right text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {text.length} / {MAX_CHARS}
            </div>

            {error && (
              <p role="alert" className="mt-4 rounded-xl border border-red-300/60 dark:border-red-500/30 bg-red-50/80 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
                {error}
              </p>
            )}

            <button
              onClick={handleGenerate}
              disabled={loading || !text.trim()}
              className="btn-3d mt-5 w-full rounded-2xl bg-indigo-600 py-4 text-base font-semibold text-white transition-all focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 dark:focus:ring-offset-slate-900 disabled:bg-slate-400 disabled:cursor-not-allowed"
            >
              {loading ? 'Generating…' : 'Generate speech'}
            </button>

            {audioUrl && (
              <div className="mt-8 animate-in">
                <AudioPlayer audioUrl={audioUrl} />
              </div>
            )}
          </TiltCard>

          <TiltCard>
            <h2 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">Voice</h2>
            <VoicePicker value={settings.voice_id} onChange={(voice_id) => setSettings({ ...settings, voice_id })} />
            <div className="mt-6 space-y-5">
              <Slider label="Stability" hint="Lower is more expressive" min={0} max={1} value={settings.stability}
                onChange={(stability) => setSettings({ ...settings, stability })} />
              <Slider label="Style" hint="Higher adds more emotion" min={0} max={1} value={settings.style}
                onChange={(style) => setSettings({ ...settings, style })} />
              <Slider label="Speed" hint="1.00 is normal" min={0.7} max={1.2} value={settings.speed}
                onChange={(speed) => setSettings({ ...settings, speed })} />
            </div>
          </TiltCard>
        </div>
      </div>
    </div>
  );
}
