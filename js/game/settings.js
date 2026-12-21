// 設定画面で選べる見た目（DOM に依存しない）。見た目だけで、遊び方は変えない

export const CHARACTER_IDS = Object.freeze(['man', 'woman', 'child', 'dog', 'cat', 'gorilla', 'rabbit', 'horse']);
export const SEASON_IDS = Object.freeze(['spring', 'summer', 'autumn', 'winter']);
export const DEFAULT_SETTINGS = Object.freeze({ character: 'woman', season: 'spring' });

// 未知の値は項目ごとに既定値へ戻す
export function normalizeSettings(raw) {
  const character = CHARACTER_IDS.includes(raw?.character) ? raw.character : DEFAULT_SETTINGS.character;
  const season = SEASON_IDS.includes(raw?.season) ? raw.season : DEFAULT_SETTINGS.season;
  return { character, season };
}
