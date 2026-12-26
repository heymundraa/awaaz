'use client';

import { useEffect, useRef, useState } from 'react';
import { useLang } from '@/lib/i18n';

// Counts each browser once, then only reads the total.
export default function VisitorCount() {
  const [count, setCount] = useState<number | null>(null);
  const started = useRef(false);
  const { t } = useLang();

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const seen = localStorage.getItem('counted') === '1';
    fetch('/api/visitors', { method: seen ? 'GET' : 'POST' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        setCount(data.count);
        localStorage.setItem('counted', '1');
      })
      .catch(() => {});
  }, []);

  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="h-2 w-2 rounded-full bg-[#e4572e]" aria-hidden="true" />
      <span className="font-semibold tabular-nums">
        {count === null ? '—' : count.toLocaleString('en-IN')}
      </span>
      {t.visitors}
    </div>
  );
}
