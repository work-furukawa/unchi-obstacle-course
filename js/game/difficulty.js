import { CONFIG } from '../config.js';

// 難易度と経過秒から、共通カーブ上の実効時間 T を求める
export function effectiveTime(difficulty, elapsed) {
  const offset = CONFIG.difficultyOffsetSec[difficulty];
  if (offset === undefined) throw new Error(`unknown difficulty: ${difficulty}`);
  return offset + elapsed;
}

// 実効時間 T でのスピード（px/s）。上限で頭打ち
export function speedAt(T) {
  const { base, accelPerSec, max } = CONFIG.speed;
  return Math.min(base + accelPerSec * T, max);
}

// 実効時間 T での出現間隔（秒）。スピード上限後も短くなり続ける
export function spawnIntervalAt(T) {
  const { startInterval, decayPerSec, minInterval } = CONFIG.spawn;
  return Math.max(minInterval, startInterval - decayPerSec * T);
}
