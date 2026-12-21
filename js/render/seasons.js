import { CONFIG } from '../config.js';
import { DEFAULT_SETTINGS } from '../game/settings.js';

// 季節の背景。うんちの見た目はどの季節でも変えない。
// 舞う飾り（花びら・落ち葉・雪）は空の高いところだけに出し、うんちの来る高さには降ろさない。

const { width: W, height: H, groundY: GY } = CONFIG;
const TAU = Math.PI * 2;
const PARTICLE_FLOOR = GY - 160; // 舞う飾りが降りてよい一番下の y
const mod = (a, n) => ((a % n) + n) % n;

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, color, rotation = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, TAU);
  ctx.fill();
}

function rect(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function cloud(ctx, x, y, s, color) {
  for (const [dx, dy, rx, ry] of [[0, 0, 30, 11], [16, -8, 18, 12], [-12, -4, 14, 9]]) {
    ellipse(ctx, x + dx * s, y + dy * s, rx * s, ry * s, color);
  }
}

// 遠景の物を tileW ごとに繰り返して、scrollPx * factor で流す
function repeat(scrollPx, factor, tileW, draw) {
  const off = mod(scrollPx * factor, tileW);
  for (let base = -off - tileW; base < W + tileW; base += tileW) draw(base);
}

// ---- 季節ごとの遠景 ----
function tree(ctx, x, trunkH, crowns, trunkColor) {
  rect(ctx, x - 8, GY - trunkH, 16, trunkH + 4, 6, trunkColor);
  for (const [dx, dy, r, color] of crowns) circle(ctx, x + dx, GY - trunkH + dy, r, color);
}

// 桜と紅葉の並び（dx: タイル内の位置、trunkH: 幹の高さ、crowns: [dx, dy, r, 色]）。
// 葉の下端は高く飛んでくるうんちより上にする（色が近く、重なると見分けにくいので）
const SAKURA_CROWNS = [[-26, 6, 38, '#ffd1dc'], [24, -4, 42, '#ffd1dc'], [0, -28, 34, '#ffd1dc'], [40, 22, 26, '#ffd1dc']];
export const BACKDROP_TREES = {
  spring: [
    { dx: 120, trunkH: 184, crowns: SAKURA_CROWNS },
    { dx: 480, trunkH: 184, crowns: SAKURA_CROWNS },
  ],
  autumn: [
    { dx: 120, trunkH: 196, crowns: [[0, -10, 60, '#f6a97e'], [-34, 20, 40, '#f39073']] },
    { dx: 330, trunkH: 166, crowns: [[0, -16, 46, '#f7c76a']] },
    { dx: 540, trunkH: 182, crowns: [[0, -10, 52, '#f39073'], [30, 14, 32, '#f6a97e']] },
  ],
};

function springBackdrop(ctx, scrollPx) {
  repeat(scrollPx, 0.5, 720, (base) => {
    for (const { dx, trunkH, crowns } of BACKDROP_TREES.spring) {
      const x = base + dx;
      tree(ctx, x, trunkH, crowns, '#b9917e');
      for (const [bx, by] of [[-14, -4], [20, 10], [6, -34], [-30, 16], [34, -14]]) circle(ctx, x + bx, GY - trunkH + by, 6, '#ffb7c9');
    }
  });
}

function summerBackdrop(ctx, scrollPx) {
  // 太陽（動かない）
  circle(ctx, 690, 96, 62, 'rgba(255,230,128,0.3)'); // 右上のボタンと重ならない位置
  circle(ctx, 690, 96, 44, '#ffe680');
  // 入道雲（ゆっくり）
  repeat(scrollPx, 0.08, 1400, (base) => {
    const x = base + 360;
    for (const [dx, dy, rx, ry] of [[0, 0, 160, 54], [-40, -60, 86, 70], [60, -80, 80, 70], [10, -130, 60, 54]]) {
      ellipse(ctx, x + dx, GY - 140 + dy, rx, ry, '#ffffff');
    }
  });
}

// ひまわりの並び（dx: タイル内の位置、h: 花の中心の高さ、r: 花の半径）。
// 花は高く飛んでくるうんちより上に咲かせる（茶色い中心がうんちと重なって見分けにくくならないように）
export const SUNFLOWERS = Object.freeze([
  { dx: 80, h: 190, r: 30 },
  { dx: 140, h: 164, r: 24 },
  { dx: 360, h: 178, r: 27 },
]);

function summerFront(ctx, scrollPx) {
  // ひまわり（地面の手前の遠景）
  repeat(scrollPx, 0.5, 520, (base) => {
    for (const { dx, h, r } of SUNFLOWERS) {
      const x = base + dx;
      rect(ctx, x - 5, GY - h, 10, h + 4, 4, '#7fbf6a');
      ellipse(ctx, x + 14, GY - h * 0.45, 12, 6, '#8fcf7a', -0.5);
      circle(ctx, x, GY - h, r, '#ffd95a');
      circle(ctx, x, GY - h, r * 0.45, '#b88a5a');
    }
  });
}

function autumnBackdrop(ctx, scrollPx) {
  repeat(scrollPx, 0.5, 680, (base) => {
    for (const { dx, trunkH, crowns } of BACKDROP_TREES.autumn) tree(ctx, base + dx, trunkH, crowns, '#a98068');
  });
}

function winterBackdrop(ctx, scrollPx) {
  repeat(scrollPx, 0.5, 760, (base) => {
    const x = base + 200;
    circle(ctx, x, GY - 46, 48, '#ffffff');
    circle(ctx, x, GY - 118, 33, '#ffffff');
    circle(ctx, x - 10, GY - 124, 4.5, '#4a3530');
    circle(ctx, x + 12, GY - 124, 4.5, '#4a3530');
    ctx.fillStyle = '#f6a97e';
    ctx.beginPath();
    ctx.moveTo(x, GY - 114);
    ctx.lineTo(x + 24, GY - 108);
    ctx.lineTo(x, GY - 104);
    ctx.closePath();
    ctx.fill();
    rect(ctx, x - 34, GY - 92, 68, 14, 7, '#ff9fb8'); // マフラー
    rect(ctx, x + 14, GY - 84, 12, 30, 6, '#ff9fb8');
  });
}

export const SEASONS = {
  spring: {
    name: '春',
    palette: { skyTop: '#ffe3ef', skyBottom: '#e3f3ff', hill: '#e4f4d4', ground: '#cdeab0', groundEdge: '#b6dd94', groundDots: '#bfe2a0', cloud: 'rgba(255,255,255,0.92)' },
    drawBackdrop: springBackdrop,
    particle: { kind: 'petal', count: 18, colors: ['#ffc0d0', '#ffd1dc'] },
  },
  summer: {
    name: '夏',
    palette: { skyTop: '#9fd8ff', skyBottom: '#e6f7ff', hill: '#c8ecae', ground: '#a9dc86', groundEdge: '#8fd06c', groundDots: '#9cd57a', cloud: 'rgba(255,255,255,0.95)' },
    drawBackdrop: summerFront,
    drawFar: summerBackdrop,
    particle: null,
  },
  autumn: {
    name: '秋',
    palette: { skyTop: '#ffcfae', skyBottom: '#fdeedd', hill: '#e6ebc4', ground: '#d7e0a2', groundEdge: '#c3cf86', groundDots: '#cbd594', cloud: 'rgba(255,255,255,0.8)' },
    drawBackdrop: autumnBackdrop,
    particle: { kind: 'leaf', count: 14, colors: ['#f39073', '#f7c76a'] },
  },
  winter: {
    name: '冬',
    palette: { skyTop: '#c9e2f7', skyBottom: '#eef6ff', hill: '#f2f7fc', ground: '#fbfdff', groundEdge: '#dbe8f5', groundDots: '#e8f0f8', cloud: 'rgba(255,255,255,0.9)' },
    drawBackdrop: winterBackdrop,
    particle: { kind: 'snow', count: 40, colors: ['#ffffff'] },
  },
};

// 決まった計算で舞う飾りの位置を出す（乱数なし）。y は空の高いところだけを周回する
const frac = (v) => v - Math.floor(v);
export function particlesAt(t, scrollPx, count) {
  const out = [];
  const range = PARTICLE_FLOOR + 10;
  for (let i = 0; i < count; i++) {
    const r1 = frac(Math.sin(i * 12.9898) * 43758.5453);
    const r2 = frac(Math.sin(i * 78.233) * 12345.6789);
    const fall = 18 + r2 * 26; // px/秒
    const y = -10 + mod(r1 * range + fall * t, range);
    const x = mod(r2 * W - scrollPx * 0.6 + Math.sin(t * 0.8 + i) * 24, W);
    out.push({ x, y, angle: t * (1 + (i % 3)) + i });
  }
  return out;
}

function drawParticles(ctx, particle, scrollPx, t) {
  if (!particle) return;
  particlesAt(t, scrollPx, particle.count).forEach((p, i) => {
    const color = particle.colors[i % particle.colors.length];
    if (particle.kind === 'snow') {
      circle(ctx, p.x, p.y, 2.5 + (i % 3), 'rgba(170,200,230,0.5)');
      circle(ctx, p.x, p.y, 1.8 + (i % 3), color);
    } else if (particle.kind === 'leaf') {
      ellipse(ctx, p.x, p.y, 7, 4, color, p.angle);
    } else {
      ellipse(ctx, p.x, p.y, 5, 3, color, p.angle);
    }
  });
}

// 背景を描く。scrollPx は走った距離（px）、t はアニメーション用の時刻（秒）
export function drawScene(ctx, seasonId, scrollPx, t) {
  const season = SEASONS[seasonId] ?? SEASONS[DEFAULT_SETTINGS.season];
  const p = season.palette;

  const sky = ctx.createLinearGradient(0, 0, 0, GY);
  sky.addColorStop(0, p.skyTop);
  sky.addColorStop(1, p.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  season.drawFar?.(ctx, scrollPx);

  // 遠くの丘（0.15倍）
  ctx.fillStyle = p.hill;
  repeat(scrollPx, 0.15, 420, (x) => {
    ctx.beginPath();
    ctx.ellipse(x + 210, GY + 10, 252, 90, 0, Math.PI, 0);
    ctx.fill();
  });

  // 雲（0.3倍）
  const cOff = mod(scrollPx * 0.3, 1200);
  for (const [cx, cy, s] of [[120, 90, 1.2], [480, 60, 0.9], [820, 120, 1.0], [1050, 70, 0.8]]) {
    for (const base of [0, 1200]) cloud(ctx, cx + base - cOff, cy, s, p.cloud);
  }

  // 季節の遠景（0.5倍）
  season.drawBackdrop(ctx, scrollPx, t);

  // 地面
  ctx.fillStyle = p.ground;
  ctx.fillRect(0, GY, W, H - GY);
  ctx.fillStyle = p.groundEdge;
  ctx.fillRect(0, GY, W, 5);
  repeat(scrollPx, 1, 80, (x) => {
    ellipse(ctx, x + 20, GY + 28, 10, 3, p.groundDots);
    ellipse(ctx, x + 60, GY + 55, 7, 2.5, p.groundDots);
  });

  drawParticles(ctx, season.particle, scrollPx, t);
}
