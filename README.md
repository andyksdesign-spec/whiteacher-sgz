# 小白老師（@WHITEACHER）× 三國志・戰棋版攻略網

台服 S1（含《FINAL FANTASY TACTICS》聯動）專屬靜態攻略站，零建置依賴（HTML5 + 模組化 ES6 JavaScript + CSS + JSON），可本機即時預覽並直接免費部署至 Cloudflare Pages、Vercel 或 GitHub Pages。

## 本機預覽

在 `WEBSITE/` 目錄下執行內建 Python 伺服器：

```bash
cd /Users/yeungkinsing/Desktop/Whiteacher_sgz/WEBSITE
python3 -m http.server 8080
```

打開瀏覽器前往 `http://localhost:8080`。

## 日後如何更新資料與補圖

1. **新增武將／戰法立繪**：
   - 將圖片直接放入 `assets/generals/武將名.png`（例如 `陸遜.png`、`諸葛亮.png`）或 `assets/skills/戰法名.png`
   - 執行同步腳本自動寫入對應 JSON：
     ```bash
     python3 scripts/sync_portraits.py
     ```
2. **新增武將／戰法／陣容／YouTube 影片**：
   - 直接編輯 `data/generals.json`、`data/skills.json`、`data/teams.json`、`data/videos.json` 即可。

## 免費靜態部署

整個 `WEBSITE/` 資料夾即為完整成品（無需 `npm run build`）：
- **Cloudflare Pages**：直接上傳 `WEBSITE/` 資料夾或綁定 Git 倉庫（Build output directory 設為 `/` 或 `WEBSITE`）。
- **Vercel / GitHub Pages**：將此目錄設為靜態根目錄即可發布。
