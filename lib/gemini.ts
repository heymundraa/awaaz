const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];

// Gemini sometimes answers "busy", so a second model stands behind the first.
export async function writeText(system: string, input: string) {
  let response: Response | undefined;
  for (const model of MODELS) {
    response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: {
        'x-goog-api-key': process.env.GEMINI_API_KEY ?? '',
        'Content-Type': 'application/json',
        'Api-Revision': '2026-05-20',
      },
      body: JSON.stringify({
        model,
        system_instruction: system,
        input,
        generation_config: { max_output_tokens: 2000, thinking_level: 'minimal' },
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (response.ok || (response.status !== 429 && response.status < 500)) break;
  }
  if (!response?.ok) throw new Error(`Gemini ${response?.status}: ${(await response?.text())?.slice(0, 300)}`);

  const data = (await response.json()) as { steps?: { type: string; content?: { type: string; text?: string }[] }[] };
  const text = (data.steps ?? [])
    .filter((step) => step.type === 'model_output')
    .flatMap((step) => step.content ?? [])
    .map((part) => (part.type === 'text' ? part.text : ''))
    .join('')
    .trim();
  if (!text) throw new Error('Gemini returned no text');
  return text;
}

export const LANGUAGES: Record<string, string> = {
  en: 'English',
  hi: 'Hindi, written in Devanagari',
  hinglish: 'Hinglish: Hindi and English mixed, written in Latin letters',
};
