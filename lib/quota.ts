import { createHash } from 'node:crypto';
import { LIMIT_WINDOW_SECONDS, PER_IP_LIMIT, SITE_DAILY_LIMIT } from '@/constants/limits';

const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

async function pipeline(commands: (string | number)[][]) {
  const res = await fetch(`${url}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(commands),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Redis ${res.status}`);
  return (await res.json()) as { result: number; error?: string }[];
}

// Counts one use of a key and reports how long until it resets.
async function hit(key: string) {
  const [, count, ttl] = await pipeline([
    ['SET', key, 0, 'EX', LIMIT_WINDOW_SECONDS, 'NX'],
    ['INCR', key],
    ['TTL', key],
  ]);
  if (count.error) throw new Error(count.error);
  return { count: count.result, retryAfter: Math.max(ttl.result, 1) };
}

export type Quota =
  | { ok: true; refund: () => Promise<void> }
  | { ok: false; status: 429 | 503; error: string; retryAfter?: number };

export async function takeQuota(ip: string): Promise<Quota> {
  if (!url || !token) {
    // Without a counter the live site refuses, so credits stay safe. Local development is allowed.
    return process.env.VERCEL
      ? { ok: false, status: 503, error: 'Speech is paused for now' }
      : { ok: true, refund: async () => {} };
  }

  // The IP is stored only as a hash, and expires with the window.
  const mine = `tts:ip:${createHash('sha256').update(ip).digest('hex').slice(0, 24)}`;
  const site = 'tts:site';
  const refund = async (keys: string[]) => {
    await pipeline(keys.map((k) => ['DECR', k])).catch(() => {});
  };

  try {
    const user = await hit(mine);
    if (user.count > PER_IP_LIMIT) {
      return { ok: false, status: 429, retryAfter: user.retryAfter, error: `You have used your ${PER_IP_LIMIT} free recordings` };
    }
    const all = await hit(site);
    if (all.count > SITE_DAILY_LIMIT) {
      await refund([mine]);
      return { ok: false, status: 429, retryAfter: all.retryAfter, error: 'Today’s recordings for this site are used up' };
    }
    return { ok: true, refund: () => refund([mine, site]) };
  } catch (error) {
    console.error('Quota check failed:', error);
    return { ok: false, status: 503, error: 'Speech is paused for now' };
  }
}
