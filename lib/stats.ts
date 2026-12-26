import { hasRedis, pipeline } from '@/lib/redis';

export async function countRecording(voices: string[]) {
  if (!hasRedis) return;
  await pipeline([['INCR', 'tts:stats:total'], ...voices.map((v) => ['HINCRBY', 'tts:stats:voices', v, 1])]).catch((error) =>
    console.error('Could not count a recording:', error),
  );
}
