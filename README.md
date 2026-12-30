<p align="center">
  <img src="./assets/cover.png" alt="AI Dog Fresh Food Calculator Cover" width="100%" />
</p>

<h1 align="center">AI Dog Fresh Food Calculator</h1>

<p align="center">
  結合 <b>RER / DER 熱量計算</b>、<b>322 種食材庫</b>、<b>191 筆飼料指南</b>與 <b>Google Gemini AI</b> 的全端寵物營養 Web App
</p>

<p align="center">
  <a href="https://poppyyyy2002.github.io/AI-Dog-Fresh-Food-Calculator/"><b>🔗 Live Demo</b></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-HTML5%20%2F%20Tailwind%20%2F%20Vanilla%20JS-111111?style=flat-square" alt="Frontend" />
  <img src="https://img.shields.io/badge/Edge%20Proxy-Cloudflare%20Workers-F38020?style=flat-square&logo=cloudflareworkers&logoColor=white" alt="Cloudflare Workers" />
  <img src="https://img.shields.io/badge/AI-Google%20Gemini-4285F4?style=flat-square&logo=googlegemini&logoColor=white" alt="Google Gemini" />
  <img src="https://img.shields.io/badge/Hosting-GitHub%20Pages-222222?style=flat-square&logo=github&logoColor=white" alt="GitHub Pages" />
</p>

---

## 核心功能

| 模組 | 說明 |
| :--- | :--- |
| **熱量與混餵計算** | 依體重、年齡與活動量計算 RER / DER，支援 1～3 餐份量拆分與 7 天換食計畫 |
| **食材與飼料資料庫** | 內建 322 種單一食材（含熱量、烹調與優缺點）及 191 筆飼料品牌指南 |
| **過敏原與日常紀錄** | 支援多犬獨立檔案、12 類過敏原 Regex 過濾、SVG 體重折線圖與每日飲食日記 |
| **AI 輔助分析** | 聯網查證未收錄食材、個人化飲食建議，以及多模態拍照辨識成分表 |
| **雙語與介面體驗** | 繁中／English 零侵入式無損翻譯、深淺色主題切換與 Canvas 採買單分享圖匯出 |

---

## 系統架構

```mermaid
flowchart TD
    User["飼主（瀏覽器 / 手機）"] --> Pages["GitHub Pages<br/>index.html + src/*"]
    Pages <--> LS["localStorage<br/>多犬檔案・體重・日記・食譜"]
    Pages -->|"POST JSON（CORS 白名單）"| Worker["Cloudflare Worker<br/>worker/worker.js"]
    Worker -->|"Secret：GEMINI_API_KEY"| Gemini["Google Gemini API<br/>Structured JSON / Multimodal"]
    Gemini -.->|"check_food 模式"| Search["Google Search Grounding"]
```

---

## 後端 API（`worker/worker.js`）

| Action | 功能 | 關鍵機制 |
| :--- | :--- | :--- |
| `check_food` | 查詢未收錄食材安全性 | Google Search Grounding 即時查證 |
| `diet_advice` | AI 專屬獸醫師建議 | 結合檔案／過敏原／日記，含多模型備援 |
| `analyze_image` | 拍照辨識飼料成分表／食材 | Gemini Multimodal 視覺辨識 |

---

## 資安與隱私

- **金鑰隔離**：`GEMINI_API_KEY` 僅存於 Cloudflare Worker Secret，前端不含任何敏感資訊。
- **來源驗證**：設定 CORS 白名單，防止未授權網域濫用 API 額度。
- **輸出防護**：強制 AI 回傳 Structured JSON 並於前端進行 HTML Escape，防範 XSS 與 Prompt Injection。
- **本地隱私**：所有寵物資料皆儲存於瀏覽器 `localStorage`，不收集個資至後端資料庫。

---

## 專案結構

```text
AI-Dog-Fresh-Food-Calculator/
├── index.html               # 主應用程式（Wellny Pastel Bento UI + 深淺色模式）
├── src/
│   ├── meal-data.js         # 劇毒／避開清單、模糊搜尋與類別預設資料
│   ├── food-advice.js       # 322 種單一食材獨立資料庫
│   └── i18n-en.js           # 繁中 ↔ English 雙語翻譯模組
├── worker/
│   └── worker.js            # Cloudflare Worker 代理後端（3 種 AI action）
├── assets/
│   ├── cover.png            # README 專屬封面圖
│   └── dog-mascot-head.png  # 封面去背互動狗狗插畫
├── docs/
│   └── PRD.md               # 產品需求與設計文件
├── archive/                 # 早期開發版本與舊圖檔封存
└── README.md                # 專案說明文件
```

---

## 技術棧

- **Frontend**：HTML5、Tailwind CSS（CDN）、Vanilla JavaScript（零建置架構）、HTML5 Canvas、SVG
- **Backend / Proxy**：Cloudflare Workers（Serverless Edge Function）
- **AI**：Google Gemini API（`gemini-3.5-flash-lite`、Structured JSON Output、Google Search Grounding、Multimodal Vision）
- **Hosting / VCS**：GitHub Pages、Git
