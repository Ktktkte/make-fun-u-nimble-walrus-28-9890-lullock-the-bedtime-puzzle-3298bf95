// Rendering: everything on screen is drawn in code on one canvas — the night
// sky, the drifting stars, the moon dial and its six dream notches, the
// drifting piece, and finally the breathing circle. The palette stays soft and
// low-contrast, and it darkens with the dimming, never in a jump.
import { DREAM_PIECES } from './config.js';
import { breathFullness, breathWord } from './breathing.js';
import { brightness } from './dimming.js';
import { driftingPiece, isFinished, nearestNotch, notchAngle } from './puzzle.js';

// Fixed stars, seeded once so the sky never flickers between frames.
const STARS = [];
{
  let seed = 20261129;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 90; i++) {
    STARS.push({ x: next(), y: next() * 0.62, r: 0.6 + next() * 1.5, twinkle: next() * 6.28 });
  }
}

function drawGlyph(ctx, key, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.07);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (key === 'moon') {
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.5, Math.PI * 0.35, Math.PI * 1.65);
    ctx.arc(size * 0.18, -size * 0.08, size * 0.42, Math.PI * 1.55, Math.PI * 0.45, true);
    ctx.closePath();
    ctx.fill();
  } else if (key === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? size * 0.55 : size * 0.24;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (key === 'cloud') {
    ctx.beginPath();
    ctx.arc(-size * 0.32, size * 0.1, size * 0.26, 0, Math.PI * 2);
    ctx.arc(0, -size * 0.12, size * 0.32, 0, Math.PI * 2);
    ctx.arc(size * 0.32, size * 0.1, size * 0.26, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'feather') {
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.2, size * 0.52, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(size * 0.12, size * 0.28);
    ctx.quadraticCurveTo(size * 0.28, size * 0.55, size * 0.05, size * 0.62);
    ctx.stroke();
  } else if (key === 'wave') {
    ctx.beginPath();
    ctx.moveTo(-size * 0.55, 0);
    ctx.quadraticCurveTo(-size * 0.28, -size * 0.4, 0, 0);
    ctx.quadraticCurveTo(size * 0.28, size * 0.4, size * 0.55, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-size * 0.55, size * 0.28);
    ctx.quadraticCurveTo(-size * 0.28, -size * 0.12, 0, size * 0.28);
    ctx.quadraticCurveTo(size * 0.28, size * 0.68, size * 0.55, size * 0.28);
    ctx.stroke();
  } else if (key === 'lantern') {
    ctx.beginPath();
    ctx.moveTo(-size * 0.3, -size * 0.45);
    ctx.lineTo(size * 0.3, -size * 0.45);
    ctx.lineTo(size * 0.36, size * 0.1);
    ctx.quadraticCurveTo(size * 0.36, size * 0.42, 0, size * 0.5);
    ctx.quadraticCurveTo(-size * 0.36, size * 0.42, -size * 0.36, size * 0.1);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.45);
    ctx.lineTo(0, size * 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSky(ctx, width, height, bright, timeSeconds) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, `rgb(${Math.round(24 * bright + 8)}, ${Math.round(32 * bright + 10)}, ${Math.round(58 * bright + 16)})`);
  gradient.addColorStop(1, `rgb(${Math.round(12 * bright + 5)}, ${Math.round(16 * bright + 6)}, ${Math.round(34 * bright + 10)})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  for (const star of STARS) {
    const alpha = (0.25 + 0.55 * Math.abs(Math.sin(timeSeconds * 0.25 + star.twinkle))) * bright;
    ctx.globalAlpha = Math.max(0.04, alpha);
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath();
    ctx.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawDial(ctx, puzzle, width, height, bright, timeSeconds) {
  const cx = width / 2;
  const cy = height * 0.56;
  const radius = Math.min(width, height) * 0.3;
  const near = nearestNotch(puzzle);

  // The dial itself: a soft ring, slowly turning with the player's drag.
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(puzzle.angle);
  ctx.strokeStyle = `rgba(214, 220, 245, ${0.5 * bright + 0.12})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = `rgba(214, 220, 245, ${0.22 * bright + 0.06})`;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < DREAM_PIECES.length; i++) {
    const piece = DREAM_PIECES[i];
    const a = notchAngle(i);
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    const settled = puzzle.settled.includes(i);
    const isTarget = !settled && i === puzzle.driftingIndex;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = settled
      ? `rgba(232, 226, 200, ${0.28 * bright + 0.1})`
      : `rgba(30, 40, 70, ${0.55 * bright + 0.25})`;
    ctx.fill();
    ctx.strokeStyle = isTarget
      ? `rgba(240, 234, 200, ${0.65 + 0.25 * Math.sin(timeSeconds * 1.2)})`
      : `rgba(214, 220, 245, ${0.35 * bright + 0.12})`;
    ctx.lineWidth = isTarget ? 3 : 1.5;
    ctx.stroke();
    drawGlyph(ctx, piece.key, x, y, radius * 0.24, settled ? piece.hue : `rgba(217, 220, 234, ${0.55 * bright + 0.2})`);
    if (near.index === i && !settled && i === puzzle.driftingIndex) {
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.26 + Math.sin(timeSeconds * 1.2) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(240, 234, 200, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  // The moon at the dial's heart.
  drawGlyph(ctx, 'moon', 0, 0, radius * 0.5, `rgba(232, 226, 200, ${0.75 * bright + 0.2})`);
  ctx.restore();

  // The drifting piece, hovering above the dial, waiting for its notch.
  if (!isFinished(puzzle)) {
    const piece = driftingPiece(puzzle);
    const bob = Math.sin(timeSeconds * 0.7) * 6;
    const px = cx;
    const py = height * 0.14 + bob;
    const glow = 0.5 + 0.3 * Math.sin(timeSeconds * 1.1);
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, 44, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(232, 226, 200, ${0.1 * glow})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(240, 234, 200, ${0.6 * glow + 0.2})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawGlyph(ctx, piece.key, px, py, 46, piece.hue);
    ctx.restore();
    ctx.fillStyle = `rgba(217, 220, 234, ${0.75 * bright + 0.15})`;
    ctx.font = 'italic 19px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`settle ${piece.label} into its notch — turn the dial, slowly`, cx, height * 0.14 + 78);
  }
}

function drawBreathing(ctx, breathing, width, height, timeSeconds) {
  const cx = width / 2;
  const cy = height * 0.46;
  const base = Math.min(width, height) * 0.16;
  const fullness = breathFullness(breathing);
  const radius = base * (0.55 + 0.75 * fullness);
  ctx.save();
  const glow = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius * 1.4);
  glow.addColorStop(0, 'rgba(232, 226, 200, 0.22)');
  glow.addColorStop(1, 'rgba(232, 226, 200, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - radius * 1.5, cy - radius * 1.5, radius * 3, radius * 3);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(232, 226, 200, 0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(240, 234, 200, 0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(233, 235, 245, 0.9)';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(breathWord(breathing), cx, cy + 8);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = 'rgba(217, 220, 234, 0.75)';
  ctx.fillText(`breath ${breathing.breathIndex + 1} of 3 — in for four, out for six`, cx, cy + radius + 44);
  ctx.restore();
}

function drawGoodnight(ctx, width, height) {
  const cx = width / 2;
  const cy = height * 0.44;
  ctx.save();
  drawGlyph(ctx, 'moon', cx, cy - 60, 90, 'rgba(232, 226, 200, 0.9)');
  ctx.fillStyle = 'rgba(233, 235, 245, 0.95)';
  ctx.font = 'italic 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Goodnight.', cx, cy + 60);
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillStyle = 'rgba(217, 220, 234, 0.8)';
  ctx.fillText('The room is dark, the hum is quiet, and you are done.', cx, cy + 96);
  ctx.restore();
}

export function drawTitle(ctx, width, bright) {
  ctx.save();
  ctx.fillStyle = `rgba(233, 235, 245, ${0.85 * bright + 0.12})`;
  ctx.font = '34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Lullock', width / 2, 52);
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = `rgba(201, 206, 222, ${0.7 * bright + 0.15})`;
  ctx.fillText('the bedtime puzzle that dims you to sleep', width / 2, 80);
  ctx.restore();
}

// Draw one frame of the whole scene.
export function drawScene(ctx, state, timeSeconds) {
  const { width, height, puzzle, dimming, breathing, phase } = state;
  const bright = brightness(dimming);
  drawSky(ctx, width, height, bright, timeSeconds);
  drawTitle(ctx, width, bright);
  if (phase === 'breathing') {
    drawBreathing(ctx, breathing, width, height, timeSeconds);
  } else if (phase === 'goodnight') {
    drawGoodnight(ctx, width, height);
  } else {
    drawDial(ctx, puzzle, width, height, bright, timeSeconds);
  }
  // The dimming veil: a slow night falling over everything, including the title.
  if (dimming.darkness > 0.01) {
    ctx.fillStyle = `rgba(6, 8, 18, ${dimming.darkness})`;
    ctx.fillRect(0, 0, width, height);
  }
}
