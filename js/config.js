// ★ ゲームの調整用パラメータはすべてここに集める。遊びながら数値を変えて調整する。
export const DIFFICULTIES = Object.freeze(['easy', 'normal', 'hard', 'super', 'hell']);

export const CONFIG = {
  // 画面（論理解像度）
  width: 960,
  height: 540,
  groundY: 460, // 地面の画面上の y 座標
  playerX: 160, // 人の左端の x 座標（固定）

  pxPerMeter: 50, // 距離の換算（px → m）
  maxDt: 1 / 30, // 1ステップで進める最大時間（処理落ち・タブ復帰対策）
  fixedDt: 1 / 120, // 固定タイムステップ

  lives: 3,
  invincibleSec: 1.5, // 被弾後の無敵時間

  // 難易度ごとの開始オフセット（秒）。「ある難易度の1分後 = 次の難易度の開始」
  difficultyOffsetSec: { easy: 0, normal: 60, hard: 120, super: 180, hell: 240 },

  // スピード（px/s）。T=260 で上限
  speed: { base: 280, accelPerSec: 2, max: 800 },

  // うんちの出現間隔（秒）。公平性ルールの下限に達するのは T≈430（スピード上限の後）
  spawn: { firstDelaySec: 1.0, startInterval: 2.2, decayPerSec: 0.003, minInterval: 0.5, jitter: 0.25 },

  // ジャンプの物理（px/s, px/s^2）
  physics: { gravity: 2400, jumpVelocity: 820, doubleJumpVelocity: 760 },

  player: { w: 40, h: 70 },
  hitboxShrink: 0.8, // 当たり判定を見た目より小さくする倍率

  // うんち（y は下端の地面からの高さ）
  obstacles: {
    ground: { w: 40, h: 36, y: 0 },
    // y: 低い（跳んで越える）、highY: 高い（立ったままくぐる）。extraSpeed: 速い、slowExtraSpeed: 遅い
    flying: { w: 40, h: 36, y: 34, highY: 80, extraSpeed: 220, slowExtraSpeed: 40 },
    wall: { w: 44, h: 180, y: 0 }, // 3段重ね
    // 2つ並び。w/h は1個ぶん。windowSec: 人の当たり判定がどちらかと横に重なっている時間（普通のジャンプで上にいられるのは約0.62秒）
    pair: { w: 40, h: 36, y: 0, windowSec: 0.38 },
  },

  // 飛んでくるうんちの高さと速さの選び方。高いうんちは実効時間 highFromT から出る
  flyingVariants: { highFromT: 40, highChance: 0.4, slowChance: 0.5 },

  // 連続: 実効時間 fromT から、地面か飛ぶうんちの後に chance の確率で、後ろに minExtra〜maxExtra 個が最短間隔で続く
  burst: { fromT: 150, chance: 0.25, minExtra: 1, maxExtra: 2 },

  // 実効時間 T が fromT 以上のときに使う出現比率（後勝ち）
  typeWeights: [
    { fromT: 0, ground: 1.0, flying: 0.0, wall: 0.0, pair: 0.0 },
    { fromT: 20, ground: 0.7, flying: 0.3, wall: 0.0, pair: 0.0 },
    { fromT: 40, ground: 0.55, flying: 0.25, wall: 0.2, pair: 0.0 },
    { fromT: 100, ground: 0.45, flying: 0.25, wall: 0.2, pair: 0.1 },
    { fromT: 180, ground: 0.35, flying: 0.3, wall: 0.2, pair: 0.15 },
  ],

  // 公平性ルール（避けられない配置を作らない）
  fairness: { reactionSec: 0.15, margin: 1.05 },
};
