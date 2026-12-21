import { CONFIG } from '../config.js';

// うんち1個（デザイン案 A の形）。原点は底の中央。幅36・高さ38を基準に sx, sy で拡大
function drawPoopUnit(ctx, x, bottom, sx, sy) {
  ctx.save();
  ctx.translate(x, bottom - 8 * sy);
  ctx.scale(sx, sy);
  const ellipse = (cx, cy, rx, ry, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  ellipse(0, 0, 18, 8, '#c99a7a');
  ellipse(0, -9, 13, 7, '#d4a888');
  ellipse(0, -17, 8, 5.5, '#ddb596');
  ctx.beginPath();
  ctx.moveTo(-3, -21);
  ctx.quadraticCurveTo(2, -31, 5, -23);
  ctx.closePath();
  ctx.fill();
  // 顔
  ellipse(-5, -3, 1.8, 1.8, '#5a3d33');
  ellipse(5, -3, 1.8, 1.8, '#5a3d33');
  ctx.strokeStyle = '#5a3d33';
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3, 2);
  ctx.quadraticCurveTo(0, 5, 3, 2);
  ctx.stroke();
  ctx.globalAlpha = 0.8;
  ellipse(-10, 1, 3, 1.6, '#ffb3c7');
  ellipse(10, 1, 3, 1.6, '#ffb3c7');
  ctx.restore();
}

const WALL_STACK = 4;

export function drawPoop(ctx, o, t) {
  const cx = o.x + o.w / 2;
  const bottom = CONFIG.groundY - o.y;
  if (o.type === 'wall') {
    const unitH = o.h / WALL_STACK;
    for (let i = 0; i < WALL_STACK; i++) {
      drawPoopUnit(ctx, cx, bottom - unitH * i, o.w / 36, unitH / 38);
    }
    return;
  }
  if (o.type === 'flying') {
    // 後ろに流れる線
    ctx.strokeStyle = '#e8c9b5';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const [dy, len] of [[-o.h * 0.75, 18], [-o.h * 0.4, 26], [-o.h * 0.1, 14]]) {
      ctx.beginPath();
      ctx.moveTo(o.x + o.w + 6, bottom + dy);
      ctx.lineTo(o.x + o.w + 6 + len, bottom + dy);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(cx, bottom - o.h / 2);
    ctx.rotate(-0.14 + Math.sin(t * 10) * 0.06);
    drawPoopUnit(ctx, 0, o.h / 2, o.w / 36, o.h / 38);
    ctx.restore();
    return;
  }
  // 地面のうんちは少しだけぷるぷるする
  const wobble = 1 + Math.sin(t * 6 + o.x * 0.05) * 0.03;
  drawPoopUnit(ctx, cx, bottom, (o.w / 36) * wobble, (o.h / 38) / wobble);
}

// 人（デザイン案 A）。原点は足元の中央
export function drawPlayer(ctx, p, t, blinking, hitAgo) {
  if (blinking && Math.floor(t * 10) % 2 === 0) return;
  const cx = CONFIG.playerX + CONFIG.player.w / 2;
  let feet = CONFIG.groundY - p.y;
  if (hitAgo >= 0 && hitAgo < 0.3) feet -= Math.sin((hitAgo / 0.3) * Math.PI) * 12;

  ctx.save();
  // 影（地面に固定）
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.beginPath();
  ctx.ellipse(cx, CONFIG.groundY, Math.max(6, 14 - p.y * 0.03), 3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(cx, feet);
  const onGround = p.y === 0;
  const swing = onGround ? Math.sin(t * 18) * 0.5 : 0.6;
  const limb = (x, y, w, h, angle, color) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-w / 2, 0, w, h, w / 2);
    ctx.fill();
    ctx.restore();
  };
  // 脚
  limb(-4, -24, 7, 22, swing, '#9fb7e8');
  limb(4, -24, 7, 22, onGround ? -swing : -0.3, '#9fb7e8');
  // 後ろの腕
  limb(0, -42, 6, 18, -swing * 0.8, '#ffa3bb');
  // 体
  ctx.fillStyle = '#ffb4c8';
  ctx.beginPath();
  ctx.roundRect(-11, -46, 22, 26, 10);
  ctx.fill();
  // 前の腕
  limb(0, -42, 6, 18, swing * 0.8, '#ffc4d4');
  // 頭
  ctx.fillStyle = '#ffe2cf';
  ctx.beginPath();
  ctx.arc(0, -58, 14, 0, Math.PI * 2);
  ctx.fill();
  // 髪
  ctx.fillStyle = '#7a5a4a';
  ctx.beginPath();
  ctx.moveTo(-14, -60);
  ctx.quadraticCurveTo(-12, -76, 2, -73);
  ctx.quadraticCurveTo(14, -72, 14, -60);
  ctx.quadraticCurveTo(8, -66, -2, -66);
  ctx.quadraticCurveTo(-10, -66, -14, -60);
  ctx.fill();
  // 顔
  ctx.fillStyle = '#4a3530';
  for (const ex of [-3, 5]) {
    ctx.beginPath();
    ctx.arc(ex, -57, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffb3c7';
  ctx.beginPath();
  ctx.ellipse(9, -52, 3, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a3530';
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (hitAgo >= 0 && hitAgo < 0.6) {
    ctx.arc(3, -50, 2, 0, Math.PI * 2); // びっくり口
  } else {
    ctx.moveTo(1, -51);
    ctx.quadraticCurveTo(3, -49, 5, -51);
  }
  ctx.stroke();
  ctx.restore();
}
