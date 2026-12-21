import { CONFIG } from './config.js';
import { createGame, stepGame, distanceMeters, isBlinking } from './game/game.js';
import { drawScene } from './render/scene.js';
import { drawPlayer, drawPoop } from './render/sprites.js';
import { drawHud } from './render/hud.js';
import { createInput } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// 960×540 の論理解像度を、表示サイズ × devicePixelRatio で描く
function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

let game = createGame('easy');
let pendingJump = false;
createInput(canvas, () => { pendingJump = true; });

let last = performance.now();
let acc = 0;
let clock = 0;

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.25);
  last = now;
  clock += dt;
  acc += dt;
  while (acc >= CONFIG.fixedDt) {
    stepGame(game, CONFIG.fixedDt, pendingJump);
    pendingJump = false;
    acc -= CONFIG.fixedDt;
  }
  render();
  requestAnimationFrame(frame);
}

function render() {
  const s = canvas.width / CONFIG.width;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  drawScene(ctx, game.distance);
  for (const o of game.obstacles) drawPoop(ctx, o, clock);
  drawPlayer(ctx, game.player, clock, isBlinking(game), game.elapsed - game.lastHitAt);
  drawHud(ctx, game.lives, distanceMeters(game));
}

requestAnimationFrame(frame);
