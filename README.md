<div align="center">

<img src="public/logo.svg" width="88" alt="Awaaz logo">

# Awaaz

**Type something, pick a voice, hear it.** Text to speech on a retro recording deck. Voices by ElevenLabs.

[**Live demo**](https://getawaaz.vercel.app)

![Dark theme](docs/dark.png)

</div>

## Features

- Cassette deck with spinning reels
- Fifteen voices on radio-style keys, six of them Hindi
- Stability, style and speed on mixer faders
- A short start-up sound, with an off switch
- Visitor counter
- English, हिंदी and Hinglish interface
- A pre-recorded sample for every voice, free to play
- Share a recording with a link, saved for 7 days
- Repeat requests are answered from the saved copy, so they cost no credits
- Optional AI script writer using Gemini (needs `GEMINI_API_KEY`)
- Tape-key click sounds
- Two-voice conversations
- One-tap moods: Story, News, Ad
- Save a recording as a vertical video with spinning reels
- A new AI-written line every day
- Password-protected stats page at `/admin`
- English, Hindi and other languages through `eleven_multilingual_v2`
- One-click sample texts
- Play, seek and download the MP3
- Light and dark themes
- The API key stays on the server

## Light theme

![Light theme](docs/light.png)

## How it works

```mermaid
flowchart LR
  A[Browser] -->|text + voice settings| B[Next.js API route]
  B -->|API key| C[ElevenLabs]
  C -->|MP3| B
  B -->|audio| A
```

The API route protects the key's credits: 2 recordings per IP and 20 for the whole site every 24 hours
(counted in Redis, IPs stored only as hashes), 500 characters per request, known voices only, and settings
clamped to valid ranges. A failed recording does not count.

## Run it locally

```bash
git clone https://github.com/heymundraa/awaaz.git
cd awaaz
npm install
cp .env.example .env   # add your ELEVENLABS_API_KEY
npm run dev
```

Open http://localhost:3000. Get a key at [elevenlabs.io](https://elevenlabs.io/).

## Deploy

Import the repo in [Vercel](https://vercel.com/new) and add `ELEVENLABS_API_KEY` under Environment Variables.

## Built with

Next.js, React, TypeScript, Tailwind CSS and the ElevenLabs JavaScript SDK.

## Credits

Started from an ElevenLabs text-to-speech example app. The interface and API protections were reworked here.

---

If this was useful, a ⭐ helps other people find it.
