// Records one short sample per voice into public/samples. Run once: node --env-file=.env scripts/voice-samples.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const voices = [...readFileSync('constants/voices.ts', 'utf8').matchAll(/id: '([^']+)',\s*name: '([^']+)'/g)];
const HINDI = { Monika: 'मोनिका हूँ', Devi: 'देवी हूँ', Kanika: 'कनिका हूँ', Niraj: 'नीरज हूँ', Raju: 'राजू हूँ', Viraj: 'विराज हूँ' };
for (const [, id, name] of voices) {
  const file = `public/samples/${id}.mp3`;
  if (existsSync(file)) continue;
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${id}`, {
    method: 'POST',
    headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ text: HINDI[name] ? `नमस्ते, मैं ${HINDI[name]}। यह मेरी आवाज़ है।` : `Hello, main ${name} hoon. Yeh meri awaaz hai.`, model_id: 'eleven_multilingual_v2' }),
  });
  if (res.ok) writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  console.log(name, res.status, res.ok ? '' : (await res.text()).slice(0, 160));
}
