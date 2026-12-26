# 把遊戲放上網路

## A. 連線伺服器：可以一起玩、有排行、有雲端進度

需要一台能一直開著的電腦或雲端主機，安裝 Node.js 18 以上。沒有其他套件要裝。

```
node server/server.mjs
```

開啟 `http://電腦的位址:8080` 就能玩。同一個 Wi-Fi 裡的手機和電腦會在同一座城市碰面。

要讓外面的人連進來，需要 HTTPS 網址。最省事的做法是用雲端服務：

- **Render（推薦，免費、不用信用卡）**：
  1. 打開 <https://render.com/deploy?repo=https://github.com/onion3and11-cpu/taichung-night-drive>，用 GitHub 帳號登入。
  2. 它會自己讀 `render.yaml`，按「Apply」或「Deploy」，等幾分鐘。
  3. 完成後會給一個 `https://…….onrender.com` 網址，打開就能玩，朋友用同一個網址就會碰面。
  4. 之後推送到 GitHub 不會自動更新，要在 Render 按 Manual Deploy > Deploy latest commit。

  免費方案的限制：15 分鐘沒人玩會睡著，下一個人打開要等約一分鐘；重新啟動後排行和雲端進度會消失；每月流量有上限。付費方案加上硬碟就會保留。
  現在 GitHub Pages 的網頁已經接到 <https://taichung-night-drive.onrender.com/>（寫在 `dist/index.html` 的 `night-server`），伺服器只負責連線，省流量。換伺服器時改那一行，並把新伺服器的 `ALLOW_ORIGIN` 填成 Pages 網址。
- **其他支援 Docker 的主機**（Fly.io、Railway、NAS，多半要信用卡）：用附的 `Dockerfile`。把 `/data` 接到會保留的硬碟。
- **自己的主機**：前面放 Nginx 或 Caddy 提供 HTTPS，記得轉送 WebSocket（路徑 `/live`），並設定 `TRUST_PROXY=1`。

| 設定 | 用途 | 預設 |
| --- | --- | --- |
| `PORT` | 連接埠 | 8080 |
| `DATA_DIR` | 排行與雲端進度放在哪裡 | `server/data` |
| `MAX_PLAYERS` | 同時人數上限，每 24 人一座城市 | 400 |
| `TRUST_PROXY` | 前面有 Nginx、Render 等代理時設成 `1` | 空 |
| `ALLOW_ORIGIN` | 網頁放在別的網址時，填那個網址 | 空 |

排行的分數由玩家自己的裝置回報，適合朋友之間玩，不能當成比賽證明。

## B. GitHub Pages：只有網頁，免費

1. 在 GitHub 建一個倉庫，把這份資料夾的內容全部推上 `main`。
2. 倉庫的 Settings > Pages，Source 選 GitHub Actions。
3. 幾分鐘後網址會出現在 Actions 的結果裡。之後每次推送都會自動更新。

想讓 Pages 上的網頁連到 A 的伺服器：把 `dist/index.html` 裡的 `night-server` 填成伺服器網址，伺服器的 `ALLOW_ORIGIN` 填 Pages 網址。

## C. 現有網站

把 `dist/` 的內容整個換上去。

## 更新

改過 `dist/` 之後先執行 `node scripts/build-app.mjs`。已經安裝的 App 會在背景下載新版：停在開頭畫面時直接換新，正在玩的話下次打開才換。
