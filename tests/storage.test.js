import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBest, saveBest, loadSoundOn, saveSoundOn } from '../js/game/storage.js';

function fakeStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    _map: m,
  };
}

const throwingStorage = {
  getItem() { throw new Error('SecurityError'); },
  setItem() { throw new Error('QuotaExceededError'); },
};

test('未保存の自己ベストは 0', () => {
  assert.equal(loadBest('easy', fakeStorage()), 0);
});

test('より大きい値だけ保存し、更新したら true', () => {
  const s = fakeStorage();
  assert.equal(saveBest('easy', 100, s), true);
  assert.equal(loadBest('easy', s), 100);
  assert.equal(saveBest('easy', 50, s), false);
  assert.equal(saveBest('easy', 100, s), false);
  assert.equal(loadBest('easy', s), 100);
  assert.equal(s._map.get('unchi.best.easy'), '100');
});

test('難易度ごとに独立している', () => {
  const s = fakeStorage();
  saveBest('easy', 100, s);
  assert.equal(loadBest('hell', s), 0);
});

test('壊れた値は 0 として扱う', () => {
  const s = fakeStorage();
  s.setItem('unchi.best.easy', 'abc');
  assert.equal(loadBest('easy', s), 0);
  assert.equal(saveBest('easy', 10, s), true);
});

test('storage が例外を投げても落ちない', () => {
  assert.equal(loadBest('easy', throwingStorage), 0);
  assert.equal(saveBest('easy', 10, throwingStorage), false);
  assert.equal(loadSoundOn(throwingStorage), false);
  assert.doesNotThrow(() => saveSoundOn(true, throwingStorage));
});

test('storage が無い（null）ときも落ちない', () => {
  assert.equal(loadBest('easy', null), 0);
  assert.equal(saveBest('easy', 10, null), false);
  assert.equal(loadSoundOn(null), false);
  assert.doesNotThrow(() => saveSoundOn(true, null));
});

test('サウンド設定は初期値 OFF で、保存した値を復元する', () => {
  const s = fakeStorage();
  assert.equal(loadSoundOn(s), false);
  saveSoundOn(true, s);
  assert.equal(loadSoundOn(s), true);
  saveSoundOn(false, s);
  assert.equal(loadSoundOn(s), false);
});
