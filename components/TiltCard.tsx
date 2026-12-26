'use client';

import { useRef } from 'react';

// Tilts toward the mouse. Stays flat on touch screens, with reduced motion, and while typing.
export default function TiltCard({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  const tilt = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', `${x * 100}%`);
    el.style.setProperty('--my', `${y * 100}%`);
    const busy = el.contains(document.activeElement) && document.activeElement?.matches('textarea, input');
    el.style.setProperty('--rx', busy ? '0deg' : `${(0.5 - y) * 4}deg`);
    el.style.setProperty('--ry', busy ? '0deg' : `${(x - 0.5) * 5}deg`);
  };

  const reset = () => {
    ref.current?.style.setProperty('--rx', '0deg');
    ref.current?.style.setProperty('--ry', '0deg');
  };

  return (
    <div ref={ref} onPointerMove={tilt} onPointerLeave={reset} className="glass-card p-6 sm:p-8 lg:p-10">
      {children}
    </div>
  );
}
