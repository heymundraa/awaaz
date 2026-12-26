'use client';

import { useEffect, useRef, useState } from 'react';
import { useLang } from '@/lib/i18n';

// A short radio "tune in" and chime, synthesised so no audio file is needed.
function play(ctx: AudioContext) {
  const t = ctx.currentTime + 0.02;
  const out = ctx.createGain();
  out.gain.value = 0.22;
  out.connect(ctx.destination);

  const noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = noise;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 7;
  band.frequency.setValueAtTime(350, t);
  band.frequency.exponentialRampToValueAtTime(3200, t + 0.45);
  const fade = ctx.createGain();
  fade.gain.setValueAtTime(0.9, t);
  fade.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
  source.connect(band).connect(fade).connect(out);
  source.start(t);

  [523.25, 659.25, 783.99].forEach((freq, i) => {
    const start = t + 0.42 + i * 0.11;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, start);
    env.gain.exponentialRampToValueAtTime(0.8, start + 0.02);
    env.gain.exponentialRampToValueAtTime(0.001, start + 0.9);
    osc.connect(env).connect(out);
    osc.start(start);
    osc.stop(start + 1);
  });
}

// The dry clack of a tape machine key.
function click(ctx: AudioContext) {
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'square';
  osc.frequency.setValueAtTime(190, t);
  osc.frequency.exponentialRampToValueAtTime(60, t + 0.05);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.12, t);
  env.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
  osc.connect(env).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.07);
}

export default function StartSound() {
  const [on, setOn] = useState(true);
  const context = useRef<AudioContext | null>(null);
  const { t } = useLang();

  useEffect(() => {
    const press = (e: Event) => {
      const ctx = context.current;
      if (!on || ctx?.state !== 'running') return;
      if ((e.target as Element).closest?.('.key, .tab, .record')) click(ctx);
    };
    document.addEventListener('click', press);
    return () => document.removeEventListener('click', press);
  }, [on]);

  useEffect(() => {
    if (localStorage.getItem('sound') === 'off') {
      setOn(false);
      context.current = new AudioContext();
      context.current.resume().catch(() => {});
      return;
    }
    const ctx = new AudioContext();
    context.current = ctx;
    let played = false;
    const events = ['pointerdown', 'keydown'] as const;
    const stop = () => events.forEach((e) => window.removeEventListener(e, start));
    // Browsers usually block sound until the first tap or key press, so wait for it if needed.
    const start = () => {
      ctx.resume().then(() => {
        if (played || ctx.state !== 'running' || localStorage.getItem('sound') === 'off') return;
        played = true;
        play(ctx);
        stop();
      }).catch(() => {});
    };
    events.forEach((e) => window.addEventListener(e, start));
    start();
    return () => {
      stop();
      ctx.close();
    };
  }, []);

  const toggle = () => {
    const next = !on;
    setOn(next);
    localStorage.setItem('sound', next ? 'on' : 'off');
    if (next) {
      const ctx = context.current?.state === 'closed' || !context.current ? new AudioContext() : context.current;
      context.current = ctx;
      ctx.resume().then(() => play(ctx));
    }
  };

  return (
    <button type="button" onClick={toggle} aria-pressed={on} className="pill">
      {on ? t.soundOn : t.soundOff}
    </button>
  );
}
