import { CONFIG } from '../config.js';

const { width: W, height: H, groundY: GY } = CONFIG;

function cloud(ctx, x, y, s) {
  for (const [dx, dy, rx, ry] of [[0, 0, 30, 11], [16, -8, 18, 12], [-12, -4, 14, 9]]) {
    ctx.beginPath();
    ctx.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

const mod = (a, n) => ((a % n) + n) % n;

// 背景（空・雲・丘・地面）。scrollPx は走った距離（px）
export function drawScene(ctx, scrollPx) {
  const sky = ctx.createLinearGradient(0, 0, 0, GY);
  sky.addColorStop(0, '#ffe3ef');
  sky.addColorStop(1, '#e3f3ff');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // 遠くの丘（0.15倍）
  ctx.fillStyle = '#e4f4d4';
  const hillW = 420;
  const hOff = mod(scrollPx * 0.15, hillW);
  for (let x = -hOff - hillW; x < W + hillW; x += hillW) {
    ctx.beginPath();
    ctx.ellipse(x + hillW / 2, GY + 10, hillW * 0.6, 90, 0, Math.PI, 0);
    ctx.fill();
  }

  // 雲（0.3倍）
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  const cloudSpan = 1200;
  const cOff = mod(scrollPx * 0.3, cloudSpan);
  for (const [cx, cy, s] of [[120, 90, 1.2], [480, 60, 0.9], [820, 120, 1.0], [1050, 70, 0.8]]) {
    for (const base of [0, cloudSpan]) cloud(ctx, cx + base - cOff, cy, s);
  }

  // 地面
  ctx.fillStyle = '#cdeab0';
  ctx.fillRect(0, GY, W, H - GY);
  ctx.fillStyle = '#b6dd94';
  ctx.fillRect(0, GY, W, 5);

  // 地面の模様（等速）
  ctx.fillStyle = '#bfe2a0';
  const tileW = 80;
  const gOff = mod(scrollPx, tileW);
  for (let x = -gOff; x < W + tileW; x += tileW) {
    ctx.beginPath();
    ctx.ellipse(x + 20, GY + 28, 10, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 60, GY + 55, 7, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
