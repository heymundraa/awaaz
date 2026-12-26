import { createHash } from 'node:crypto';
import { hasRedis, pipeline } from '@/lib/redis';

// A finished recording is kept for a week: it answers repeat requests without
// spending credits, and it is what a share link plays.
const KEEP_SECONDS = 7 * 24 * 60 * 60;

export interface Take {
  audio: string;
  voice: string;
}

export const takeId = (...parts: (string | number)[]) =>
  createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 32);

export async function readTake(id: string): Promise<Take | null> {
  if (!hasRedis || !/^[a-f0-9]{32}$/.test(id)) return null;
  try {
    const [{ result }] = await pipeline([['GET', `tts:take:${id}`]]);
    return typeof result === 'string' ? (JSON.parse(result) as Take) : null;
  } catch (error) {
    console.error('Could not read a saved take:', error);
    return null;
  }
}

export async function saveTake(id: string, take: Take) {
  if (!hasRedis) return false;
  try {
    const [{ error }] = await pipeline([['SET', `tts:take:${id}`, JSON.stringify(take), 'EX', KEEP_SECONDS]]);
    return !error;
  } catch (error) {
    console.error('Could not save a take:', error);
    return false;
  }
}
