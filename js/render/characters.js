import { DEFAULT_SETTINGS } from '../game/settings.js';

// キャラクターの描画。どのキャラも「足元中央が原点・右向き」で描く。
// 当たり判定は全員共通（CONFIG.player の 40×70）。見た目だけが違う。

const TAU = Math.PI * 2;

// ---- 共通部品 ----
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

function rrect(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function shape(ctx, color, path) {
  ctx.fillStyle = color;
  ctx.beginPath();
  path(ctx);
  ctx.fill();
}

// 腕や脚。上端 (x, y) を軸に angle だけ回す
function limb(ctx, x, y, w, h, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  rrect(ctx, -w / 2, 0, w, h, w / 2, color);
  ctx.restore();
}

// 走るときの振り角。地上は交互に振り、空中はそろえる
function swingOf(pose) {
  return pose.onGround ? Math.sin(pose.t * 18) * 0.5 : 0.6;
}

function legs(ctx, pose, { y, w, h, color, spread = 4 }) {
  const s = swingOf(pose);
  limb(ctx, -spread, y, w, h, s, color);
  limb(ctx, spread, y, w, h, pose.onGround ? -s : -0.3, color);
}

// 顔（右向き）。(x, y) は後ろ側の目の位置
function face(ctx, x, y, pose, { eye = '#4a3530', cheek = '#ffb3c7', cheekX = 11, eyeGap = 8 } = {}) {
  circle(ctx, x, y, 1.8, eye);
  circle(ctx, x + eyeGap, y, 1.8, eye);
  if (cheek) ellipse(ctx, x + cheekX, y + 5, 3, 1.8, cheek);
  ctx.strokeStyle = eye;
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (pose.surprised) {
    ctx.arc(x + 4, y + 7, 2, 0, TAU); // びっくり口
  } else {
    ctx.moveTo(x + 2, y + 6);
    ctx.quadraticCurveTo(x + 4, y + 8, x + 6, y + 6);
  }
  ctx.stroke();
}

// ---- 人 ----
function drawWoman(ctx, pose) {
  const s = swingOf(pose);
  legs(ctx, pose, { y: -20, w: 6, h: 18, color: '#ffe2cf' });
  limb(ctx, 0, -43, 6, 17, -s * 0.8, '#ffa3bb');
  shape(ctx, '#ff9fb8', (c) => {
    c.moveTo(-11, -28);
    c.lineTo(-16, -16);
    c.quadraticCurveTo(0, -12, 16, -16);
    c.lineTo(11, -28);
    c.closePath();
  });
  rrect(ctx, -11, -47, 22, 22, 9, '#ffb4c8');
  limb(ctx, 0, -43, 6, 17, s * 0.8, '#ffc4d4');
  ellipse(ctx, -15, -58, 5, 9, '#7a5a4a'); // ポニーテール
  circle(ctx, 0, -59, 14, '#ffe2cf');
  shape(ctx, '#7a5a4a', (c) => {
    c.moveTo(-14, -61);
    c.quadraticCurveTo(-12, -77, 2, -74);
    c.quadraticCurveTo(14, -73, 14, -61);
    c.quadraticCurveTo(8, -67, -2, -67);
    c.quadraticCurveTo(-10, -67, -14, -61);
  });
  shape(ctx, '#ff8fab', (c) => { // リボン
    c.moveTo(-14, -70); c.lineTo(-19, -74); c.lineTo(-19, -66); c.closePath();
    c.moveTo(-14, -70); c.lineTo(-9, -74); c.lineTo(-9, -66); c.closePath();
  });
  face(ctx, -2, -58, pose);
}

function drawMan(ctx, pose) {
  const s = swingOf(pose);
  legs(ctx, pose, { y: -24, w: 7, h: 22, color: '#6f86b8' });
  limb(ctx, 0, -44, 6, 18, -s * 0.8, '#8fb3e0');
  rrect(ctx, -12, -48, 24, 28, 9, '#9fc3f0');
  limb(ctx, 0, -44, 6, 18, s * 0.8, '#b5d2f5');
  circle(ctx, 0, -60, 14, '#ffe2cf');
  shape(ctx, '#4a3a35', (c) => {
    c.moveTo(-14, -62);
    c.quadraticCurveTo(-13, -77, 1, -75);
    c.quadraticCurveTo(14, -74, 14, -63);
    c.quadraticCurveTo(10, -69, 0, -69);
    c.quadraticCurveTo(-8, -69, -14, -62);
  });
  face(ctx, -2, -59, pose);
}

function drawChild(ctx, pose) {
  const s = swingOf(pose);
  legs(ctx, pose, { y: -18, w: 6, h: 16, color: '#8fc8a0' });
  limb(ctx, 0, -35, 5, 14, -s * 0.8, '#f5d070');
  rrect(ctx, -10, -38, 20, 22, 8, '#ffe08a');
  limb(ctx, 0, -35, 5, 14, s * 0.8, '#ffeaa8');
  circle(ctx, 0, -52, 15, '#ffe2cf');
  shape(ctx, '#ff9a8a', (c) => { // 帽子
    c.moveTo(-15, -55);
    c.quadraticCurveTo(-14, -71, 1, -70);
    c.quadraticCurveTo(15, -70, 15, -56);
    c.closePath();
  });
  shape(ctx, '#ff9a8a', (c) => { // つば
    c.moveTo(10, -57);
    c.quadraticCurveTo(20, -58, 24, -55);
    c.quadraticCurveTo(18, -53, 10, -54);
    c.closePath();
  });
  circle(ctx, 1, -70, 2.5, '#ffffff');
  face(ctx, -1, -50, pose);
}

// 動物は Task 3 で本実装に差し替える（それまでは女性と同じ）
const placeholder = drawWoman;

export const CHARACTERS = {
  man: { name: '男性', draw: drawMan },
  woman: { name: '女性', draw: drawWoman },
  child: { name: '子供', draw: drawChild },
  dog: { name: '犬', draw: placeholder },
  cat: { name: '猫', draw: placeholder },
  gorilla: { name: 'ゴリラ', draw: placeholder },
  rabbit: { name: 'うさぎ', draw: placeholder },
  horse: { name: '馬', draw: placeholder },
};

// 影・点滅・被弾の跳ねなど、全キャラ共通の演出をつけて描く
export function drawCharacter(ctx, id, { x, feetY, groundY, onGround, t, blinking, hitAgo }) {
  if (blinking && Math.floor(t * 10) % 2 === 0) return;
  const character = CHARACTERS[id] ?? CHARACTERS[DEFAULT_SETTINGS.character];
  let feet = feetY;
  if (hitAgo >= 0 && hitAgo < 0.3) feet -= Math.sin((hitAgo / 0.3) * Math.PI) * 12;

  ctx.save();
  // 影（地面に固定。高く跳ぶほど小さく）
  ellipse(ctx, x, groundY, Math.max(6, 14 - (groundY - feetY) * 0.03), 3, 'rgba(0,0,0,0.08)');
  ctx.translate(x, feet);
  character.draw(ctx, { onGround, t, surprised: hitAgo >= 0 && hitAgo < 0.6 });
  ctx.restore();
}
