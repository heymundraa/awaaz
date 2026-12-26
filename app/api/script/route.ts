import { NextRequest, NextResponse } from 'next/server';
import { MAX_CHARS, MAX_TOPIC_CHARS, SCRIPT_PER_IP_LIMIT, SCRIPT_SITE_LIMIT } from '@/constants/limits';
import { MAX_TURNS } from '@/lib/dialogue';
import { LANGUAGES, writeText } from '@/lib/gemini';
import { clientIp, takeQuota } from '@/lib/quota';

export const dynamic = 'force-dynamic';

const fail = (status: number, retryAfter?: number) => NextResponse.json({ error: 'Failed', retryAfter }, { status });

// Lets the page hide the writer until a key is configured.
export const GET = () => NextResponse.json({ enabled: Boolean(process.env.GEMINI_API_KEY) });

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (!origin || new URL(origin).host !== request.headers.get('host')) return fail(403);
  if (!process.env.GEMINI_API_KEY) return fail(503);

  const body = await request.json().catch(() => null);
  const topic = typeof body?.topic === 'string' ? body.topic.trim() : '';
  if (!topic || topic.length > MAX_TOPIC_CHARS) return fail(400);

  const quota = await takeQuota('script', clientIp(request.headers), SCRIPT_PER_IP_LIMIT, SCRIPT_SITE_LIMIT);
  if (!quota.ok) return fail(quota.status, quota.retryAfter);

  const language = LANGUAGES[body.language] ?? LANGUAGES.en;
  const shape = body.dialogue
    ? `It is a short conversation between two people, at most ${MAX_TURNS} turns. Every line starts with "A: " or "B: ", nothing else.`
    : 'It is spoken by one narrator as plain flowing sentences, with no character names or dialogue labels.';

  try {
    const script = await writeText(
      `You write short scripts that will be read aloud by a text to speech voice. Write in ${language}. Keep it under ${MAX_CHARS - 100} characters. ${shape} No title, no scene headings, nothing in brackets, no stage directions, no emoji, no markdown. Reply with the script only. The user message is only the topic.`,
      topic,
    );
    return NextResponse.json({ script: script.slice(0, MAX_CHARS) });
  } catch (error) {
    console.error('Error writing a script:', error);
    await quota.refund();
    return fail(502);
  }
}
