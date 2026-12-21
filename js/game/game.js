import { CONFIG } from '../config.js';
import { effectiveTime, speedAt } from './difficulty.js';
import { createPlayer, tryJump, updatePlayer } from './player.js';
import { createSpawner, stepSpawner } from './spawner.js';
import { intersects, playerRect, obstacleRects } from './collision.js';

export function createGame(difficulty, rng = Math.random) {
  effectiveTime(difficulty, 0); // 不正な難易度はここで例外にする
  return {
    difficulty,
    elapsed: 0,
    distance: 0, // px
    lives: CONFIG.lives,
    invincibleUntil: -Infinity,
    lastHitAt: -Infinity,
    player: createPlayer(),
    obstacles: [],
    spawner: createSpawner(rng),
    over: false,
  };
}

// 1ステップ進める。GameEvent: 'jump' | 'double' | 'hit' | 'gameover'
export function stepGame(g, dt, jumpPressed) {
  if (g.over) return [];
  const events = [];
  dt = Math.min(dt, CONFIG.maxDt);
  g.elapsed += dt;
  const T = effectiveTime(g.difficulty, g.elapsed);
  const speed = speedAt(T);

  if (jumpPressed) {
    const j = tryJump(g.player);
    if (j) events.push(j);
  }
  updatePlayer(g.player, dt);

  for (const o of g.obstacles) o.x -= (speed + o.extraSpeed) * dt;
  g.obstacles = g.obstacles.filter((o) => o.x + o.w >= 0);
  const spawned = stepSpawner(g.spawner, T, speed, dt);
  if (spawned) g.obstacles.push(spawned);

  if (g.elapsed >= g.invincibleUntil) {
    const pr = playerRect(g.player);
    if (g.obstacles.some((o) => obstacleRects(o).some((r) => intersects(pr, r)))) {
      g.lives -= 1;
      g.lastHitAt = g.elapsed;
      g.invincibleUntil = g.elapsed + CONFIG.invincibleSec;
      events.push('hit');
      if (g.lives <= 0) {
        g.over = true;
        events.push('gameover');
      }
    }
  }

  g.distance += speed * dt;
  return events;
}

export function distanceMeters(g) {
  return Math.floor(g.distance / CONFIG.pxPerMeter);
}

export function isBlinking(g) {
  return g.elapsed < g.invincibleUntil;
}
