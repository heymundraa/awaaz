import { NextRequest, NextResponse } from 'next/server';
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import { VOICES } from '@/constants/voices';
import { MAX_CHARS } from '@/constants/limits';

// Best-effort limit: kept in memory, so each server instance counts separately.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;
const hits = new Map<string, number[]>();

function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) return true;
  hits.set(ip, [...recent, now]);
  return false;
}

const clamp = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== request.headers.get('host')) return fail('Not allowed', 403);

  const body = await request.json().catch(() => null);
  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  if (!text) return fail('Text is required', 400);
  if (text.length > MAX_CHARS) return fail(`Keep the text under ${MAX_CHARS} characters`, 400);

  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) return fail('ElevenLabs API key is not configured', 503);

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
  if (limited(ip)) return fail('Too many requests. Try again in a few minutes.', 429);

  const voiceId = VOICES.find((v) => v.id === body.voice_id)?.id ?? VOICES[0].id;

  try {
    const elevenlabs = new ElevenLabsClient({ apiKey });
    const audio = await elevenlabs.textToSpeech.convert(voiceId, {
      text,
      modelId: 'eleven_multilingual_v2',
      voiceSettings: {
        stability: clamp(body.stability, 0, 1, 0.5),
        style: clamp(body.style, 0, 1, 0),
        speed: clamp(body.speed, 0.7, 1.2, 1),
      },
    });
    const buffer = Buffer.from(await new Response(audio).arrayBuffer());
    return NextResponse.json({ audio: `data:audio/mpeg;base64,${buffer.toString('base64')}` });
  } catch (error) {
    console.error('Error generating speech:', error);
    return fail('Could not generate speech. Please try again.', 502);
  }
}
