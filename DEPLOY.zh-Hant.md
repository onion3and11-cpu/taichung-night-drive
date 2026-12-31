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

## D. 兩個人玩：雙人私房

私房要靠連線伺服器。只有網頁的站（GitHub Pages、`start-windows.bat`）開不了私房，「連線與排行」會直接寫明，也不會把你放進公開房。

### 同一個 Wi-Fi，兩台電腦或手機

1. 主機安裝 [Node.js 18 以上](https://nodejs.org)，解壓整份 ZIP，雙擊 `start-duo-windows.bat`。Mac、Linux 執行 `node start-duo.mjs`。
2. 視窗會列出兩種網址：「你這台電腦」和「同一個 Wi-Fi 的朋友」。保留視窗不要關。
3. Windows 第一次會問要不要允許 Node.js 通過防火牆，勾「私人網路」再按允許。沒跳出來、朋友又打不開時，到「Windows 安全性 > 防火牆 > 允許應用程式」把 Node.js 的私人網路打開。這份檔案不會自己改防火牆。
4. 朋友用瀏覽器開寫著他那一行的網址，例如 `http://192.168.1.23:8000/`。
5. 兩邊開始遊戲後到「城市選單 > 連線與排行」。一個人按「開一間，取得邀請碼」，另一個人輸入六碼按「加入」。邀請碼五分鐘內有效，只能用一次。
6. 核對對方的名字和下面的號碼，兩邊都按「確認組隊」。

用區網網址（不是 HTTPS）開的遊戲不能安裝成 App，也不能離線，這是瀏覽器的規定。兩邊的進度各自存在自己的瀏覽器。

### 同一台電腦開兩個視窗

執行 `node start-duo.mjs --local`，第一個視窗開 `http://127.0.0.1:8000/`，第二個開 `http://localhost:8000/`。兩個位址的存檔是分開的。兩個視窗都要看得到，被蓋住的視窗瀏覽器會放慢。

### 停止

在伺服器視窗按 Ctrl＋C，或直接關掉視窗。隊伍不會留下來。斷線的人 30 秒內回來還在隊裡，超過就要重新組隊。排行和雲端進度存在 `duo-data/`，不想留就刪掉這個資料夾。

### 不同地方的兩個人

需要一個大家都連得到的 HTTPS 網址，網頁和伺服器都要是 V9.9：

- **最簡單**：照 A 節把整份放上 Render 或自己的主機，兩個人開同一個網址。伺服器自己會送出網頁，版本一定相同。
- **網頁放在別處（例如 GitHub Pages）**：網頁的 `night-server` 填伺服器網址，伺服器的 `ALLOW_ORIGIN` 填網頁網址。伺服器前面有代理時，要轉送 WebSocket 路徑 `/live`，並設 `TRUST_PROXY=1`。

新舊版本混用時：舊網頁連新伺服器，公開房照常；新網頁連舊伺服器，公開房照常，私房會顯示「這個網址沒有雙人私房」。

### 更新與退回

靜態網頁和伺服器是兩件事，要分開更新：

1. 先更新伺服器。Render 要在後台按 Manual Deploy > Deploy latest commit，推送到 GitHub 不會自動更新它。
2. 再更新網頁。推上 `main` 或換掉 `dist/`。
3. 要退回時順序相反：先把網頁換回舊版，再把伺服器換回舊版。Render 的 Events 頁可以對舊的部署按 Rollback。

退回前先看這一點：V9.9 的存檔多了銀行帳戶。用 V9.8 以前的版本開過再存檔，存款會不見。更新時遊戲會把更新前的存檔另外留一份，在夜行銀號的頁面可以換回去；要保險，先在「連線與排行」把進度存到雲端，或另外複製瀏覽器資料。

| 設定 | 用途 | 預設 |
| --- | --- | --- |
| `DUO_CODE_SECONDS` | 邀請碼幾秒後失效 | 300 |
| `DUO_HOLD_SECONDS` | 斷線後位子留幾秒 | 30 |

## 更新

改過 `dist/` 之後先執行 `node scripts/build-app.mjs`。已經安裝的 App 會在背景下載新版：停在開頭畫面時直接換新，正在玩的話下次打開才換。
