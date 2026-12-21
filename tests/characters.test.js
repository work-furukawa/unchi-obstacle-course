import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTER_IDS } from '../js/game/settings.js';
import { CHARACTERS, drawCharacter } from '../js/render/characters.js';
import { createFakeCtx } from './helpers/fake-ctx.js';

const NAMES = { man: '男性', woman: '女性', child: '子供', dog: '犬', cat: '猫', gorilla: 'ゴリラ', rabbit: 'うさぎ', horse: '馬' };
const BASE = { x: 180, feetY: 460, groundY: 460, onGround: true, t: 0, blinking: false, hitAgo: -1 };
const STATES = {
  ground: { onGround: true },
  air: { onGround: false, feetY: 300 },
  blinking: { blinking: true },
  hit: { hitAgo: 0.1 },
};

function callsFor(id, opts) {
  const ctx = createFakeCtx();
  drawCharacter(ctx, id, { ...BASE, ...opts });
  return ctx.calls;
}

test('8 キャラが定義され、表示名が正しい', () => {
  assert.deepEqual(Object.keys(CHARACTERS), [...CHARACTER_IDS]);
  for (const id of CHARACTER_IDS) assert.equal(CHARACTERS[id].name, NAMES[id]);
});

test('全キャラ × 全状態で描画が例外を投げない', () => {
  for (const id of CHARACTER_IDS) {
    for (const [state, opts] of Object.entries(STATES)) {
      for (const t of [0, 0.37, 1.2]) {
        const calls = callsFor(id, { ...opts, t });
        const skipped = state === 'blinking' && Math.floor(t * 10) % 2 === 0;
        if (skipped) assert.equal(calls.length, 0, `${id} ${state} t=${t}`);
        else assert.ok(calls.length > 0, `${id} ${state} t=${t}`);
      }
    }
  }
});

test('未知の ID は女性として描く', () => {
  assert.deepEqual(callsFor('dragon', {}), callsFor('woman', {}));
});

test('被弾直後はびっくり顔になる（描画が変わる）', () => {
  for (const id of CHARACTER_IDS) {
    assert.notDeepEqual(callsFor(id, { hitAgo: 0.1 }), callsFor(id, {}), id);
  }
});

test('8 キャラはそれぞれ違う描画をする', () => {
  const seen = new Map();
  for (const id of CHARACTER_IDS) {
    const key = JSON.stringify(callsFor(id, {}));
    assert.ok(!seen.has(key), `${id} は ${seen.get(key)} と同じ描画`);
    seen.set(key, id);
  }
});
