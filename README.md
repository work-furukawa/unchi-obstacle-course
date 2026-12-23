# うんち障害物競争

ジャンプでうんちをよけて、どこまで走れるかな？
1〜3分で遊べる、かわいい暇つぶしゲームです。

**▶ 遊ぶ: https://work-furukawa.github.io/unchi-obstacle-course/**

| <img src="img/icon-pc.svg" width="72" alt=""> | <img src="img/icon-phone.svg" width="72" alt=""> |
|:---:|:---:|
| PC | スマホ（横向き） |

PC でもスマホでも、ブラウザだけで遊べます。インストールは不要です。スマホは横向きにして遊んでください。

## 遊び方

- **ジャンプ**: スペースキー / ↑キー / クリック / タップ
- **二段ジャンプ**: ジャンプ中にもう一度
- **一時停止**: ⏸ ボタン / Esc / P
- うんちに 3 回ぶつかるとゲームオーバー。走った距離がスコアになります
- うんちは 3 種類: 地面に置いてある・飛んでくる・壁のように積まれている（二段ジャンプでしか越えられない）
  - 飛んでくるうんちは、低いもの（跳んで越える）と高いもの（跳ばずに、立ったままくぐる）があります
  - 飛んでくる速さも 2 種類。遅いうんちは後ろの線が短く薄くなっています
- 難しくなってくると、2 つ並んだうんち（タイミングを合わせたジャンプか、二段ジャンプで越える）や、間をあけずに続けて来るうんちも出ます
  - 2 つ並びの間隔や、出始める時期・確率は `js/config.js`（`obstacles.pair`、`typeWeights`、`burst`）で変えられます
- 難易度は easy / normal / hard / super / hell の 5 段階。ある難易度の 1 分後が、次の難易度の開始状態です
- タイトル画面の「せってい」で、見た目を選べます（選んだ内容は次回も引き継がれます）
  - キャラクター: 男性・女性・子供・犬・猫・ゴリラ・うさぎ・馬
  - 背景: 春・夏・秋・冬
  - 変わるのは見た目だけで、難しさは変わりません

## ローカルで動かす

ビルドは不要です。静的ファイルを配信するだけで動きます（ES Modules を使うため、`file://` で直接開くのではなくサーバー経由で開いてください）。

```sh
python3 -m http.server 8000
# http://localhost:8000/ を開く
```

## テスト

ゲームロジック（`js/game/`）を Node.js 22 以上の標準テストランナーでテストします。依存パッケージはありません。

```sh
npm test
```

## 難易度の調整

スピード・うんちの量・ジャンプの強さなど、調整用の数値はすべて [`js/config.js`](js/config.js) にまとめています。

| 項目 | 内容 |
|---|---|
| `speed` | 開始スピード・加速・上限（px/秒） |
| `spawn` | うんちの出現間隔と、その短くなり方 |
| `typeWeights` | 3 種類のうんちの出現比率 |
| `physics` | 重力とジャンプの強さ |
| `difficultyOffsetSec` | 各難易度が共通カーブの何秒地点から始まるか |
| `fairness` | 避けられない配置を作らないための余裕 |

数値を変えたら `npm test` を実行してください。壁が二段ジャンプでしか越えられないこと、どの配置も避けられること（自動プレイで 300 秒ノーミス）などを確認します。

## GitHub Pages で公開する

公開中: https://work-furukawa.github.io/unchi-obstacle-course/ （`main` にマージすると数分で反映されます）

設定のしかた:

1. リポジトリの **Settings → Pages** を開く
2. **Build and deployment** の Source を **Deploy from a branch** にする
3. Branch を **`main`**、フォルダを **`/ (root)`** にして Save

## 構成

```
index.html        画面（canvas + メニュー）
css/style.css     レイアウト
js/config.js      調整用パラメータ
js/game/          ゲームロジック・設定の定義と保存（DOM に依存しない。テスト対象）
js/render/        Canvas 描画（characters.js: キャラクター、seasons.js: 季節の背景、sprites.js: うんち、hud.js: ハートと距離）
js/input.js       入力
js/audio.js       効果音・BGM（Web Audio で生成）
js/main.js        起動・ループ・画面遷移
tests/            テスト
docs/             仕様書と作業計画
```
