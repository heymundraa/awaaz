// Draws the cassette deck to a canvas while the recording plays, and captures both as a vertical video.
const W = 720;
const H = 1280;

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > width && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function reel(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number) {
  const disc = (r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  disc(105, '#4a3426');
  disc(66, '#e9e0cc');
  ctx.fillStyle = '#191613';
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.roundRect(-9, -57, 18, 33, 9);
    ctx.fill();
  }
  disc(15, '#191613');
  ctx.restore();
}

export async function makeVideo(audioUrl: string, script: string, voice: string) {
  const type = ['video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((t) =>
    MediaRecorder.isTypeSupported(t),
  );
  if (!type) throw new Error('Video is not supported in this browser');

  // Created before any await so the browser counts it as part of the click.
  const audio = new AudioContext();
  await audio.resume();
  const buffer = await audio.decodeAudioData(await (await fetch(audioUrl)).arrayBuffer());

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const font = getComputedStyle(document.body).fontFamily;

  const out = audio.createMediaStreamDestination();
  const meter = audio.createAnalyser();
  meter.fftSize = 128;
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(meter);
  source.connect(out);
  const levels = new Uint8Array(meter.frequencyBinCount);

  ctx.font = `34px ${font}`;
  const lines = wrap(ctx, script.replace(/(^|\n)\s*[ab]\s*[:：]/gi, '$1'), 560);

  const start = audio.currentTime;
  const draw = () => {
    const t = audio.currentTime - start;
    ctx.fillStyle = '#efe6d5';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#221d17';
    ctx.font = `700 64px ${font}`;
    ctx.fillText('Awaaz', W / 2, 130);

    ctx.fillStyle = '#245a54';
    ctx.beginPath();
    ctx.roundRect(40, 190, 640, 420, 40);
    ctx.fill();
    ctx.fillStyle = '#191613';
    ctx.beginPath();
    ctx.roundRect(70, 225, 580, 260, 24);
    ctx.fill();
    reel(ctx, 210, 355, t * 2.4);
    reel(ctx, 510, 355, t * 2.4);

    meter.getByteFrequencyData(levels);
    ctx.fillStyle = '#e4572e';
    for (let i = 0; i < 40; i++) {
      const h = 6 + (levels[i] / 255) * 80;
      ctx.beginPath();
      ctx.roundRect(83 + i * 14, 548 - h / 2, 8, h, 4);
      ctx.fill();
    }

    ctx.fillStyle = '#6d6355';
    ctx.font = `28px ${font}`;
    ctx.fillText(voice, W / 2, 668);

    // Five lines at a time, moving along with the audio.
    const page = Math.floor(Math.min(0.999, t / buffer.duration) * Math.ceil(lines.length / 5));
    ctx.fillStyle = '#221d17';
    ctx.font = `34px ${font}`;
    lines.slice(page * 5, page * 5 + 5).forEach((line, i) => ctx.fillText(line, W / 2, 750 + i * 56));

    ctx.fillStyle = '#b93815';
    ctx.font = `600 30px ${font}`;
    ctx.fillText('getawaaz.vercel.app', W / 2, H - 80);
  };

  const stream = canvas.captureStream(30);
  out.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
  const recorder = new MediaRecorder(stream, { mimeType: type });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => chunks.push(e.data);
  const stopped = new Promise<void>((resolve) => (recorder.onstop = () => resolve()));

  draw();
  const timer = setInterval(draw, 33);
  recorder.start();
  source.start();
  await new Promise<void>((resolve) => (source.onended = () => resolve()));
  recorder.stop();
  await stopped;
  clearInterval(timer);
  await audio.close();

  const ext = type.startsWith('video/mp4') ? 'mp4' : 'webm';
  return { blob: new Blob(chunks, { type: type.split(';')[0] }), name: `awaaz.${ext}` };
}
