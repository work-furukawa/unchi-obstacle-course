import { CONFIG, DIFFICULTIES } from './config.js';
import { createGame, stepGame, distanceMeters, isBlinking } from './game/game.js';
import { loadBest, saveBest, loadSoundOn, saveSoundOn, loadSettings, saveSettings } from './game/storage.js';
import { createAudio } from './audio.js';
import { drawScene, SEASONS } from './render/seasons.js';
import { drawPoop } from './render/sprites.js';
import { drawCharacter, CHARACTERS } from './render/characters.js';
import { CHARACTER_IDS, SEASON_IDS } from './game/settings.js';
import { drawHud } from './render/hud.js';
import { createInput } from './input.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');

const SCREENS = ['title', 'settings', 'select', 'countdown', 'playing', 'paused', 'gameover'];
const COUNTDOWN_SEC = 3;

let screen = 'title';
let difficulty = 'easy';
let game = null;
let pendingJump = false;
let countdownLeft = 0;
let clock = 0;
let playClock = 0; // プレイ中だけ進む時計（停止中はアニメーションをその場で止める）
let idleScroll = 0;
let settings = loadSettings();

const input = createInput(canvas, () => { pendingJump = true; });
const audio = createAudio();

function updateSoundButton() {
  $('btn-sound').textContent = audio.isOn() ? '🔊' : '🔇';
  $('btn-sound').setAttribute('aria-label', audio.isOn() ? 'サウンドをオフ' : 'サウンドをオン');
}
audio.setOn(loadSoundOn());
updateSoundButton();

// ---- 画面遷移 ----
function setScreen(name) {
  screen = name;
  for (const s of SCREENS) {
    const el = $(`screen-${s}`);
    if (el) el.hidden = s !== name;
  }
  $('hud-buttons').hidden = !(name === 'countdown' || name === 'playing');
  input.enabled = name === 'playing';
  pendingJump = false; // カウントダウン中・停止中の入力を溜め込まない
  if (name === 'playing') audio.startBgm();
  else audio.stopBgm();
  if (name === 'select') renderDifficultyList();
  if (name === 'settings') renderSettings();
  if (name === 'countdown') {
    countdownLeft = COUNTDOWN_SEC;
    $('countdown-num').textContent = String(COUNTDOWN_SEC);
    audio.play('countdown');
  }
}

function startGame(d) {
  difficulty = d;
  game = createGame(d);
  setScreen('countdown');
}

function pause() {
  if (screen === 'playing' || screen === 'countdown') setScreen('paused');
}

function finishGame() {
  const meters = distanceMeters(game);
  const isNew = saveBest(difficulty, meters);
  $('result-distance').textContent = String(meters);
  $('result-best').textContent = String(Math.max(meters, loadBest(difficulty)));
  $('result-new').hidden = !isNew;
  setScreen('gameover');
}

function renderDifficultyList() {
  const list = $('difficulty-list');
  list.replaceChildren(
    ...DIFFICULTIES.map((d) => {
      const b = document.createElement('button');
      b.dataset.difficulty = d;
      const name = document.createElement('span');
      name.textContent = d;
      const best = document.createElement('span');
      best.className = 'best';
      best.textContent = `ベスト ${loadBest(d)} m`;
      b.append(name, best);
      b.addEventListener('click', () => startGame(d));
      return b;
    }),
  );
}

// ---- 設定画面 ----
// キャラ・背景のカードには、ゲーム本番と同じ描画関数でプレビューを描く
function fitCanvas(c) {
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.round(c.clientWidth * dpr));
  const h = Math.max(1, Math.round(c.clientHeight * dpr));
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
}

function makeChoice(list, key, id, name) {
  const b = document.createElement('button');
  b.className = 'choice';
  b.dataset[key] = id;
  const canvas = document.createElement('canvas');
  const label = document.createElement('span');
  label.textContent = name;
  b.append(canvas, label);
  b.addEventListener('click', () => {
    settings = { ...settings, [key]: id };
    saveSettings(settings);
    updatePressed();
  });
  list.append(b);
}

let settingsBuilt = false;
function renderSettings() {
  if (!settingsBuilt) {
    for (const id of CHARACTER_IDS) makeChoice($('character-list'), 'character', id, CHARACTERS[id].name);
    for (const id of SEASON_IDS) makeChoice($('season-list'), 'season', id, SEASONS[id].name);
    settingsBuilt = true;
  }
  updatePressed();
  drawSeasonPreviews();
}

function updatePressed() {
  for (const b of document.querySelectorAll('#screen-settings button.choice')) {
    const key = b.dataset.character ? 'character' : 'season';
    b.setAttribute('aria-pressed', String(settings[key] === b.dataset[key]));
  }
}

function drawSeasonPreviews() {
  for (const b of document.querySelectorAll('#season-list button.choice')) {
    const c = b.querySelector('canvas');
    fitCanvas(c);
    const pctx = c.getContext('2d');
    const s = c.width / CONFIG.width;
    pctx.setTransform(s, 0, 0, s, 0, 0);
    drawScene(pctx, b.dataset.season, 300, 4);
    drawPoop(pctx, { type: 'ground', x: 560, ...CONFIG.obstacles.ground }, 0);
  }
}

// キャラは足踏みさせるので、設定画面を表示している間は毎フレーム描く
function drawCharacterPreviews() {
  for (const b of document.querySelectorAll('#character-list button.choice')) {
    const c = b.querySelector('canvas');
    fitCanvas(c);
    const pctx = c.getContext('2d');
    const s = c.width / 80; // 80×100 の箱に描く
    pctx.setTransform(1, 0, 0, 1, 0, 0);
    pctx.clearRect(0, 0, c.width, c.height);
    pctx.setTransform(s, 0, 0, s, 0, 0);
    drawCharacter(pctx, b.dataset.character, {
      x: 40, feetY: 92, groundY: 92, onGround: true, t: clock, blinking: false, hitAgo: -1,
    });
  }
}

// ---- ボタン ----
$('btn-start').addEventListener('click', () => setScreen('select'));
$('btn-settings').addEventListener('click', () => setScreen('settings'));
$('btn-settings-back').addEventListener('click', () => setScreen('title'));
$('btn-pause').addEventListener('click', pause);
$('btn-sound').addEventListener('click', () => {
  audio.setOn(!audio.isOn());
  saveSoundOn(audio.isOn());
  updateSoundButton();
  if (audio.isOn() && screen === 'playing') audio.startBgm();
});
function resume() {
  if (screen === 'paused') setScreen('countdown');
}

$('btn-resume').addEventListener('click', resume);
$('btn-retry').addEventListener('click', () => startGame(difficulty));
for (const b of document.querySelectorAll('.to-select')) b.addEventListener('click', () => setScreen('select'));
for (const b of document.querySelectorAll('.to-title')) b.addEventListener('click', () => setScreen('title'));

// クリック後にボタンへフォーカスが残ると、Space がボタン操作になってしまうので外す
document.addEventListener('click', (e) => {
  if (e.target instanceof Element) e.target.closest('button')?.blur();
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (screen === 'playing' || screen === 'countdown') pause();
    else resume();
  }
});

// ---- 自動一時停止 ----
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
const portrait = window.matchMedia('(orientation: portrait) and (pointer: coarse)');
portrait.addEventListener('change', () => {
  if (portrait.matches) pause();
});

// ---- 表示サイズ ----
function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
  canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
  if (screen === 'settings') drawSeasonPreviews();
}
window.addEventListener('resize', resize);
new ResizeObserver(resize).observe(canvas);
resize();

// ---- ループ ----
let last = performance.now();
let acc = 0;

function update(dt) {
  clock += dt;
  if (screen === 'title' || screen === 'select' || screen === 'settings') {
    idleScroll += 200 * dt;
    return;
  }
  if (screen === 'countdown') {
    if (portrait.matches) return;
    const shown = Math.max(1, Math.ceil(countdownLeft));
    countdownLeft -= dt;
    const next = Math.max(1, Math.ceil(countdownLeft));
    if (next !== shown && countdownLeft > 0) audio.play('countdown');
    $('countdown-num').textContent = String(next);
    if (countdownLeft <= 0) {
      setScreen('playing');
      acc = 0;
    }
    return;
  }
  if (screen !== 'playing') return;
  playClock += dt;
  acc += dt;
  while (acc >= CONFIG.fixedDt && screen === 'playing') {
    const events = stepGame(game, CONFIG.fixedDt, pendingJump);
    pendingJump = false;
    acc -= CONFIG.fixedDt;
    for (const e of events) audio.play(e);
    if (events.includes('gameover')) finishGame();
  }
}

function drawPlayerCharacter(p, t, blinking, hitAgo) {
  drawCharacter(ctx, settings.character, {
    x: CONFIG.playerX + CONFIG.player.w / 2,
    feetY: CONFIG.groundY - p.y,
    groundY: CONFIG.groundY,
    onGround: p.y === 0,
    t,
    blinking,
    hitAgo,
  });
}

function render() {
  const s = canvas.width / CONFIG.width;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  if (!game || screen === 'title' || screen === 'select' || screen === 'settings') {
    drawScene(ctx, settings.season, idleScroll, clock);
    drawPlayerCharacter({ y: 0 }, clock, false, -1);
    if (screen === 'settings') drawCharacterPreviews();
    return;
  }
  const t = playClock;
  drawScene(ctx, settings.season, game.distance, t);
  for (const o of game.obstacles) drawPoop(ctx, o, t);
  drawPlayerCharacter(game.player, t, screen === 'playing' && isBlinking(game), game.elapsed - game.lastHitAt);
  drawHud(ctx, game.lives, distanceMeters(game));
}

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.25);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

setScreen('title');
requestAnimationFrame(frame);
