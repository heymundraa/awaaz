'use client';

import { useEffect, useRef, useState } from 'react';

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
}

export default function Deck({ audioUrl, loading, label }: Props) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [now, setNow] = useState(0);
  const [length, setLength] = useState(0);

  useEffect(() => {
    setPlaying(false);
    setNow(0);
    setLength(0);
  }, [audioUrl]);

  const toggle = () => {
    const el = audio.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  return (
    <div className={`cassette ${playing || loading ? 'rolling' : ''}`}>
      <div className="window">
        <Reel />
        <div className="tape-label">
          <strong>{loading ? 'Recording…' : audioUrl ? 'Your take is ready' : 'Blank tape'}</strong>
          <span>{label}</span>
        </div>
        <Reel />
      </div>

      {audioUrl && (
        <div className="transport">
          <audio ref={audio} src={audioUrl} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)} onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => setLength(e.currentTarget.duration)} />
          <button type="button" onClick={toggle} className="key">{playing ? 'Pause' : 'Play'}</button>
          <input type="range" min={0} max={length || 0} step={0.1} value={now} aria-label="Position"
            onChange={(e) => { const v = Number(e.target.value); if (audio.current) audio.current.currentTime = v; setNow(v); }} />
          <span className="clock">{time(now)} / {time(length)}</span>
          <a href={audioUrl} download="awaaz.mp3" className="key">Save</a>
        </div>
      )}
    </div>
  );
}
