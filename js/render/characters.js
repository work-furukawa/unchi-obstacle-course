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

// 顔（右向き）。eyes: 目の位置の配列、cheek: ほっぺの位置、mouth: 口の左端
function face(ctx, pose, { eyes, cheek, mouth, eye = '#4a3530', mouthColor = eye }) {
  for (const [x, y] of eyes) circle(ctx, x, y, 1.9, eye);
  if (cheek) ellipse(ctx, cheek[0], cheek[1], 3, 1.8, '#ffb3c7');
  const [mx, my] = mouth;
  ctx.strokeStyle = mouthColor;
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (pose.surprised) {
    ctx.arc(mx + 2, my + 1, 2, 0, TAU); // びっくり口
  } else {
    ctx.moveTo(mx, my);
    ctx.quadraticCurveTo(mx + 2, my + 2, mx + 4, my);
  }
  ctx.stroke();
}

function tri(ctx, color, points) {
  shape(ctx, color, (c) => {
    c.moveTo(...points[0]);
    for (const p of points.slice(1)) c.lineTo(...p);
    c.closePath();
  });
}

function strokePath(ctx, color, width, path) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  path(ctx);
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
  face(ctx, pose, { eyes: [[-2, -58], [6, -58]], cheek: [9, -53], mouth: [0, -52] });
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
  face(ctx, pose, { eyes: [[-2, -59], [6, -59]], cheek: [9, -54], mouth: [0, -53] });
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
  face(ctx, pose, { eyes: [[-1, -50], [7, -50]], cheek: [10, -45], mouth: [1, -44] });
}

// ---- 動物（縦長の枠に収まる立ち姿のちびキャラ） ----
// しっぽを走りに合わせて少し揺らす
const wag = (pose) => (pose.onGround ? Math.sin(pose.t * 12) * 2 : 0);

function drawDog(ctx, pose) {
  const w = wag(pose);
  strokePath(ctx, '#f3d3a6', 5, (c) => { c.moveTo(-12, -28); c.quadraticCurveTo(-22, -34, -20 + w, -44); });
  legs(ctx, pose, { y: -16, w: 7, h: 15, color: '#e9c08f' });
  ellipse(ctx, 0, -24, 13, 12, '#f3d3a6');
  ellipse(ctx, 2, -22, 7, 8, '#fff1dc');
  circle(ctx, 0, -48, 16, '#f3d3a6');
  ellipse(ctx, -13, -48, 5, 11, '#c9a27a', 0.26);
  ellipse(ctx, 10, -41, 8, 6, '#fff1dc');
  ellipse(ctx, 15, -43, 3, 2.2, '#5a3d33');
  face(ctx, pose, { eyes: [[0, -51], [8, -51]], cheek: [-6, -43], mouth: [8, -38] });
}

function drawCat(ctx, pose) {
  const w = wag(pose);
  strokePath(ctx, '#d9d2e6', 5, (c) => {
    c.moveTo(-11, -22);
    c.quadraticCurveTo(-24, -24, -22, -40);
    c.quadraticCurveTo(-21 + w, -46, -16 + w, -44);
  });
  legs(ctx, pose, { y: -16, w: 7, h: 15, color: '#cbc3da' });
  ellipse(ctx, 0, -24, 12, 12, '#d9d2e6');
  ellipse(ctx, 2, -22, 6, 8, '#ffffff');
  tri(ctx, '#d9d2e6', [[-13, -54], [-10, -71], [-1, -60]]);
  tri(ctx, '#d9d2e6', [[3, -61], [12, -71], [15, -53]]);
  tri(ctx, '#ffc4d4', [[-10, -57], [-9, -66], [-4, -60]]);
  tri(ctx, '#ffc4d4', [[5, -60], [11, -66], [12, -56]]);
  circle(ctx, 0, -48, 15, '#d9d2e6');
  tri(ctx, '#ff9fb8', [[11, -45], [13, -43], [15, -45]]);
  strokePath(ctx, '#a99fbb', 0.9, (c) => {
    c.moveTo(16, -44); c.lineTo(24, -46);
    c.moveTo(16, -42); c.lineTo(24, -41);
  });
  face(ctx, pose, { eyes: [[0, -49], [8, -49]], cheek: [-5, -42], mouth: [10, -40] });
}

function drawGorilla(ctx, pose) {
  const s = swingOf(pose);
  legs(ctx, pose, { y: -16, w: 8, h: 15, color: '#7a7486', spread: 5 });
  limb(ctx, -16, -40, 8, 26, 0.17 - s * 0.3, '#7a7486');
  ellipse(ctx, 0, -28, 16, 15, '#8a8396');
  ellipse(ctx, 3, -26, 9, 9, '#b0a8ba');
  limb(ctx, 15, -40, 8, 26, -0.35 + s * 0.3, '#9a93a6');
  circle(ctx, 0, -52, 14, '#8a8396');
  ellipse(ctx, 5, -49, 10, 9, '#e3d6cb');
  strokePath(ctx, '#6b6577', 2.5, (c) => { c.moveTo(-3, -56); c.quadraticCurveTo(4, -60, 13, -56); });
  circle(ctx, 4, -47, 1, '#6b6577');
  circle(ctx, 8, -47, 1, '#6b6577');
  face(ctx, pose, { eyes: [[1, -53], [9, -53]], cheek: [-4, -45], mouth: [4, -43] });
}

function drawRabbit(ctx, pose) {
  circle(ctx, -11, -20, 5, '#ffffff');
  legs(ctx, pose, { y: -14, w: 7, h: 13, color: '#f3e9ef' });
  ellipse(ctx, 0, -23, 11, 11, '#fffafc');
  // 耳は走るたびに少し揺れる
  const flop = pose.onGround ? Math.sin(pose.t * 18) * 0.05 : -0.1;
  for (const [x, y, rot] of [[-5, -74, -0.17], [5, -75, 0.21]]) {
    ellipse(ctx, x, y, 4.5, 14, '#fffafc', rot + flop);
    ellipse(ctx, x, y, 2, 10, '#ffc4d4', rot + flop);
  }
  circle(ctx, 0, -48, 14, '#fffafc');
  tri(ctx, '#ff9fb8', [[11, -45], [13, -43], [15, -45]]);
  face(ctx, pose, { eyes: [[0, -49], [8, -49]], eye: '#d06a8a', mouthColor: '#b07a8a', cheek: [-5, -42], mouth: [10, -40] });
}

function drawHorse(ctx, pose) {
  const w = wag(pose);
  strokePath(ctx, '#9a6b4f', 6, (c) => { c.moveTo(-11, -30); c.quadraticCurveTo(-24, -28, -22 + w, -12); });
  // 脚とひづめ
  const s = swingOf(pose);
  for (const [x, angle] of [[-4, s], [4, pose.onGround ? -s : -0.3]]) {
    ctx.save();
    ctx.translate(x, -18);
    ctx.rotate(angle);
    rrect(ctx, -3, 0, 6, 17, 3, '#d9a67f');
    rrect(ctx, -3.5, 14, 7, 4, 1, '#7a5a4a');
    ctx.restore();
  }
  ellipse(ctx, 0, -27, 13, 12, '#e2b48f');
  ellipse(ctx, 4, -52, 11, 16, '#e2b48f', 0.44);
  ellipse(ctx, 13, -42, 8, 7, '#f2d2b6');
  circle(ctx, 16, -43, 1.1, '#7a5a4a');
  tri(ctx, '#e2b48f', [[-4, -68], [-1, -78], [4, -67]]);
  shape(ctx, '#9a6b4f', (c) => { // たてがみ
    c.moveTo(-6, -66);
    c.quadraticCurveTo(-14, -56, -10, -40);
    c.quadraticCurveTo(-6, -50, -2, -58);
    c.closePath();
  });
  shape(ctx, '#9a6b4f', (c) => { // 前髪
    c.moveTo(-4, -68);
    c.quadraticCurveTo(2, -72, 6, -66);
    c.quadraticCurveTo(0, -64, -4, -68);
  });
  face(ctx, pose, { eyes: [[6, -55]], cheek: [2, -47], mouth: [11, -38] });
}

export const CHARACTERS = {
  man: { name: '男性', draw: drawMan },
  woman: { name: '女性', draw: drawWoman },
  child: { name: '子供', draw: drawChild },
  dog: { name: '犬', draw: drawDog },
  cat: { name: '猫', draw: drawCat },
  gorilla: { name: 'ゴリラ', draw: drawGorilla },
  rabbit: { name: 'うさぎ', draw: drawRabbit },
  horse: { name: '馬', draw: drawHorse },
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
