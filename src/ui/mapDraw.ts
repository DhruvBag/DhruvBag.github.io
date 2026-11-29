import { iconPath } from './icons';

const pathCache = new Map<string, Path2D>();

export function iconPath2D(name: string): Path2D {
  let p = pathCache.get(name);
  if (!p) {
    p = new Path2D(iconPath(name));
    pathCache.set(name, p);
  }
  return p;
}

/** Round badge with an icon, centred on (x, y), radius r. */
export function drawBlip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  icon: string,
  alpha = 1,
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.stroke();
  const s = (r * 1.25) / 24;
  ctx.translate(x - 12 * s, y - 12 * s);
  ctx.scale(s, s);
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#fff';
  ctx.stroke(iconPath2D(icon));
  ctx.restore();
}

/** Player arrow pointing "up" (-y) before rotation. */
export function drawArrow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  size: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.75, size * 0.8);
  ctx.lineTo(0, size * 0.4);
  ctx.lineTo(-size * 0.75, size * 0.8);
  ctx.closePath();
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.stroke();
  ctx.restore();
}
