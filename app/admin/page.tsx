'use client';

import { useState } from 'react';
import { SITE_DAILY_LIMIT } from '@/constants/limits';

interface Stats {
  total: number;
  today: number;
  visitors: number;
  voices: [string, number][];
  credits: { used: number; limit: number; resets: number } | null;
}

export default function Admin() {
  const [key, setKey] = useState('');
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');

  const load = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/stats', { headers: { 'x-admin-key': key.trim() } });
    if (res.ok) setStats(await res.json());
    else setError(res.status === 401 ? 'Wrong key' : 'Could not load the numbers');
  };

  const top = Math.max(1, ...(stats?.voices.map((v) => v[1]) ?? []));

  return (
    <main className="admin">
      <h1>Awaaz numbers</h1>
      <form onSubmit={load}>
        <input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Admin key" aria-label="Admin key" />
        <button type="submit" className="key">Show</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {stats && (
        <>
          <dl>
            <div><dt>Recordings made</dt><dd>{stats.total}</dd></div>
            <div><dt>Last 24 hours</dt><dd>{stats.today} / {SITE_DAILY_LIMIT}</dd></div>
            <div><dt>Visitors</dt><dd>{stats.visitors}</dd></div>
            {stats.credits && (
              <div>
                <dt>Credits left, resets {new Date(stats.credits.resets * 1000).toLocaleDateString('en-IN')}</dt>
                <dd>{(stats.credits.limit - stats.credits.used).toLocaleString('en-IN')}</dd>
              </div>
            )}
          </dl>
          <h2>Voices used</h2>
          {stats.voices.length === 0 && <p>No recordings counted yet.</p>}
          <ul>
            {stats.voices.map(([name, count]) => (
              <li key={name}><span>{name}</span><i style={{ width: `${(count / top) * 100}%` }} /><b>{count}</b></li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
