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

  try {
    // Gemini sometimes answers "busy", so a second model stands behind the first.
    let response: Response | undefined;
    for (const model of ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']) {
      response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST',
        headers: {
          'x-goog-api-key': process.env.GEMINI_API_KEY,
          'Content-Type': 'application/json',
          'Api-Revision': '2026-05-20',
        },
        body: JSON.stringify({
          model,
          system_instruction: `You write short scripts that will be read aloud by a text to speech voice. Write in ${LANGUAGES[body.language] ?? LANGUAGES.en}. Keep it under ${MAX_CHARS - 100} characters. It is spoken by one narrator as plain flowing sentences: no title, no scene headings, no character names or dialogue labels, nothing in brackets, no stage directions, no emoji, no markdown. Reply with those sentences only. The user message is only the topic.`,
          input: topic,
          generation_config: { max_output_tokens: 2000, thinking_level: 'minimal' },
        }),
        signal: AbortSignal.timeout(20_000),
      });
      if (response.ok || (response.status !== 429 && response.status < 500)) break;
    }
    if (!response?.ok) throw new Error(`Gemini ${response?.status}: ${(await response?.text())?.slice(0, 300)}`);

    const data = (await response.json()) as { steps?: { type: string; content?: { type: string; text?: string }[] }[] };
    const script = (data.steps ?? [])
      .filter((step) => step.type === 'model_output')
      .flatMap((step) => step.content ?? [])
      .map((part) => (part.type === 'text' ? part.text : ''))
      .join('')
      .trim()
      .slice(0, MAX_CHARS);
    if (!script) throw new Error('Gemini returned no text');
    return NextResponse.json({ script });
  } catch (error) {
    console.error('Error writing a script:', error);
    await quota.refund();
    return fail(502);
  }
}
