import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTER_IDS, SEASON_IDS, DEFAULT_SETTINGS, normalizeSettings } from '../js/game/settings.js';
import { loadSettings, saveSettings } from '../js/game/storage.js';

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), _map: m };
}
const throwingStorage = {
  getItem() { throw new Error('SecurityError'); },
  setItem() { throw new Error('QuotaExceededError'); },
};

test('選べるキャラクターと背景の ID', () => {
  assert.deepEqual([...CHARACTER_IDS], ['man', 'woman', 'child', 'dog', 'cat', 'gorilla', 'rabbit', 'horse']);
  assert.deepEqual([...SEASON_IDS], ['spring', 'summer', 'autumn', 'winter']);
  assert.deepEqual({ ...DEFAULT_SETTINGS }, { character: 'woman', season: 'spring' });
});

test('normalizeSettings は未知の値を項目ごとに既定値へ戻す', () => {
  assert.deepEqual(normalizeSettings(undefined), DEFAULT_SETTINGS);
  assert.deepEqual(normalizeSettings({ character: 'dragon', season: 'rainy' }), DEFAULT_SETTINGS);
  assert.deepEqual(normalizeSettings({ character: 'cat', season: 'xxx' }), { character: 'cat', season: 'spring' });
});

test('設定は保存して復元できる', () => {
  const s = fakeStorage();
  assert.deepEqual(loadSettings(s), DEFAULT_SETTINGS);
  saveSettings({ character: 'horse', season: 'winter' }, s);
  assert.deepEqual(loadSettings(s), { character: 'horse', season: 'winter' });
  assert.equal(s._map.get('unchi.character'), 'horse');
  assert.equal(s._map.get('unchi.season'), 'winter');
});

test('保存値が不正なら既定値', () => {
  const s = fakeStorage();
  s.setItem('unchi.character', 'dragon');
  s.setItem('unchi.season', 'autumn');
  assert.deepEqual(loadSettings(s), { character: 'woman', season: 'autumn' });
});

test('保存できない環境でも落ちない', () => {
  assert.deepEqual(loadSettings(throwingStorage), DEFAULT_SETTINGS);
  assert.deepEqual(loadSettings(null), DEFAULT_SETTINGS);
  assert.doesNotThrow(() => saveSettings({ character: 'cat', season: 'summer' }, throwingStorage));
  assert.doesNotThrow(() => saveSettings({ character: 'cat', season: 'summer' }, null));
});
