import { createHash } from 'node:crypto';
import { LIMIT_WINDOW_SECONDS } from '@/constants/limits';
import { hasRedis, pipeline } from '@/lib/redis';

export type Quota =
  | { ok: true; refund: () => Promise<void> }
  | { ok: false; status: 429 | 503; retryAfter?: number };

// Counts one use of a key and reports how long until it resets.
async function hit(key: string) {
  const [, count, ttl] = await pipeline([
    ['SET', key, 0, 'EX', LIMIT_WINDOW_SECONDS, 'NX'],
    ['INCR', key],
    ['TTL', key],
  ]);
  if (count.error) throw new Error(count.error);
  return { count: Number(count.result), retryAfter: Math.max(Number(ttl.result), 1) };
}

export const clientIp = (headers: Headers) =>
  headers.get('x-real-ip') ?? headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';

export async function takeQuota(kind: 'tts' | 'script', ip: string, perIp: number, perSite: number): Promise<Quota> {
  if (!hasRedis) {
    // Without a counter the live site refuses, so credits stay safe. Local development is allowed.
    return process.env.VERCEL ? { ok: false, status: 503 } : { ok: true, refund: async () => {} };
  }

  // The IP is stored only as a hash, and expires with the window.
  const mine = `${kind}:ip:${createHash('sha256').update(ip).digest('hex').slice(0, 24)}`;
  const site = `${kind}:site`;
  const refund = async (keys: string[]) => {
    await pipeline(keys.map((k) => ['DECR', k])).catch(() => {});
  };

  try {
    const user = await hit(mine);
    if (user.count > perIp) return { ok: false, status: 429, retryAfter: user.retryAfter };
    const all = await hit(site);
    if (all.count > perSite) {
      await refund([mine]);
      return { ok: false, status: 429, retryAfter: all.retryAfter };
    }
    return { ok: true, refund: () => refund([mine, site]) };
  } catch (error) {
    console.error('Quota check failed:', error);
    return { ok: false, status: 503 };
  }
}
