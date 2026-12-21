import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../js/config.js';
import { drawPoop } from '../js/render/sprites.js';
import { createFakeCtx } from './helpers/fake-ctx.js';

const flying = (extra) => ({ type: 'flying', x: 500, ...CONFIG.obstacles.flying, ...extra });
const strokes = (o) => {
  const ctx = createFakeCtx();
  drawPoop(ctx, o, 0);
  return ctx.calls.filter((c) => c === 'stroke').length;
};

test('遅いうんちは、速いうんちより流れる線が少ない', () => {
  assert.ok(strokes(flying({ slow: true })) < strokes(flying({ slow: false })));
});

test('high / slow を持たない古いうんちも描ける', () => {
  const ctx = createFakeCtx();
  assert.doesNotThrow(() => drawPoop(ctx, { type: 'flying', x: 500, y: 34, w: 40, h: 36 }, 0));
  assert.ok(ctx.calls.length > 0);
});

test('2つ並びは地面うんちより多く描く', () => {
  const fills = (o) => {
    const ctx = createFakeCtx();
    drawPoop(ctx, o, 0);
    return ctx.calls.filter((c) => c === 'fill').length;
  };
  const ground = { type: 'ground', x: 500, ...CONFIG.obstacles.ground };
  const pair = { type: 'pair', x: 500, y: 0, w: 160, h: 36, unitW: 40 };
  assert.ok(fills(pair) > fills(ground));
});
