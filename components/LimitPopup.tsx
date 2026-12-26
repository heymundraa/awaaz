'use client';

import { useEffect, useRef, useState } from 'react';
import { useLang } from '@/lib/i18n';

const clock = (s: number) =>
  [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':');

export default function LimitPopup({ seconds, onClose }: { seconds: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [left, setLeft] = useState(seconds);
  const { t } = useLang();

  useEffect(() => {
    ref.current?.showModal();
    const end = Date.now() + seconds * 1000;
    const timer = setInterval(() => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000))), 1000);
    return () => clearInterval(timer);
  }, [seconds]);

  return (
    <dialog ref={ref} onClose={onClose} className="popup" aria-labelledby="limit-title">
      <h2 id="limit-title">{t.limitTitle}</h2>
      <p>{t.limitText}</p>
      <output>{clock(left)}</output>
      <button type="button" className="key" onClick={() => ref.current?.close()}>{t.okay}</button>
    </dialog>
  );
}
