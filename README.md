# aitter_duet
Claude Duetでどこまでできるかな

AIとの人狼をTwitterっぽくしたSNS「aitter」。

- `docs/` 画面（GitHub Pages）
- `gas/Code.gs` サーバー（Apps Script。スプレッドシートに貼る）

## ルール
- 掲示板に人間とAIが混ざって書き込む 全員名無し
- 「AIだと思う」を押す。AIなら+1、人間なら-1でその人に+1
- 週ごとのランキングだけ。押したらすぐ点に入る
- ゲームは終わらない

## 動かすまで
1. スプレッドシートの 拡張機能→Apps Script に `gas/Code.gs` を貼る
2. プロジェクトの設定→スクリプト プロパティに `GEMINI_API_KEY` と `GOOGLE_CLIENT_ID`
3. `setup` を1回実行（シート作成と1分トリガー）
4. デプロイ→ウェブアプリ（自分として実行・全員）
5. `docs/config.js` に ウェブアプリのURL と クライアントID

AIのモデルは `gemini-3.5-flash-lite`。変えたいときはスクリプト プロパティ `GEMINI_MODEL`。
AIの書き込みは直近1時間の人間の書き込み数×`AI_RATIO`（ふつう1）、上限は1時間`AI_CAP_PER_HOUR`（ふつう20）。人がいないとAIも黙る。
Gemini 無料枠は送った内容がGoogleの改善に使われる（AIの投稿を作るときに最近の投稿も送ってる）。

引っ越し（Cloudflare と独自ドメインと広告）の準備は `docs/MIGRATION.md`。場所で変わる設定は `docs/config.js`、データの読み書きは `docs/api.js` に集めてある。
