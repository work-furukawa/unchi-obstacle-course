import { normalizeSettings } from './settings.js';

// 自己ベストとサウンド設定の保存。localStorage が使えない環境でも落ちないようにする

function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function read(storage, key) {
  try {
    return storage ? storage.getItem(key) : null;
  } catch {
    return null;
  }
}

function write(storage, key, value) {
  try {
    if (!storage) return false;
    storage.setItem(key, String(value));
    return true;
  } catch {
    return false;
  }
}

const bestKey = (difficulty) => `unchi.best.${difficulty}`;

export function loadBest(difficulty, storage = defaultStorage()) {
  const n = Number.parseInt(read(storage, bestKey(difficulty)) ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// 自己ベストを更新したら true
export function saveBest(difficulty, meters, storage = defaultStorage()) {
  if (meters <= loadBest(difficulty, storage)) return false;
  return write(storage, bestKey(difficulty), meters);
}

export function loadSoundOn(storage = defaultStorage()) {
  return read(storage, 'unchi.sound') === '1';
}

export function saveSoundOn(on, storage = defaultStorage()) {
  write(storage, 'unchi.sound', on ? '1' : '0');
}

export function loadSettings(storage = defaultStorage()) {
  return normalizeSettings({
    character: read(storage, 'unchi.character'),
    season: read(storage, 'unchi.season'),
  });
}

export function saveSettings(settings, storage = defaultStorage()) {
  const { character, season } = normalizeSettings(settings);
  write(storage, 'unchi.character', character);
  write(storage, 'unchi.season', season);
}
