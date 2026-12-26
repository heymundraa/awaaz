'use client';

import { useEffect, useRef, useState } from 'react';
import { useLang } from '@/lib/i18n';
import { makeVideo } from '@/lib/video';

const time = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');

function Reel() {
  return (
    <svg viewBox="0 0 100 100" className="reel" aria-hidden="true">
      <circle cx="50" cy="50" r="48" className="reel-tape" />
      <circle cx="50" cy="50" r="30" className="reel-hub" />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <rect key={a} x="46" y="24" width="8" height="15" rx="4" className="reel-hole" transform={`rotate(${a} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="7" className="reel-hole" />
    </svg>
  );
}

interface Props {
  audioUrl: string | null;
  loading: boolean;
  label: string;
  take: string | null;
  script: string;
  voice: string;
}

export default function Deck({ audioUrl, loading, label, take, script, voice }: Props) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [now, setNow] = useState(0);
  const [length, setLength] = useState(0);
  const [copied, setCopied] = useState(false);
  const [filming, setFilming] = useState(false);
  const [filmFailed, setFilmFailed] = useState(false);
  const { t } = useLang();

  useEffect(() => {
    setPlaying(false);
    setNow(0);
    setLength(0);
    setCopied(false);
    setFilmFailed(false);
  }, [audioUrl]);

  const toggle = () => {
    const el = audio.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  const share = async () => {
    const url = `${location.origin}/?take=${take}`;
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ title: 'Awaaz', url }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(url).then(() => setCopied(true), () => window.prompt('Link', url));
  };

  const film = async () => {
    if (!audioUrl) return;
    audio.current?.pause();
    setFilming(true);
    setFilmFailed(false);
    try {
      const { blob, name } = await makeVideo(audioUrl, script, voice);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
    } catch (error) {
      console.error(error);
      setFilmFailed(true);
    } finally {
      setFilming(false);
    }
  };

  return (
    <div className={`cassette ${playing || loading || filming ? 'rolling' : ''}`}>
      <div className="window">
        <Reel />
        <div className="tape-label">
          <strong>{loading ? t.recording : audioUrl ? t.ready : t.blank}</strong>
          <span>{label}</span>
        </div>
        <Reel />
      </div>

      {audioUrl && (
        <div className="transport">
          <audio ref={audio} src={audioUrl} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)} onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => setLength(e.currentTarget.duration)} />
          <button type="button" onClick={toggle} className="key">{playing ? t.pause : t.play}</button>
          <input type="range" min={0} max={length || 0} step={0.1} value={now} aria-label="Position"
            onChange={(e) => { const v = Number(e.target.value); if (audio.current) audio.current.currentTime = v; setNow(v); }} />
          <span className="clock">{time(now)} / {time(length)}</span>
          <a href={audioUrl} download="awaaz.mp3" className="key">{t.save}</a>
          {take && <button type="button" onClick={share} className="key">{copied ? t.copied : t.share}</button>}
          <button type="button" onClick={film} disabled={filming} className="key">{filming ? t.filming : t.video}</button>
          {filmFailed && <span role="alert" className="clock">{t.videoFailed}</span>}
        </div>
      )}
    </div>
  );
}
