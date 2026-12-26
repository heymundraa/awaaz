'use client';

import { useState, useRef, useEffect } from 'react';
import Logo from '@/components/Logo';
import VisitorCount from '@/components/VisitorCount';
import { MAX_CHARS, MAX_TOPIC_CHARS } from '@/constants/limits';
import ThemeToggle from '@/components/ThemeToggle';
import Deck from '@/components/Deck';
import LimitPopup from '@/components/LimitPopup';
import Fader from '@/components/Fader';
import StartSound from '@/components/StartSound';
import GitHubBar from '@/components/GitHubBar';
import { LANGS, useLang } from '@/lib/i18n';
import { VOICES } from '@/constants/voices';
import { MAX_TURNS, parseTurns } from '@/lib/dialogue';

const MOODS = {
  calm: { stability: 0.75, style: 0.15, speed: 0.92 },
  news: { stability: 0.85, style: 0, speed: 1.05 },
  ad: { stability: 0.3, style: 0.7, speed: 1.1 },
} as const;

interface VoiceSettings {
  voice_id: string;
  stability: number;
  style: number;
  speed: number;
}

export default function Home() {
  const { lang, t, setLang } = useLang();
  const [text, setText] = useState('"Hello world" is a great phrase to put yourself out there, try something new, and explore new possibilities.');
  const [loading, setLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [take, setTake] = useState<string | null>(null);
  const [error, setError] = useState<'enterText' | 'failed' | 'paused' | 'gone' | 'writeFailed' | 'tooMany' | null>(null);
  const [limit, setLimit] = useState<number | null>(null);
  const [writer, setWriter] = useState(false);
  const [topic, setTopic] = useState('');
  const [writing, setWriting] = useState(false);
  const [duo, setDuo] = useState(false);
  const [second, setSecond] = useState(VOICES[1].id);
  const [spoken, setSpoken] = useState({ script: '', voice: '' });
  const [daily, setDaily] = useState<string | null>(null);
  const [settings, setSettings] = useState<VoiceSettings>({
    voice_id: VOICES[0].id,
    stability: 0.5,
    style: 0.0,
    speed: 1.0,
  });
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preview = useRef<HTMLAudioElement | null>(null);

  // Auto-resize textarea based on content
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [text]);

  useEffect(() => {
    fetch('/api/script').then((r) => r.json()).then((d) => setWriter(Boolean(d.enabled))).catch(() => {});

    // Opened from a share link: load that recording onto the deck.
    const id = new URLSearchParams(location.search).get('take');
    if (!id) return;
    fetch(`/api/take?id=${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((saved) => {
        setAudioUrl(saved.audio);
        setTake(id);
        const shared = VOICES.find((v) => v.name === saved.voice);
        if (shared) setSettings((s) => ({ ...s, voice_id: shared.id }));
      })
      .catch(() => setError('gone'));
  }, []);

  useEffect(() => {
    setDaily(null);
    fetch(`/api/daily?lang=${lang}`).then((r) => r.json()).then((d) => setDaily(d.line)).catch(() => {});
  }, [lang]);

  const toggleDuo = () => {
    if (!duo) setText(t.dialogueSample);
    setDuo(!duo);
  };

  const post = (url: string, body: object) =>
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

  const handleGenerate = async () => {
    if (!text.trim()) return setError('enterText');
    if (duo && parseTurns(text).length > MAX_TURNS) return setError('tooMany');
    const spokenBy = [settings.voice_id, ...(duo ? [second] : [])].map((id) => VOICES.find((v) => v.id === id)?.name).join(' & ');
    setSpoken({ script: text, voice: spokenBy });
    setLoading(true);
    setError(null);
    setAudioUrl(null);
    setTake(null);
    try {
      const response = await post('/api/text-to-speech', { text, ...settings, voice2: duo ? second : undefined });
      const data = await response.json();
      if (response.status === 429) return setLimit(data.retryAfter);
      if (!response.ok) return setError(response.status === 503 ? 'paused' : 'failed');
      setAudioUrl(data.audio);
      setTake(data.take);
    } catch {
      setError('failed');
    } finally {
      setLoading(false);
    }
  };

  const handleWrite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || writing) return;
    setWriting(true);
    setError(null);
    try {
      const response = await post('/api/script', { topic, language: lang, dialogue: duo });
      const data = await response.json();
      if (response.status === 429) return setLimit(data.retryAfter);
      if (!response.ok) return setError('writeFailed');
      setText(data.script);
    } catch {
      setError('writeFailed');
    } finally {
      setWriting(false);
    }
  };

  // Pre-recorded files, so listening to a voice costs no credits.
  const hear = (id: string) => {
    preview.current?.pause();
    preview.current = new Audio(`/samples/${id}.mp3`);
    preview.current.play().catch(() => {});
  };

  const voice = VOICES.find((v) => v.id === settings.voice_id) ?? VOICES[0];

  return (
    <div className="room">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-5">
        <GitHubBar />
        <nav className="bar">
          <VisitorCount />
          <Logo />
          <div className="flex items-center justify-end gap-2">
            <div className="langs" role="group" aria-label="Language">
              {LANGS.map(([code, name]) => (
                <button key={code} type="button" aria-pressed={lang === code} onClick={() => setLang(code)}>{name}</button>
              ))}
            </div>
            <StartSound />
            <ThemeToggle />
          </div>
        </nav>

        <h1 className="headline">
          {t.head1}<br />
          <em>{t.head2}</em>
        </h1>

        {daily && (
          <aside className="daily">
            <strong>{t.daily}</strong>
            <p>{daily}</p>
            <button type="button" className="key" onClick={() => { setDuo(false); setText(daily); }}>{t.use}</button>
          </aside>
        )}

        <main className="deck">
          <Deck audioUrl={audioUrl} loading={loading} label={`${voice.name} · ${text.length} ${t.characters}`} take={take} script={spoken.script} voice={spoken.voice || voice.name} />

          <div className="deck-grid">
            <section className="paper" aria-label={t.script}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="text-input" className="title">{t.script}</label>
                <div className="flex flex-wrap gap-2">
                  {[[t.story, t.samples[0]], ['Hindi', 'नमस्ते! आज हम बात करेंगे कि आवाज़ से कहानी कैसे और भी दिलचस्प बन जाती है।'], ['Desi', 'Hello dosto! Aaj ek mast cheez dikhata hoon. Bas likho, voice chuno, aur suno.'], [t.demo, t.samples[1]]].map(([label, sample]) => (
                    <button key={label} type="button" onClick={() => setText(sample)} className="tab">
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              {writer && (
                <form className="writer" onSubmit={handleWrite}>
                  <input value={topic} onChange={(ev) => setTopic(ev.target.value)} maxLength={MAX_TOPIC_CHARS} placeholder={t.topic} aria-label={t.topic} />
                  <button type="submit" className="tab" disabled={writing || !topic.trim()}>{writing ? t.writing : t.write}</button>
                </form>
              )}
              {duo && <p className="count text-left">{t.twoHint}</p>}
              <textarea ref={textareaRef} id="text-input" maxLength={MAX_CHARS} value={text}
                onChange={(e) => setText(e.target.value)} placeholder={t.placeholder} />
              <p className="count">{text.length} / {MAX_CHARS}</p>
            </section>

            <section className="panel" aria-label={t.voice}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="title">{t.voice}</h2>
                <button type="button" className="key" aria-pressed={duo} onClick={toggleDuo}>{t.twoVoices}</button>
              </div>
              {duo && (
                <label className="second">
                  {t.second}
                  <select value={second} onChange={(e) => setSecond(e.target.value)}>
                    {VOICES.map((v) => <option key={v.id} value={v.id}>{v.name}{v.hindi ? ' · हिंदी' : ''}</option>)}
                  </select>
                </label>
              )}
              <div role="radiogroup" aria-label={t.voice}>
                {[true, false].map((hindi) => (
                  <div key={String(hindi)}>
                    <h3 className="group">{hindi ? 'हिंदी' : 'English'}</h3>
                    <div className="keys">
                      {VOICES.filter((v) => Boolean(v.hindi) === hindi).map((v) => (
                        <div key={v.id} className="voice-cell">
                          <button type="button" role="radio" aria-checked={v.id === settings.voice_id} title={v.description}
                            className="key" onClick={() => setSettings({ ...settings, voice_id: v.id })}>
                            {v.name}
                          </button>
                          <button type="button" className="hear" onClick={() => hear(v.id)} aria-label={`${t.hear}: ${v.name}`} title={t.hear}>▶</button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <h3 className="group">{t.moods}</h3>
              <div className="keys">
                {(Object.keys(MOODS) as (keyof typeof MOODS)[]).map((mood) => (
                  <button key={mood} type="button" className="key" onClick={() => setSettings({ ...settings, ...MOODS[mood] })}>{t[mood]}</button>
                ))}
              </div>
              <div className="mixer">
                <Fader label={t.stability} hint="Lower is more expressive" min={0} max={1} value={settings.stability}
                  onChange={(stability) => setSettings({ ...settings, stability })} />
                <Fader label={t.style} hint="Higher adds more emotion" min={0} max={1} value={settings.style}
                  onChange={(style) => setSettings({ ...settings, style })} />
                <Fader label={t.speed} hint="1.00 is normal" min={0.7} max={1.2} value={settings.speed}
                  onChange={(speed) => setSettings({ ...settings, speed })} />
              </div>
            </section>
          </div>

          {error && <p role="alert" className="alert">{t[error]}</p>}

          <button type="button" onClick={handleGenerate} disabled={loading || !text.trim()} className="record">
            <i aria-hidden="true" />
            {loading ? t.recording : t.record}
          </button>
        </main>

        {limit !== null && <LimitPopup seconds={limit} onClose={() => setLimit(null)} />}

        <p className="foot">
          {t.voicesBy} <a href="https://elevenlabs.io/" target="_blank" rel="noopener noreferrer">ElevenLabs</a> · {t.kept}
        </p>
      </div>
    </div>
  );
}
