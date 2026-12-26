import { NextRequest, NextResponse } from 'next/server';
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import { VOICES } from '@/constants/voices';
import { MAX_CHARS, PER_IP_LIMIT, SITE_DAILY_LIMIT } from '@/constants/limits';
import { clientIp, takeQuota } from '@/lib/quota';
import { readTake, saveTake, takeId } from '@/lib/takes';
import { MAX_TURNS, parseTurns } from '@/lib/dialogue';
import { countRecording } from '@/lib/stats';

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

  const voice = VOICES.find((v) => v.id === body.voice_id) ?? VOICES[0];
  const voiceSettings = {
    stability: clamp(body.stability, 0, 1, 0.5),
    style: clamp(body.style, 0, 1, 0),
    speed: clamp(body.speed, 0.7, 1.2, 1),
  };

  // With a second voice, each A: or B: line is spoken by its own voice.
  const second = VOICES.find((v) => v.id === body.voice2);
  const turns = second ? parseTurns(text) : [];
  if (turns.length > MAX_TURNS) return fail(`Use at most ${MAX_TURNS} turns`, 400);
  if (second && !turns.length) return fail('Text is required', 400);
  const parts = second
    ? turns.map((turn) => ({ voice: turn.speaker === 'B' ? second : voice, text: turn.text }))
    : [{ voice, text }];
  const names = [...new Set(parts.map((part) => part.voice.name))];

  // The same text, voice and settings was recorded before: replay it for free.
  const id = takeId(text, voice.id, voiceSettings.stability, voiceSettings.style, voiceSettings.speed, ...(second ? [second.id] : []));
  const saved = await readTake(id);
  if (saved) return NextResponse.json({ audio: saved.audio, take: id });

  const quota = await takeQuota('tts', clientIp(request.headers), PER_IP_LIMIT, SITE_DAILY_LIMIT);
  if (!quota.ok) return NextResponse.json({ error: 'Limit reached', retryAfter: quota.retryAfter }, { status: quota.status });

  try {
    const elevenlabs = new ElevenLabsClient({ apiKey });
    // MP3 frames can be joined end to end, so the turns play as one recording.
    const buffers: Buffer[] = [];
    for (const part of parts) {
      const audio = await elevenlabs.textToSpeech.convert(part.voice.id, {
        text: part.text,
        modelId: 'eleven_multilingual_v2',
        voiceSettings,
      });
      buffers.push(Buffer.from(await new Response(audio).arrayBuffer()));
    }
    const buffer = Buffer.concat(buffers);
    const url = `data:audio/mpeg;base64,${buffer.toString('base64')}`;
    const kept = await saveTake(id, { audio: url, voice: voice.name });
    await countRecording(names);
    return NextResponse.json({ audio: url, take: kept ? id : null });
  } catch (error) {
    console.error('Error generating speech:', error);
    await quota.refund(); // a failed recording does not count
    return fail('Could not generate speech. Please try again.', 502);
  }
}
