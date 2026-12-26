import { NextRequest, NextResponse } from 'next/server';
import { LANGUAGES, writeText } from '@/lib/gemini';
import { hasRedis, pipeline } from '@/lib/redis';

export const dynamic = 'force-dynamic';

// One line per language per day (Indian date), written once and shared by everyone.
export async function GET(request: NextRequest) {
  const asked = request.nextUrl.searchParams.get('lang') ?? 'en';
  const lang = Object.hasOwn(LANGUAGES, asked) ? asked : 'en';
  const none = NextResponse.json({ line: null });
  if (!hasRedis || !process.env.GEMINI_API_KEY) return none;

  const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const key = `daily:${day}:${lang}`;
  try {
    const [saved] = await pipeline([['GET', key]]);
    if (typeof saved.result === 'string') return NextResponse.json({ line: saved.result });

    // Only one request writes it; the rest show nothing for that moment.
    const [lock] = await pipeline([['SET', `${key}:lock`, 1, 'EX', 300, 'NX']]);
    if (lock.result !== 'OK') return none;

    const line = (
      await writeText(
        `Write one original two-line thought or shayari to be read aloud, under 160 characters, in ${LANGUAGES[lang]}. No quotes from real people, no title, no emoji, no markdown. Reply with the lines only.`,
        `Date: ${day}`,
      )
    ).slice(0, 200);
    await pipeline([['SET', key, line, 'EX', 172800]]);
    return NextResponse.json({ line });
  } catch (error) {
    console.error('Could not get the daily line:', error);
    return none;
  }
}
