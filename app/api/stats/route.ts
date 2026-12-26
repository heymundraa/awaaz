import { timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { hasRedis, pipeline } from '@/lib/redis';

export const dynamic = 'force-dynamic';

function allowed(given: string) {
  const key = Buffer.from(process.env.ADMIN_KEY ?? '');
  const tried = Buffer.from(given);
  return key.length > 0 && key.length === tried.length && timingSafeEqual(key, tried);
}

async function credits() {
  try {
    const res = await fetch('https://api.elevenlabs.io/v1/user/subscription', {
      headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY ?? '' },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const d = await res.json();
    return { used: d.character_count, limit: d.character_limit, resets: d.next_character_count_reset_unix };
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  if (!allowed(request.headers.get('x-admin-key') ?? '')) return NextResponse.json({ error: 'Wrong key' }, { status: 401 });
  if (!hasRedis) return NextResponse.json({ error: 'No database' }, { status: 503 });

  const [total, today, visitors, voices] = await pipeline([
    ['GET', 'tts:stats:total'],
    ['GET', 'tts:site'],
    ['GET', 'visitors'],
    ['HGETALL', 'tts:stats:voices'],
  ]);
  const flat = (voices.result ?? []) as string[];
  const byVoice: [string, number][] = [];
  for (let i = 0; i < flat.length; i += 2) byVoice.push([flat[i], Number(flat[i + 1])]);

  return NextResponse.json({
    total: Number(total.result ?? 0),
    today: Number(today.result ?? 0),
    visitors: Number(visitors.result ?? 0),
    voices: byVoice.sort((a, b) => b[1] - a[1]),
    credits: await credits(),
  });
}
