# escape-hours (ESCAPE HOURS)

数分で遊び切れる短編ブラウザゲームを、**時刻（24時間4桁表記 `HHMM`）**で管理・公開するアーカイブ。

## 収録タイトル

- **10:15**: [AM 10:15 の開運おみくじ堂](./1015/) — 初詣の無人おみくじ堂で『大凶』から《特大・大吉》へ大逆転して格子引き戸を開運解錠する短編脱出ゲーム（4〜5分）
- **19:40**: [PM 7:40 の寝台個室](./1940/) — 夜行寝台特急『STELLA EXPRESS』の部屋丸ごと秘密箱から《金の食堂車チケット》を見つけ出す短編脱出ゲーム（3〜5分）
- **21:25**: [PM 9:25 のイルミイベント](./2125/) — 特別点灯が始まらず出口を塞ぐ二人の手を離させる冬のイルミイベントからの短編脱出ゲーム（4〜5分）
- **18:02**: [PM 6:02 の駅員室](./1802/) — 夕暮れの小さな駅の信号扱所・通票鎖錠と電気鎖錠からの短編脱出ゲーム（3〜5分）
- **06:35**: [AM 6:35 のからくり茶室](./0635/) — 凍る雪見障子と銅火鉢が対比する三英傑のからくり茶室からの短編脱出ゲーム（4〜5分）
- **15:20**: [PM 3:20 の天文台ドーム](./1520/) — 太陽黒点観測を終えた古い金属ドームからの短編脱出ゲーム（3〜5分）
- **08:05**: [AM 8:05 の放送室](./0805/) — 朝の光がブラインド越しに差す防音スタジオからの短編脱出ゲーム（3〜5分）
- **14:10**: [PM 2:10 の地下閉架書庫](./1410/) — 移動書架とカード目録に囲まれた大学図書館の地下閉架書庫からの短編脱出ゲーム（3〜5分）
- **16:45**: [PM 4:45 の理科準備室](./1645/) — 西日の差し込む旧校舎の理科準備室からの短編脱出ゲーム（3〜5分）
- **05:32**: [AM 5:32 の映写室](./0532/) — 夜明け前の35mm映写室からの短編脱出ゲーム（3〜5分）
- **23:48**: [PM 11:48 の暗室](./2348/) — 閉館ロックされた貸し暗室からの短編脱出ゲーム（3〜5分）
- **02:15**: [AM 2:15 のコインランドリー](./0215/) — 深夜の無人コインランドリーからの短編脱出ゲーム（3〜5分）

## 制作思想・作り方

- [PLAYBOOK.md](./PLAYBOOK.md) — 短編脱出ゲームの企画・UI・画像生成・サウンド・開発モード・公開フローのまとめ

## ローカル確認

```bash
python -m http.server 8765
```

- 一覧トップ: `http://localhost:8765/`
- 23:48（暗室）: `http://localhost:8765/2348/`
- 02:15（コインランドリー）: `http://localhost:8765/0215/`（開発モードは `?dev=1`）

## デプロイ（Cloudflare Workers / Pages）

- 公開URL: https://escape-hours.ellan-hub.workers.dev/
- 10:15（開運おみくじ堂）: https://escape-hours.ellan-hub.workers.dev/1015/
- 19:40（寝台個室）: https://escape-hours.ellan-hub.workers.dev/1940/
- 21:25（イルミイベント）: https://escape-hours.ellan-hub.workers.dev/2125/
- 18:02（駅員室）: https://escape-hours.ellan-hub.workers.dev/1802/
- 06:35（からくり茶室）: https://escape-hours.ellan-hub.workers.dev/0635/
- 15:20（天文台ドーム）: https://escape-hours.ellan-hub.workers.dev/1520/
- 08:05（放送室）: https://escape-hours.ellan-hub.workers.dev/0805/
- 14:10（地下閉架書庫）: https://escape-hours.ellan-hub.workers.dev/1410/
- 16:45（理科準備室）: https://escape-hours.ellan-hub.workers.dev/1645/
- 05:32（映写室）: https://escape-hours.ellan-hub.workers.dev/0532/
- 23:48（暗室）: https://escape-hours.ellan-hub.workers.dev/2348/
- 02:15（コインランドリー）: https://escape-hours.ellan-hub.workers.dev/0215/

```bash
npx wrangler deploy
```
