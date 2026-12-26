'use client';

import { useEffect, useRef, useState } from 'react';

// Counts each browser once, then only reads the total.
export default function VisitorCount() {
  const [count, setCount] = useState<number | null>(null);
  const started = useRef(false);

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
    <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
      <span className="h-2 w-2 rounded-full bg-indigo-500" aria-hidden="true" />
      <span className="font-medium tabular-nums text-slate-900 dark:text-white">
        {count === null ? '—' : count.toLocaleString('en-IN')}
      </span>
      visitors
    </div>
  );
}
