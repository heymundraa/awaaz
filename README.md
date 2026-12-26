<div align="center">

<img src="public/logo.svg" width="88" alt="Awaaz logo">

# Awaaz

**Write it down. Press record.**<br>
Text to speech on a retro recording deck, in Hindi and English.

[**Try it live →**](https://getawaaz.vercel.app)

![Awaaz, light theme](docs/light.png)

</div>

## What it does

**Voices**
- 15 voices: 6 Hindi, 9 English
- A free pre-recorded sample for every voice
- Two-voice conversations with `A:` and `B:` lines
- Moods (Story, News, Ad) and mixer faders for stability, style and speed

**Writing**
- AI script writer: give a topic, get a script
- A new line of the day, in each language

**Sharing**
- Save as MP3, or as a vertical video with spinning reels
- Share a recording with a link that works for 7 days

**Interface**
- English, हिंदी and Hinglish
- Cassette deck with spinning reels, tape-key clicks and a start-up sound you can switch off
- Light and dark themes
- Visitor counter and a password-protected stats page at `/admin`

## Dark theme

![Awaaz, dark theme](docs/dark.png)

## How it works

```mermaid
flowchart LR
  B[Browser] -->|script, voice, settings| S[Next.js API routes]
  S <-->|saved takes, limits, counts| R[(Redis)]
  S -->|speech| E[ElevenLabs]
  S -->|scripts| G[Gemini]
```

## Keeping a public demo affordable

Every recording costs credits, so the server guards them:

| Guard | Setting |
|---|---|
| Per IP | 2 recordings every 24 hours |
| Whole site | 20 recordings every 24 hours |
| Script writer | 3 per IP, 30 for the site |
| Length | 500 characters, at most 6 turns |
| Repeat requests | answered from the saved copy, no credits used |

Counting happens in Redis, IP addresses are stored only as hashes, and a failed recording is not counted.
The numbers live in [`constants/limits.ts`](constants/limits.ts).

## Run it locally

```bash
git clone https://github.com/heymundraa/awaaz.git
cd awaaz
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:3000.

| Variable | Needed for | Where to get it |
|---|---|---|
| `ELEVENLABS_API_KEY` | speech (required) | [elevenlabs.io](https://elevenlabs.io/) |
| `GEMINI_API_KEY` | script writer and line of the day | [Google AI Studio](https://aistudio.google.com/apikey) |
| `ADMIN_KEY` | `/admin` | any long random string |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | limits, saved takes, sharing, counter | Upstash Redis |

`.env` files are ignored by git. Never commit a key.

The Hindi voices come from the ElevenLabs voice library and need a paid plan.

## Deploy

Import the repo in [Vercel](https://vercel.com/new), add the variables above, and connect an Upstash Redis store.
Without Redis the deployed app refuses to record, so credits cannot be drained.

## Built with

Next.js, React, TypeScript, Tailwind CSS, ElevenLabs, Gemini and Upstash Redis.

## Credits

Started from an ElevenLabs text-to-speech example app. The interface, limits, saved takes, languages, conversations and video export were built on top.

---

If this was useful, a ⭐ helps other people find it.
