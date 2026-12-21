const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);

// キーボード / マウス / タッチ → ジャンプ要求。enabled=false のときは何もしない
export function createInput(canvas, onJump) {
  const input = { enabled: true, dispose };

  function onKey(e) {
    if (!JUMP_KEYS.has(e.code)) return;
    if (e.target instanceof HTMLButtonElement) return; // ボタン操作はジャンプにしない
    e.preventDefault(); // Space でページがスクロールしないように
    if (e.repeat || !input.enabled) return;
    onJump();
  }
  function onPointer(e) {
    e.preventDefault();
    if (input.enabled) onJump();
  }

  window.addEventListener('keydown', onKey);
  canvas.addEventListener('pointerdown', onPointer);

  function dispose() {
    window.removeEventListener('keydown', onKey);
    canvas.removeEventListener('pointerdown', onPointer);
  }
  return input;
}
