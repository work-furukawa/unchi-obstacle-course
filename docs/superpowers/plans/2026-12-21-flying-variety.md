# 飛んでくるうんちのバリエーション Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 飛んでくるうんちに「低い/高い」と「速い/遅い」の変化をつけ、どの配置も必ず避けられるようにする。

**Architecture:** うんちの種類は ground / flying / wall のまま。flying が出るたびに spawner が高さと速さを選び、うんちに `high` / `slow` / `relSpeed` を持たせる。公平性ルール `requiredGapSec` は種類名ではなくうんち（`{ type, high, relSpeed }`）を受け取り、高いうんちは「頭上を通り過ぎる間は地上にいる」時間を前後の必要間隔に入れる。

**Tech Stack:** Vanilla JS ES Modules、Canvas 2D、`node --test`

**Spec:** `docs/superpowers/specs/2026-12-21-flying-variety-design.md`

## Global Constraints

- 高いうんち: 地面からの高さ `highY: 80`。低いうんちは今のまま `y: 34`
- 遅いうんち: `slowExtraSpeed: 40`。速いうんちは今のまま `extraSpeed: 220`
- 出し方の初期値: `flyingVariants: { highFromT: 40, highChance: 0.4, slowChance: 0.5 }`（実効時間 T が 40 未満では高いうんちを出さない）
- 当たり判定（`hitboxShrink`）・ジャンプの物理・キャラクター・背景の色は変えない
- 調整値はすべて `js/config.js` に置く
- 公平性: 全難易度・全シードで、到達時刻の順に `requiredGapSec` 以上の間隔。ボットは全難易度 300 秒ノーミス

## Review Focus

1. 速さの違ううんちが混ざったとき: 後から出た速いうんちが、先に出た遅いうんちより先に（または近すぎて）人に届く配置が出ないこと
2. 壁（滞空の長い二段ジャンプ）の直後に高いうんち: 着地してから高いうんちが頭上に来ること
3. スピード上限（800px/s）付近の高い速いうんち: 頭上を通る時間が短くても必要間隔が負や 0 にならないこと
4. 高いうんちが背景（夏のひまわり・秋の紅葉・春の桜の花の高さ）に紛れず見分けられること
5. 一時停止・再開・難易度選択の流れで、うんちの新しい項目（`high` / `slow`）が欠けた古いオブジェクトを描いても例外にならないこと

---

### Task 1: 高さと速さの選択と公平性ルール

**Files:**
- Modify: `js/config.js`（`obstacles.flying` に `highY: 80, slowExtraSpeed: 40`、新しく `flyingVariants`）
- Modify: `js/game/spawner.js`
- Modify: `tests/spawner.test.js`, `tests/bot.test.js`, `tests/collision.test.js`

**Interfaces:**
- Produces:
  - `stepSpawner(...)` が返すうんち: `{ type, x, y, w, h, extraSpeed, arrival, high: boolean, slow: boolean, relSpeed: number }`（`relSpeed` = 出現時の `speed + extraSpeed`。ground / wall も `high:false, slow:false` と `relSpeed` を持つ）
  - `pickFlyingVariant(T, rng) → { high: boolean, slow: boolean }`
  - `requiredGapSec(prev, next)`: 引数は `{ type, high?, relSpeed? }`（`high` が真のときは `relSpeed` 必須）
  - `headPassSec(relSpeed) → number`: 高いうんちの当たり判定が人の当たり判定と横に重なる時間 `(人の当たり幅 + うんちの当たり幅) / relSpeed`

- [ ] **Step 1: 失敗するテストを書く**

`tests/collision.test.js` に追加:
- `高いうんちは、立っている人の頭の上を通る（当たらない）`: `{ x: CONFIG.playerX, y: CONFIG.obstacles.flying.highY, w: 40, h: 36 }` と `createPlayer()` が `intersects` しない
- `高いうんちは、ジャンプ中の人には当たる`: プレイヤー `y` が 30, 60, 100 のどれでも `intersects` する

`tests/spawner.test.js`:
- 公平性テストを `requiredGapSec(prev, cur)`（うんちそのもの）に変える。シードは今の 20 のまま
- `requiredGapSec` の比較テストは文字列ではなく `{ type }` を渡す形に直す
- `高いうんちの前後には、頭上を通る時間の半分ずつが入る`: `G = {type:'ground'}`, `H = {type:'flying', high:true, relSpeed:500}` として
  - `requiredGapSec(G, H) ≈ (airtimes().single - v1/g) + headPassSec(500)/2 + reactionSec`
  - `requiredGapSec(H, G) ≈ headPassSec(500)/2 + v1/g + reactionSec`
  - （誤差 1e-9 で比較）
- `遅い高いうんちは、速い高いうんちより広い間隔が必要`: relSpeed 320 と 500 で比較
- `T<40 では高いうんちが出ない`: easy の 0〜39 秒で `high` が 0 個
- `後半は4通り（低速い・低遅い・高速い・高遅い）すべて出る`: hard の 0〜300 秒
- `遅いうんちの relSpeed は speed + 40、速いうんちは speed + 220`
- 生成物の寸法テストに `high` / `slow` / `relSpeed` の型を追加し、`high` なら `y === highY`、そうでなければ `y === 34`（flying のとき）

`tests/bot.test.js`:
- ボットの「次のうんち」を x の順ではなく、人に届く時刻（`(o.x + o.w/2 - playerCenter) / (speed + o.extraSpeed)` が 0 以上で最小のもの）で選ぶ。高いうんちが次なら跳ばない
- 300 秒ノーミスのテストはそのまま（全難易度 × シード 1〜5）

- [ ] **Step 2: 実行して失敗を確認する**

Run: `npm test`
Expected: FAIL（`highY` / `high` / `headPassSec` が無い、ボットが高いうんちに当たる）

- [ ] **Step 3: 実装する**

- `pickFlyingVariant`: `high = T >= highFromT && rng() < highChance`、`slow = rng() < slowChance`
- 種類を `pendingType` として保持するのと同じく、flying の高さと速さも置けるまで保持する（毎ステップ選び直すと、間隔の短い組み合わせばかりが先に通る）
- `timing(o)`: 高いうんちは `{ lead: headPassSec(o.relSpeed)/2, after: headPassSec(o.relSpeed)/2 }`、それ以外は今のまま
- `relSpeed` は出現時の値を使う（スピードは増える一方なので、実際の通過時間はこれより短く、間隔は安全側になる）

- [ ] **Step 4: 実行して通ることを確認する**

Run: `npm test`
Expected: PASS（全件）

- [ ] **Step 5: コミット**

```bash
git add js/config.js js/game/spawner.js tests/spawner.test.js tests/bot.test.js tests/collision.test.js
git commit -m "feat: vary flying poop height and speed"
```

### Task 2: 見た目（遅いうんちの線・背景との見分け）と README

**Files:**
- Modify: `js/render/sprites.js`（遅いうんちの流れる線）
- Modify: `js/render/seasons.js`（ひまわりの高さ）
- Modify: `tests/seasons.test.js`
- Create: `tests/sprites.test.js`
- Modify: `README.md`

**Interfaces:**
- Consumes: Task 1 のうんち `{ high, slow }`

- [ ] **Step 1: 失敗するテストを書く**

`tests/sprites.test.js`（`tests/helpers/fake-ctx.js` を使う）:
- `遅いうんちは、速いうんちより流れる線が少ない`: `drawPoop` の `stroke` 呼び出し回数が slow < fast
- `high / slow を持たない古いうんちも描ける`: `{ type:'flying', x, y:34, w:40, h:36 }` で例外にならない

`tests/seasons.test.js` のひまわりテストを、低いうんちではなく **高いうんちの上端**（`groundY - (highY + h)`）より 20px 以上上に花の下端がある、に変える

- [ ] **Step 2: 実行して失敗を確認する**

Run: `npm test`
Expected: FAIL（線の数が同じ、ひまわりが高いうんちと重なる）

- [ ] **Step 3: 実装する**

- 遅いうんち: 線を 2 本にし、長さを短く（目安 10〜14px）、色を薄く
- ひまわり: 花の中心の高さを、高いうんちの上を通るまで上げる（目安 h 160〜190）

- [ ] **Step 4: 実行して通ることを確認する**

Run: `npm test`
Expected: PASS（全件）

- [ ] **Step 5: ブラウザで目で確認する**

4 季節それぞれで、低い・高い × 速い・遅いうんちを並べて描き、背景に紛れないことを確認する。特に秋の紅葉と春の桜の花の高さ（高いうんちが重なる高さ）

- [ ] **Step 6: README を更新する**

「うんちは 3 種類」の行の下に、飛んでくるうんちには低い（跳ぶ）と高い（くぐる＝跳ばない）、速いと遅いがあることを書く

- [ ] **Step 7: コミット**

```bash
git add js/render tests README.md
git commit -m "feat: show slow flying poops and keep backgrounds clear of high poops"
```
