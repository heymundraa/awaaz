import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(command: 'get' | 'incr') {
  if (!url || !token) return NextResponse.json({ error: 'Visitor counter is not set up' }, { status: 503 });
  const res = await fetch(`${url}/${command}/visitors`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!res.ok) return NextResponse.json({ error: 'Counter unavailable' }, { status: 502 });
  const { result } = await res.json();
  return NextResponse.json({ count: Number(result ?? 0) });
}

export const GET = () => redis('get');

export function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (!origin || new URL(origin).host !== request.headers.get('host')) {
    return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
  }
  return redis('incr');
}
