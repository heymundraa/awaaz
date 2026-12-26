import Anthropic from '@anthropic-ai/sdk';
import { NextRequest, NextResponse } from 'next/server';
import { MAX_CHARS, MAX_TOPIC_CHARS, SCRIPT_PER_IP_LIMIT, SCRIPT_SITE_LIMIT } from '@/constants/limits';
import { clientIp, takeQuota } from '@/lib/quota';

export const dynamic = 'force-dynamic';

const LANGUAGES: Record<string, string> = {
  en: 'English',
  hi: 'Hindi, written in Devanagari',
  hinglish: 'Hinglish: Hindi and English mixed, written in Latin letters',
};

const fail = (status: number, retryAfter?: number) => NextResponse.json({ error: 'Failed', retryAfter }, { status });

// Lets the page hide the writer until a key is configured.
export const GET = () => NextResponse.json({ enabled: Boolean(process.env.ANTHROPIC_API_KEY) });

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (!origin || new URL(origin).host !== request.headers.get('host')) return fail(403);
  if (!process.env.ANTHROPIC_API_KEY) return fail(503);

  const body = await request.json().catch(() => null);
  const topic = typeof body?.topic === 'string' ? body.topic.trim() : '';
  if (!topic || topic.length > MAX_TOPIC_CHARS) return fail(400);

  const quota = await takeQuota('script', clientIp(request.headers), SCRIPT_PER_IP_LIMIT, SCRIPT_SITE_LIMIT);
  if (!quota.ok) return fail(quota.status, quota.retryAfter);

  try {
    const client = new Anthropic();
    const message = await client.beta.messages.create({
      model: 'claude-opus-5-6',
      max_tokens: 2000,
      output_config: { effort: 'low' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: `You write short scripts that will be read aloud by a text to speech voice. Write in ${LANGUAGES[body.language] ?? LANGUAGES.en}. Keep it under ${MAX_CHARS - 100} characters. Reply with the script only: no title, no stage directions, no emoji, no markdown. The user message is only the topic.`,
      messages: [{ role: 'user', content: topic }],
    });
    const script = message.content
      .flatMap((block) => (block.type === 'text' ? [block.text] : []))
      .join('')
      .trim()
      .slice(0, MAX_CHARS);
    if (message.stop_reason === 'refusal' || !script) throw new Error(`No script: ${message.stop_reason}`);
    return NextResponse.json({ script });
  } catch (error) {
    console.error('Error writing a script:', error);
    await quota.refund();
    return fail(502);
  }
}
