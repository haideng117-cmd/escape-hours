# weekly-games

数分で遊び切れる短編ブラウザゲームを週1本ペースで作るアーカイブ。

## 収録タイトル

- **Week 01**: [AM 2:14 のコインランドリー](./week01-laundromat/) — 深夜の無人コインランドリーからの短編脱出ゲーム（3〜5分）

## 制作思想・作り方

- [PLAYBOOK.md](./PLAYBOOK.md) — 短編脱出ゲームの企画・UI・画像生成・サウンド・開発モード・公開フローのまとめ

## ローカル確認

```bash
python -m http.server 8765
```

- 通常プレイ: `http://localhost:8765/week01-laundromat/`
- 開発モード（ピン設置・テスト機能・サウンド試聴）: `http://localhost:8765/week01-laundromat/?dev=1`

## デプロイ（Cloudflare Workers / Pages）

- 公開URL: https://weekly-games.ellan-hub.workers.dev/
- Week 01 直リンク: https://weekly-games.ellan-hub.workers.dev/week01-laundromat/

```bash
npx wrangler deploy
```
