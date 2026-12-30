![AI Dog Fresh Food Calculator Cover](./cover.png)

# AI Dog Fresh Food Calculator

結合 **RER / DER 科學熱量計算、322 種食材資料庫、191 筆飼料指南、每日健康日記** 與 **Google Gemini AI（含 Google 聯網查證與視覺辨識）** 的全端寵物營養 Web App。

🔗 https://poppyyyy2002.github.io/AI-Dog-Fresh-Food-Calculator/

## 系統架構圖

```mermaid
flowchart LR
    User["飼主（瀏覽器 / 手機）"] --> Pages["GitHub Pages<br/>index.html + meal-data.js + food-advice.js + i18n-en.js"]
    Pages --> LS["localStorage<br/>多狗檔案 / 體重 / 健康日記 / 食譜"]
    Pages -->|"POST JSON（含 CORS 白名單驗證）"| Worker["Cloudflare Worker<br/>worker.js（Serverless Proxy）"]
    Worker -->|"從 Secret 讀取 GEMINI_API_KEY"| Gemini["Google Gemini API<br/>gemini-3.5-flash-lite"]
    Gemini -->|"check_food 模式"| Search["Google Search Grounding<br/>即時聯網查證"]
```

## 資安與隱私
- `GEMINI_API_KEY` 加密存放在 Cloudflare Worker Secret 環境變數中，前端原始碼完全不含任何金鑰。
- CORS 網域白名單，Worker 僅接受授權來源網域的請求，防止 API 額度遭到濫用。
- Prompt Injection / 輸出控管，強制 AI 回傳純 JSON 結構化資料與繁體中文精簡內容，並於前端進行 HTML Escape 防止 XSS。
- 所有資料皆儲存於瀏覽器 `localStorage`，不收集個人資料到後端資料庫。

## 專案結構

| 檔案／資料夾 | 說明 |
| :--- | :--- |
| `index.html` | 主應用程式（5 大分頁 Wellny Pastel Bento UI + 深淺色模式） |
| `meal-data.js` | 劇毒／避開清單、模糊搜尋引導與類別預設資料 |
| `food-advice.js` | 322 種單一食材獨立資料庫（熱量／烹調／優缺點） |
| `i18n-en.js` | 繁中 ↔ English 雙語翻譯模組 |
| `worker.js` | Cloudflare Worker 代理後端（3 種 AI action） |
| `dog-mascot-head.png` | 封面去背互動狗狗插畫 |
| `cover.png` | README 專屬封面圖 |
| `archive/` | 早期開發版本封存 |
| `README.md` | 專案說明文件 |

### `worker.js` 支援的 3 種 AI Action
| Action | 功能 | 備註 |
| :--- | :--- | :--- |
| `check_food` | 查詢未收錄食材安全性 | 啟用 Google Search Grounding |
| `diet_advice` | AI 專屬獸醫師（依檔案／過敏原／健康日記／疾病） | 含 DCM 提醒、粗體重點與模型備援 |
| `analyze_image` | 拍照辨識飼料成分表／桌上食材 | Gemini Multimodal 視覺辨識 |

## 技術
- **Frontend**：HTML5、Tailwind CSS（CDN）、Vanilla JavaScript（零建置架構）、HTML5 Canvas（圖片壓縮 & 分享圖產生）、SVG（折線圖 & 簡約插畫）
- **Backend / Proxy**：Cloudflare Workers（Serverless Edge Function）
- **AI**：Google Gemini API（`gemini-3.5-flash-lite`、Structured JSON Output、Google Search Grounding、Multimodal Vision）
- **Hosting**：GitHub Pages
