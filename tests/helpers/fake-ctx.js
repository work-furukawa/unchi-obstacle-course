// 呼び出しを記録するだけの偽の CanvasRenderingContext2D（描画のスモークテスト用）
export function createFakeCtx() {
  const calls = [];
  const props = {};
  const gradient = { addColorStop() {} };
  return new Proxy(props, {
    get(target, key) {
      if (key === 'calls') return calls;
      if (key in target) return target[key];
      return (...args) => {
        calls.push(String(key));
        if (key === 'createLinearGradient' || key === 'createRadialGradient') return gradient;
        if (key === 'measureText') return { width: 10 * String(args[0] ?? '').length };
        return undefined;
      };
    },
    set(target, key, value) {
      target[key] = value;
      return true;
    },
  });
}
