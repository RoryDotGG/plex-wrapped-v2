import { type Scene, hours, int, titleOf } from '../lib';
import type { WrappedV2 } from '../types';
import { drawRing } from './YearRing';

const W = 1080;
const H = 1920;
const DISPLAY = '"Bricolage Grotesque", system-ui, sans-serif';
const MONO = '"Geist Mono", ui-monospace, monospace';

const loadImage = (src?: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

/** Splits text into lines that fit `width` at the current font. */
const wrap = (ctx: CanvasRenderingContext2D, text: string, width: number) => {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > width && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
};

const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
};

/** Draws the 1080x1920 story-sized share image and returns it as a PNG. */
export const renderSharePoster = async (data: WrappedV2, scene: Scene): Promise<Blob> => {
  await Promise.all([document.fonts.load(`800 100px ${DISPLAY}`), document.fonts.load(`600 30px ${MONO}`)]).catch(() => undefined);
  const top = data.top[0];
  const topTitle = titleOf(data, top?.key);
  const poster = await loadImage(topTitle?.poster);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = scene.bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(540, 640, 60, 540, 640, 620);
  glow.addColorStop(0, `${scene.accent}40`);
  glow.addColorStop(1, `${scene.accent}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 1300);

  ctx.fillStyle = scene.fg;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.font = `600 30px ${MONO}`;
  ctx.globalAlpha = 0.7;
  ctx.fillText(`PLEX WRAPPED · ${data.user.name.toUpperCase()}`, 80, 130);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'right';
  ctx.font = `800 64px ${DISPLAY}`;
  ctx.fillStyle = scene.accent;
  ctx.fillText(String(data.year), W - 80, 136);

  drawRing(ctx, { minutes: data.ring.minutes, cx: 540, cy: 640, inner: 250, outer: 410, progress: 1, color: scene.accent, dim: `${scene.fg}22`, labels: `${scene.fg}88`, labelRadius: 445 });
  ctx.textAlign = 'center';
  ctx.fillStyle = scene.fg;
  ctx.font = `800 140px ${DISPLAY}`;
  ctx.fillText(`${hours(data.totals.minutes)}h`, 540, 672);
  ctx.font = `600 30px ${MONO}`;
  ctx.globalAlpha = 0.7;
  ctx.fillText('WATCHED THIS YEAR', 540, 740);
  ctx.globalAlpha = 1;

  ctx.textAlign = 'left';
  ctx.font = `800 112px ${DISPLAY}`;
  const nameLines = wrap(ctx, data.persona.name, W - 160).slice(0, 2);
  let y = 1200;
  for (const line of nameLines) {
    ctx.fillText(line, 80, y);
    y += 108;
  }
  ctx.font = `400 40px ${DISPLAY}`;
  ctx.globalAlpha = 0.85;
  for (const line of wrap(ctx, data.persona.line, W - 160).slice(0, 2)) {
    ctx.fillText(line, 80, y);
    y += 52;
  }
  ctx.globalAlpha = 1;

  const cardY = Math.max(y + 40, 1460);
  const cardH = 340;
  if (poster) {
    ctx.save();
    roundRect(ctx, 80, cardY, 226, cardH, 22);
    ctx.clip();
    const scale = Math.max(226 / poster.width, cardH / poster.height);
    ctx.drawImage(poster, 80 + (226 - poster.width * scale) / 2, cardY + (cardH - poster.height * scale) / 2, poster.width * scale, poster.height * scale);
    ctx.restore();
  }
  const statX = poster ? 350 : 80;
  const stats = [
    { value: topTitle?.name ?? '', label: 'number one' },
    { value: data.topGenres[0]?.name ?? '', label: 'top genre' },
    { value: data.server.yourRank > 0 ? `#${data.server.yourRank} of ${data.server.people}` : int(data.totals.titles), label: data.server.yourRank > 0 ? 'on the server' : 'titles' },
  ].filter((s) => s.value);
  stats.forEach((s, i) => {
    const sy = cardY + 66 + i * 112;
    ctx.fillStyle = scene.fg;
    ctx.font = `800 54px ${DISPLAY}`;
    let value = s.value;
    while (ctx.measureText(value).width > W - statX - 80 && value.length > 4) value = `${value.slice(0, -2).trimEnd()}…`;
    ctx.fillText(value, statX, sy);
    ctx.font = `600 26px ${MONO}`;
    ctx.fillStyle = scene.accent;
    ctx.fillText(s.label.toUpperCase(), statX, sy + 38);
  });

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not draw the share image'))), 'image/png'));
};

