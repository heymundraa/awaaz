import { NextRequest, NextResponse } from 'next/server';
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import { VOICES } from '@/constants/voices';
import { MAX_CHARS } from '@/constants/limits';
import { takeQuota } from '@/lib/quota';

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

  const voiceId = VOICES.find((v) => v.id === body.voice_id)?.id ?? VOICES[0].id;

  const ip = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
  const quota = await takeQuota(ip);
  if (!quota.ok) return NextResponse.json({ error: quota.error, retryAfter: quota.retryAfter }, { status: quota.status });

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
    await quota.refund(); // a failed recording does not count
    return fail('Could not generate speech. Please try again.', 502);
  }
}
