// Web Audio で効果音と BGM を作る（音声ファイルは使わない）
// AudioContext はユーザー操作の中で作る（ブラウザの自動再生制限のため）

const NOTE = (n) => 440 * 2 ** ((n - 69) / 12); // MIDI ノート番号 → 周波数

// 明るい短いループ（8分音符、0 は休符）
const MELODY = [72, 76, 79, 76, 77, 74, 72, 0, 72, 76, 79, 84, 81, 79, 76, 0,
  74, 77, 81, 77, 76, 72, 74, 0, 71, 74, 79, 74, 72, 0, 72, 0];
const BASS = [48, 48, 53, 53, 50, 50, 55, 48];
const STEP_SEC = 60 / 150 / 2;

export function createAudio() {
  let ac = null;
  let master = null;
  let on = false;
  let bgmTimer = null;
  let bgmStep = 0;
  let bgmNextAt = 0;
  let wantBgm = false; // BGM を鳴らしたい状態か（AudioContext がまだ無くても覚えておく）

  function ensureContext() {
    if (!on) return;
    if (!ac) {
      // ユーザーがまだ一度も操作していなければ作らない（次の操作で作る）
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      ac = new Ctx();
      master = ac.createGain();
      master.gain.value = 0.35;
      master.connect(ac.destination);
    }
    if (ac.state !== 'running') ac.resume(); // suspended / iOS の interrupted から戻す
    if (wantBgm) startBgm();
  }
  // 保存された設定が ON でも、実際に鳴らせるのは最初のユーザー操作のあと
  // タッチの pointerdown はユーザー操作として扱われないので、pointerup / touchend / click でも解禁する
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) {
    window.addEventListener(type, ensureContext, { capture: true });
  }

  function tone({ from, to = from, dur, type = 'triangle', vol = 0.5, at = 0 }) {
    if (!on || !ac) return;
    const t0 = ac.currentTime + at;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  const SOUNDS = {
    jump: () => tone({ from: 400, to: 800, dur: 0.12 }),
    double: () => tone({ from: 620, to: 1240, dur: 0.12 }),
    hit: () => {
      tone({ from: 520, to: 180, dur: 0.18, type: 'sine', vol: 0.7 });
      tone({ from: 260, to: 220, dur: 0.12, type: 'square', vol: 0.12, at: 0.05 });
    },
    gameover: () => [523, 440, 349, 262].forEach((f, i) =>
      tone({ from: f, dur: 0.22, at: i * 0.2, vol: 0.45 })),
    countdown: () => tone({ from: 660, dur: 0.1, type: 'sine', vol: 0.35 }),
  };

  function scheduleBgm() {
    while (bgmNextAt < ac.currentTime + 0.3) {
      const at = bgmNextAt - ac.currentTime;
      const m = MELODY[bgmStep % MELODY.length];
      if (m) tone({ from: NOTE(m), dur: STEP_SEC * 0.9, type: 'square', vol: 0.06, at });
      if (bgmStep % 4 === 0) {
        const b = BASS[(bgmStep / 4) % BASS.length];
        tone({ from: NOTE(b), dur: STEP_SEC * 3.5, type: 'triangle', vol: 0.18, at });
      }
      bgmStep += 1;
      bgmNextAt += STEP_SEC;
    }
  }

  function startBgm() {
    wantBgm = true;
    if (!on || !ac || bgmTimer) return;
    bgmNextAt = ac.currentTime + 0.05;
    bgmTimer = setInterval(scheduleBgm, 100);
    scheduleBgm();
  }

  function stopBgm() {
    wantBgm = false;
    clearInterval(bgmTimer);
    bgmTimer = null;
  }

  return {
    setOn(value) {
      on = value;
      if (on) {
        ensureContext();
      } else {
        clearInterval(bgmTimer); // 鳴らしたい状態（wantBgm）は残し、ON に戻したら再開できるようにする
        bgmTimer = null;
      }
    },
    isOn: () => on,
    play(name) {
      SOUNDS[name]?.();
    },
    startBgm,
    stopBgm,
  };
}
