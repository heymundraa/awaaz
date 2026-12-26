export const MAX_TURNS = 6;

export interface Turn {
  speaker: 'A' | 'B';
  text: string;
}

// "A: hello" and "B: hi" lines. A line without a letter continues the same speaker.
export function parseTurns(script: string): Turn[] {
  const turns: Turn[] = [];
  for (const line of script.split('\n')) {
    const match = line.match(/^\s*([ab])\s*[:：]\s*(.*)$/i);
    const speaker = match ? (match[1].toUpperCase() as Turn['speaker']) : (turns.at(-1)?.speaker ?? 'A');
    const text = (match ? match[2] : line).trim();
    if (!text) continue;
    const last = turns.at(-1);
    if (last?.speaker === speaker) last.text += ` ${text}`;
    else turns.push({ speaker, text });
  }
  return turns;
}
