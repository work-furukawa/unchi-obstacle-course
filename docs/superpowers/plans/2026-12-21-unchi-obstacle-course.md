# うんち障害物競争 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ジャンプ／二段ジャンプだけで遊ぶ、横スクロールの距離スコア制ランゲーム「うんち障害物競争」を、ビルドなしの静的サイトとして作る。

**Architecture:** ゲームロジック（`js/game/`）は DOM / Canvas に依存しない純粋な ES Modules にし、`node --test` で自動テストする。描画（`js/render/`）は Canvas 2D の図形だけで行う。メニューやボタンは canvas の上に重ねた DOM で作る。調整用の数値はすべて `js/config.js` に集める。

**Tech Stack:** HTML / CSS / JavaScript（ES Modules、ビルドなし）、Canvas 2D、Web Audio API、Node.js 20+ の `node:test`（テスト専用）

**Spec:** `docs/superpowers/specs/2026-12-21-unchi-obstacle-course-design.md`

## Global Constraints

- 外部ライブラリ・CDN・画像ファイル・音声ファイルは使わない
- ビルド工程は作らない。リポジトリのルートを GitHub Pages でそのまま配信する（`.nojekyll` を置く）
- `package.json` はテスト実行用のみ（`"type": "module"`、`"test": "node --test"`、依存パッケージなし）
- 論理解像度は 960×540（16:9）
- 難易度 ID は `easy` / `normal` / `hard` / `super` / `hell`。開始オフセットは 0 / 60 / 120 / 180 / 240 秒
- スピードには上限を設ける。上限に達したあとも出現頻度だけは増え続け、公平性ルールの最小間隔に近づいていく
- 公平性ルール: 通常ジャンプの最高到達点 < 壁の高さ < 二段ジャンプの最高到達点。地面うんち・飛んでくるうんちは通常ジャンプで越えられる
- ライフは 3。被弾後は 1.5 秒無敵（点滅）
- サウンドの初期状態は OFF
- 見た目は「パステル・ゆるかわ」（spec 5.5）。うんちには目・笑顔・ピンクのほっぺを付ける
- 画面に出す文言は日本語。タイトルは「うんち障害物競争」

## Review Focus

1. **連打しても三段ジャンプにならない**: 空中で 3 回目以降の入力は無視する → Task 2 のテスト
2. **フレームが大きく飛んだとき（タブ復帰・処理落ち）**: うんちが人をすり抜けたり、まとめて何回も当たったりしない。`stepGame` は dt を `CONFIG.maxDt` で切り詰める → Task 5 のテスト
3. **壁（3 つ重なったうんち）にぶつかったとき**: 失うライフは 1 つだけ（無敵時間で守る） → Task 5 のテスト
4. **localStorage が使えない環境**（Safari のプライベートブラウズなど。例外を投げる）: クラッシュせず、自己ベストを 0 として扱う → Task 6 のテスト
5. **カウントダウン中・一時停止中・ボタン上での入力**: ジャンプとして溜め込まれず、再開した瞬間に勝手に跳ばない → Task 8 の手動確認

---

## File Structure

```
index.html                 canvas + DOM オーバーレイ（各画面・HUDボタン・縦持ち案内）
css/style.css              全画面レイアウト、オーバーレイ、縦持ち案内
.nojekyll                  GitHub Pages 用（空ファイル）
package.json               テスト実行用
js/config.js               CONFIG / DIFFICULTIES（調整用の数値はここだけ）
js/game/rng.js             シード付き乱数（テストで再現できるようにする）
js/game/difficulty.js      実効時間 → スピード・出現間隔
js/game/player.js          ジャンプ・二段ジャンプ・重力・到達高さ・滞空時間
js/game/collision.js       当たり判定（AABB）
js/game/spawner.js         うんちの生成と公平性ルール
js/game/game.js            1 プレイ分の状態（距離・ライフ・無敵・ゲームオーバー）
js/game/storage.js         難易度ごとの自己ベスト保存
js/render/scene.js         背景（空・雲・地面の多重スクロール）
js/render/sprites.js       人・うんちの図形描画
js/render/hud.js           ハート・距離
js/input.js                キー / マウス / タッチ → 「ジャンプ要求」
js/audio.js                Web Audio の効果音・BGM
js/main.js                 起動、ループ、画面遷移、DOM 連携
tests/*.test.js            ロジックのテスト
```

座標系（全タスク共通）: `x` は画面左からの px。高さ方向は**地面からの高さ `y`（上向きが正）**で持つ。描画するときだけ `screenY = CONFIG.groundY - y` に変換する。

---

### Task 1: 土台・設定・難易度カーブ

**Files:**
- Create: `package.json`, `.nojekyll`, `js/config.js`, `js/game/rng.js`, `js/game/difficulty.js`
- Test: `tests/difficulty.test.js`

**Interfaces:**
- Produces:
  - `CONFIG`（下記の初期値）
  - `DIFFICULTIES: readonly string[]`（`['easy','normal','hard','super','hell']`）
  - `createRng(seed: number): () => number`（mulberry32。戻り値は [0,1)）
  - `effectiveTime(difficulty: string, elapsed: number): number`
  - `speedAt(T: number): number`（px/s）
  - `spawnIntervalAt(T: number): number`（秒）

`js/config.js` の初期値（遊びながら調整する前提）:
```js
export const DIFFICULTIES = Object.freeze(['easy', 'normal', 'hard', 'super', 'hell']);
export const CONFIG = {
  width: 960, height: 540, groundY: 460, playerX: 160,
  pxPerMeter: 50, maxDt: 1 / 30, fixedDt: 1 / 120,
  lives: 3, invincibleSec: 1.5,
  difficultyOffsetSec: { easy: 0, normal: 60, hard: 120, super: 180, hell: 240 },
  speed: { base: 280, accelPerSec: 2, max: 800 },          // T=260 で上限
  spawn: { startInterval: 2.2, decayPerSec: 0.003, minInterval: 0.5, jitter: 0.25 }, // 公平性の下限に達するのは T≈430（上限の後）
  physics: { gravity: 2400, jumpVelocity: 820, doubleJumpVelocity: 760 },
  player: { w: 40, h: 70 },
  hitboxShrink: 0.8,
  obstacles: {
    ground: { w: 40, h: 36, y: 0 },
    flying: { w: 40, h: 36, y: 34, extraSpeed: 220 },
    wall:   { w: 44, h: 180, y: 0 },                       // 3段重ね
  },
  typeWeights: [ // T 以上のときに使う重み（後勝ち）
    { fromT: 0,   ground: 1.0, flying: 0.0, wall: 0.0 },
    { fromT: 20,  ground: 0.7, flying: 0.3, wall: 0.0 },
    { fromT: 40,  ground: 0.55, flying: 0.25, wall: 0.2 },
    { fromT: 180, ground: 0.45, flying: 0.3, wall: 0.25 },
  ],
  fairness: { reactionSec: 0.15, margin: 1.05 },
};
```

- [ ] **Step 1: テストを書く** — `tests/difficulty.test.js`（`node:test` + `node:assert/strict`）
  - `effectiveTime('easy', 60) === effectiveTime('normal', 0)`。normal→hard、hard→super、super→hell も同様
  - 存在しない難易度で `effectiveTime` は例外を投げる
  - `speedAt(0) === 280`。`speedAt` は単調非減少で、`speedAt(10000) === CONFIG.speed.max`
  - `spawnIntervalAt` は狭義単調減少で、`spawnIntervalAt(300) < spawnIntervalAt(260)`（上限後も頻度が増える）。`spawnIntervalAt(10000) === CONFIG.spawn.minInterval`
  - `createRng(1)` を 2 つ作ると同じ列を返す。値はすべて `0 <= v < 1`
- [ ] **Step 2: `npm test` を実行し、失敗することを確認**
- [ ] **Step 3: 実装する** — `speedAt = min(base + accel*T, max)`、`spawnIntervalAt = max(minInterval, startInterval - decayPerSec*T)`。`package.json` は `{"name":"unchi-obstacle-course","private":true,"type":"module","scripts":{"test":"node --test"}}`。`.nojekyll` は空ファイル
- [ ] **Step 4: `npm test` を実行し、PASS を確認**
- [ ] **Step 5: コミット** `feat: add config, rng and difficulty curve`

### Task 2: 人の物理（ジャンプ・二段ジャンプ）

**Files:**
- Create: `js/game/player.js`
- Test: `tests/player.test.js`

**Interfaces:**
- Consumes: `CONFIG.physics`
- Produces:
  - `createPlayer(): { y: number, vy: number, jumps: number }`（初期値は y=0、vy=0、jumps=0）
  - `tryJump(p): 'jump' | 'double' | null`（p を書き換える）
  - `updatePlayer(p, dt: number): void`（重力をかけ、着地したら y=0・vy=0・jumps=0 にする）
  - `maxHeights(physics = CONFIG.physics): { single: number, double: number }`（double は 1 段目の頂点で 2 段目を押した場合）
  - `airtimes(physics = CONFIG.physics): { single: number, double: number }`（秒。double は頂点で 2 段目を押した場合）

- [ ] **Step 1: テストを書く**
  - 地上で `tryJump` → `'jump'`、`vy === jumpVelocity`
  - 空中でもう一度 → `'double'`、`vy === doubleJumpVelocity`
  - 3 回目 → `null`、vy は変わらない（**Review Focus 1**）
  - `updatePlayer` を dt=1/120 で回すと着地し、`jumps === 0` に戻る。着地後は再び `'jump'` になる
  - シミュレーションで測った最高到達点が `maxHeights().single` と ±2px で一致する
  - `maxHeights().single < CONFIG.obstacles.wall.h < maxHeights().double`（壁は二段ジャンプでしか越えられない）
  - `CONFIG.obstacles.ground.h` と `flying.y + flying.h` はどちらも `maxHeights().single` より小さい
- [ ] **Step 2: 失敗を確認**（`npm test`）
- [ ] **Step 3: 実装する** — single = v1²/2g。double = v1²/2g + v2²/2g。airtime single = 2v1/g。airtime double = v1/g + (v2 + √(v2² + 2g·h1))/g
- [ ] **Step 4: PASS を確認**
- [ ] **Step 5: コミット** `feat: add player jump physics`

### Task 3: 当たり判定

**Files:**
- Create: `js/game/collision.js`
- Test: `tests/collision.test.js`

**Interfaces:**
- Consumes: `CONFIG.playerX`、`CONFIG.player`、`CONFIG.hitboxShrink`
- Produces:
  - 型 `Rect = { x, y, w, h }`（x は左端、y は下端の地面からの高さ）
  - `playerRect(p): Rect`、`obstacleRect(o): Rect`。どちらも見た目の矩形を中心基準で `hitboxShrink` 倍に縮める
  - `intersects(a: Rect, b: Rect): boolean`（辺が接しているだけなら false）

- [ ] **Step 1: テストを書く** — 重なる・離れている・辺が接するだけ（false）。地上の人と、x が重なる地面うんちは当たる。y=150 まで跳んだ人と同じうんちは当たらない
- [ ] **Step 2: 失敗を確認**
- [ ] **Step 3: 実装する**
- [ ] **Step 4: PASS を確認**
- [ ] **Step 5: コミット** `feat: add collision detection`

### Task 4: うんち生成と公平性ルール

**Files:**
- Create: `js/game/spawner.js`
- Test: `tests/spawner.test.js`

**Interfaces:**
- Consumes: `speedAt`、`spawnIntervalAt`、`airtimes`、`CONFIG.obstacles`、`CONFIG.typeWeights`、`CONFIG.fairness`、rng
- Produces:
  - 型 `Obstacle = { type: 'ground'|'flying'|'wall', x, y, w, h, extraSpeed, arrival }`（`arrival` は人の位置に届く予定時刻で、テストと検証に使う）
  - `createSpawner(rng): { t: number, nextSpawnAt: number, lastArrival: number, lastType: string|null }`
  - `pickType(T: number, rng): Obstacle['type']`
  - `requiredGapSec(type): number` = `(type === 'wall' ? airtimes().double : airtimes().single) + CONFIG.fairness.reactionSec`
  - `stepSpawner(s, T: number, speed: number, dt: number): Obstacle | null`（新しく出たうんちを返す。出なければ null）

生成アルゴリズム（テストだけでは決まらないので明記する）:
```
s.t += dt
if s.t < s.nextSpawnAt: return null
type = pickType(T, rng)
x = CONFIG.width + 20
relSpeed = speed + (type === 'flying' ? extraSpeed : 0)
arrival = s.t + (x - CONFIG.playerX) / relSpeed
if s.lastType && arrival < s.lastArrival + requiredGapSec(s.lastType) * margin:
    return null            // 間に合わない配置は出さず、次のフレームで再判定する
s.lastArrival = arrival; s.lastType = type
s.nextSpawnAt = s.t + spawnIntervalAt(T) * (1 + jitter * (rng()*2 - 1))
return { type, x, ...CONFIG.obstacles[type], arrival }
```
間に合わない配置は見送るので、上限に達したあとの間隔は自然に「最小の公平間隔」へ近づく。

- [ ] **Step 1: テストを書く**
  - **公平性**: 5 つの難易度それぞれで、`createRng(seed)`（seed 1〜20）を使い、600 秒ぶん dt=1/120 で回す（T と speed は `effectiveTime` / `speedAt` から計算）。連続するうんちの `arrival` の差が、すべて `requiredGapSec(前のtype)` 以上になる
  - T=0〜19 では `pickType` が `'ground'` しか返さない
  - 後半ほど出現数が多い: seed 1〜20 の合計で、hell の 0〜60 秒の出現数 > easy の 0〜60 秒の出現数
  - スピード上限のあと: seed 1〜20 の合計で、hell の経過 60〜120 秒（T=300〜360）の出現数 > 経過 0〜60 秒（T=240〜300）の出現数
- [ ] **Step 2: 失敗を確認**
- [ ] **Step 3: 実装する**（上のアルゴリズムどおり）
- [ ] **Step 4: PASS を確認**
- [ ] **Step 5: コミット** `feat: add fair obstacle spawner`

### Task 5: 1 プレイ分の状態（距離・ライフ・無敵・ゲームオーバー）

**Files:**
- Create: `js/game/game.js`
- Test: `tests/game.test.js`

**Interfaces:**
- Consumes: Task 1〜4 のすべて
- Produces:
  - `createGame(difficulty: string, rng = Math.random): Game`
  - 型 `Game = { difficulty, elapsed, distance /*px*/, lives, invincibleUntil, lastHitAt /*初期値 -Infinity*/, player, obstacles: Obstacle[], spawner, over: boolean }`
  - `stepGame(g, dt: number, jumpPressed: boolean): GameEvent[]`。`GameEvent` は `'jump' | 'double' | 'hit' | 'gameover'`。`over` のあとは何もせず `[]` を返す
  - `distanceMeters(g): number` = `Math.floor(g.distance / CONFIG.pxPerMeter)`
  - `isBlinking(g): boolean`（無敵中なら true）

`stepGame` の処理順: dt を `CONFIG.maxDt` で切り詰める → elapsed を進める → T と speed を計算 → ジャンプ入力 → `updatePlayer` → うんちを `speed + extraSpeed` で左へ動かし、画面外に出たものを消す → `stepSpawner` → 無敵中でなければ当たり判定（同じフレームで当たるのは最大 1 回）→ ライフが 0 になったら `over` と `'gameover'` → `distance += speed * dt`

- [ ] **Step 1: テストを書く**
  - 初期値: lives=3、over=false、distanceMeters=0
  - 地上の人の位置に地面うんちを直接置いて 1 ステップ → `['hit']` を含み、lives=2
  - **Review Focus 3**: 人の位置に壁を置き、無敵時間内に何十ステップ回しても lives=2 のまま。1.5 秒を過ぎ、まだ重なっていれば再び当たる
  - 3 回当たると `'gameover'`、over=true。その後の `stepGame` は `[]`
  - **Review Focus 2**: `stepGame(g, 5, false)` で elapsed は `CONFIG.maxDt` しか進まない
  - うんちのない状態で easy を 1 秒（dt=1/120×120）回すと、distance は speedAt の積分（≒280〜282px）
  - 画面左端より外に出たうんちは `obstacles` から消える
- [ ] **Step 2: 失敗を確認**
- [ ] **Step 3: 実装する**
- [ ] **Step 4: PASS を確認**
- [ ] **Step 5: コミット** `feat: add game session logic`

### Task 6: 自己ベストの保存

**Files:**
- Create: `js/game/storage.js`
- Test: `tests/storage.test.js`

**Interfaces:**
- Produces:
  - `loadBest(difficulty: string, storage = globalThis.localStorage): number`
  - `saveBest(difficulty: string, meters: number, storage = globalThis.localStorage): boolean`（更新したら true）
  - `loadSoundOn(storage?) : boolean` / `saveSoundOn(on: boolean, storage?) : void`（初期値 false）
  - キー: `unchi.best.<difficulty>`、`unchi.sound`

- [ ] **Step 1: テストを書く**（Map を使った偽 storage で）
  - 未保存なら 0。より大きい値で `saveBest` → true で、値が変わる。小さい値や同じ値 → false で、値は変わらない。難易度ごとに独立している
  - 壊れた値（`'abc'`）は 0 として扱う
  - **Review Focus 4**: getItem / setItem が例外を投げる storage と、`undefined` を渡したとき、`loadBest` は 0、`saveBest` は false を返し、例外を外に投げない。`loadSoundOn` は false
- [ ] **Step 2: 失敗を確認**
- [ ] **Step 3: 実装する**（全体を try/catch で囲む）
- [ ] **Step 4: PASS を確認**
- [ ] **Step 5: コミット** `feat: add best score storage`

### Task 7: 描画と遊べるゲームループ（easy 固定）

**Files:**
- Create: `index.html`, `css/style.css`, `js/render/scene.js`, `js/render/sprites.js`, `js/render/hud.js`, `js/input.js`, `js/main.js`

**Interfaces:**
- Consumes: `createGame`、`stepGame`、`distanceMeters`、`isBlinking`、`CONFIG`
- Produces:
  - `drawScene(ctx, scrollPx: number): void`（空のグラデーション #ffe3ef→#e3f3ff、白い雲を地面の 0.3 倍の速さで流す、地面 #cdeab0 と上端の帯 #b6dd94）
  - `drawPlayer(ctx, p, t: number, blinking: boolean, hitAgo: number): void`（服 #ffb4c8、肌 #ffe2cf、髪 #7a5a4a、ズボン #9fb7e8、ほっぺ #ffb3c7。地上では脚を交互に振る。点滅は約 10Hz で描画を飛ばす）。被弾リアクションは `hitAgo`（= elapsed − lastHitAt）が 0.3 秒未満のあいだ、描画だけを小さく上下に跳ねさせる。物理には影響させない。シグネチャは `drawPlayer(ctx, p, t, blinking, hitAgo)`
  - `drawPoop(ctx, o: Obstacle, t: number): void`（3 段の楕円 #c99a7a / #d4a888 / #ddb596、目、笑顔、ピンクのほっぺ。壁は 3 段に積む。飛んでくるうんちは後ろに流れる線を付ける。ブレインストーミングの案 A の SVG と同じ形）
  - `drawHud(ctx, lives: number, meters: number): void`（左上にハート、右上に「1234 m」。丸みのあるシステムフォント）
  - `createInput(canvas, onJump: () => void): { enabled: boolean, dispose(): void }`（keydown の Space / ArrowUp / KeyW はキーリピートを無視。canvas 上の pointerdown。Space でページがスクロールしないよう preventDefault。`enabled=false` のときは何もしない）
  - `main.js`: canvas を 960×540 の論理解像度で `devicePixelRatio` 倍にし、ウィンドウに合わせて 16:9 のまま拡大縮小する。固定ステップ `CONFIG.fixedDt` のアキュムレータで `stepGame` を呼ぶ（ジャンプ入力は次のステップで 1 回だけ消費）。描画は `requestAnimationFrame`

- [ ] **Step 1: 上記を実装する**（ここではまだ easy で即開始し、ゲームオーバーになったら止まるだけ）
- [ ] **Step 2: 自動テストを実行** — `npm test` が全 PASS のままであること
- [ ] **Step 3: 手動確認** — `python3 -m http.server 8000` で `http://localhost:8000/` を開く（Playwright などのブラウザ操作でも可）。確認項目:
  - 背景が流れ、人は横に動かない
  - Space・クリックでジャンプ、空中でもう一度押すと二段ジャンプ、3 回目は無反応
  - 3 種類のうんちが出て、壁は二段ジャンプでしか越えられない
  - 被弾するとハートが減って点滅する。3 回でゲームが止まる
  - コンソールにエラーが出ない
  - 画面幅を変えても 16:9 のままくっきり描かれる
- [ ] **Step 4: コミット** `feat: render game and playable loop`

### Task 8: 画面遷移・一時停止・縦持ち案内

**Files:**
- Modify: `index.html`, `css/style.css`, `js/main.js`

**Interfaces:**
- Consumes: Task 5〜7、`loadBest` / `saveBest`
- Produces: 画面状態 `'title' | 'select' | 'countdown' | 'playing' | 'paused' | 'gameover'`。`main.js` 内の `setScreen(name)` で DOM オーバーレイを切り替える

画面と文言:
- タイトル: 「うんち障害物競争」＋「スタート」ボタン
- 難易度選択: 5 つのボタン（easy / normal / hard / super / hell）。それぞれに「ベスト ◯◯ m」を表示
- カウントダウン: 「3」「2」「1」を 1 秒ずつ表示してから playing へ
- プレイ中: 右上に 🔊/🔇 ボタンと ⏸ ボタン（DOM）
- 一時停止: 「つづける」「難易度選択へ」。「つづける」の後はカウントダウンを挟んでから再開する
- ゲームオーバー: 「◯◯ m」「ベスト ◯◯ m」（更新したら「NEW!」）、「もう一度」（同じ難易度でカウントダウンから）、「難易度選択へ」
- 縦持ち案内: `(orientation: portrait) and (pointer: coarse)` のとき「横にしてね」を全面に表示。playing 中に縦向きになったら paused にする
- `visibilitychange` で hidden になったら、playing 中は paused にする

- [ ] **Step 1: 実装する** — playing 以外では `input.enabled = false`。playing に入るときに溜まっているジャンプ要求を捨てる。ボタンは DOM なので canvas の pointerdown は発火しない。ボタンの keydown（Space で押したとき）は stopPropagation する
- [ ] **Step 2: `npm test` が全 PASS のままであること**
- [ ] **Step 3: 手動確認**
  - 全画面の遷移を一通り試す
  - 難易度ごとにベストが保存され、リロードしても残る
  - **Review Focus 5**: カウントダウン中や一時停止中に Space を連打しても、開始・再開の瞬間に跳ばない。⏸ ボタンやサウンドボタンを押しても跳ばない
  - 別タブに切り替えて戻ると一時停止している
  - DevTools のモバイル表示で縦向きにすると「横にしてね」が出て、プレイ中なら止まる
- [ ] **Step 4: コミット** `feat: add screens, pause and orientation guard`

### Task 9: サウンド

**Files:**
- Create: `js/audio.js`
- Modify: `js/main.js`

**Interfaces:**
- Consumes: `loadSoundOn` / `saveSoundOn`
- Produces: `createAudio(): { setOn(on: boolean): void, isOn(): boolean, play(name: 'jump'|'double'|'hit'|'gameover'|'countdown'): void, startBgm(): void, stopBgm(): void }`

- [ ] **Step 1: 実装する**
  - AudioContext は、最初にサウンドを ON にしたユーザー操作の中で作る（自動再生の制限対策）
  - 効果音: jump は短い上昇音（三角波で 400→800Hz、0.12 秒）、double はそれより高く、hit は「ぷにっ」（低めの下降音）、gameover は下降するフレーズ
  - BGM: 短い明るいループ。playing 中だけ鳴らし、paused / gameover では止める
  - 初期状態は OFF。設定は `saveSoundOn` で保存し、次に開いたときに復元する（復元が ON でも、実際に鳴るのは最初のユーザー操作のあと）
- [ ] **Step 2: `npm test` が全 PASS のままであること**
- [ ] **Step 3: 手動確認** — 開いた時点では音が鳴らない。ON にするとジャンプ・被弾・ゲームオーバー・BGM が鳴る。OFF ですべて止まる。リロードしても設定が残る
- [ ] **Step 4: コミット** `feat: add synthesized sound`

### Task 10: 仕上げと公開準備

**Files:**
- Modify: `README.md`, `index.html`（`<meta name="viewport">`、`theme-color`、タイトル、説明文）

- [ ] **Step 1: README を書く** — 遊び方、ローカルでの起動方法（`python3 -m http.server`）、テスト方法（`npm test`）、調整は `js/config.js` で行うこと、GitHub Pages の設定（Settings → Pages → Deploy from a branch → `main` / root）
- [ ] **Step 2: 全体確認** — `npm test` が全 PASS。ブラウザで 5 つの難易度を各 1 回ずつ遊び、コンソールにエラーが出ないこと。スマホ相当の画面（DevTools、横向き）でタップして遊べること
- [ ] **Step 3: コミット** `docs: add README and finalize for GitHub Pages`
