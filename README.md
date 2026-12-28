# 🐾 AI Dog Fresh Food Calculator｜狗狗鮮食與 AI 營養計算機

結合 **RER / DER 科學熱量計算、317 種台灣常見鮮食資料庫、191 筆飼料指南、每日健康日記** 與 **Google Gemini AI（含 Google 聯網查證與視覺辨識）** 的全端寵物營養 Web App。

> 🔗 **線上體驗**：https://poppyyyy2002.github.io/AI-Dog-Fresh-Food-Calculator/

---

## ✨ 核心功能亮點

### 1. 狗狗檔案、多狗切換與每日健康日記
- 支援最多 **6 隻狗狗**獨立管理（體重、年齡、體型、活動量、健康備註、過敏原／忌口清單、體重紀錄）。
- **互動小月曆＋體重折線圖＋每日健康日記**：記錄便便狀況、咳嗽／喘、抓癢紅腫、精神與備註，回診時直接展示給獸醫。
- **過敏原／忌口清單**：勾選後自動在「配餐」與「食材表」標示提醒，避免誤餵。
- **AI 專屬飲食建議**：串接 Gemini AI，針對健康備註（如心臟病 B1、支氣管敏感、換季過敏）、體重、年紀、分餐數與過敏原給出精簡粗體重點。

### 2. 熱量與混餵比例計算機
- 依 **RER** ($70 \times \text{體重}^{0.75}$) 與年齡／活動量係數自動計算 **DER**。
- 骨頭滑桿即時換算 **鮮食 / 飼料比例**，支援 **1 / 2 / 3 餐份量拆分**。
- 內建 **新手 7 天換食漸進計畫**，降低換食腸胃不適風險。

### 3. 手邊食材配餐 & AI 拍照辨識
- 挑選或輸入手邊食材，自動計算建議份量、烹調方式、優缺點與 **6 項營養完整度燈號**（蛋白質／鈣質／Omega-3／內臟／碘／維生素E）。
- 支援 **1 / 3 / 7 天 Meal Prep 放大**、**常用食譜收藏（最多 5 套）**、**一鍵複製 LINE 採買單** 與 **PNG 分享圖下載（純前端 Canvas 繪製）**。
- **安全防呆混合策略**：資料庫未收錄食材不亂猜份量，改呼叫 Gemini AI + **Google Search Grounding** 聯網查證。
- **AI 拍照辨識**：上傳或拍攝飼料成分表／桌上食材，前端壓縮圖片後由 Gemini 視覺模型抓出過敏原、危險成分與參考熱量（`kcal/100g` 一鍵套用）。

### 4. 狗狗鮮食食材表（317 種安全＋劇毒／避開警示）
- 涵蓋台灣常見肉類、海鮮、內臟、蔬菜、菇藻、澱粉、油脂、水果堅果與機能保健。
- 獨立 **「禁止與避開」** 黑底骷髏警示分類（洋蔥、葡萄、巧克力、釋迦、檸檬、葡萄柚等）。

### 5. Dog Kibble Guide（飼料指南・191 筆）
- 4 大分類：**依狗狗類型**（含 `皇家小型室內熟齡犬 8+`、`12+`、`超高齡犬`、`心臟／支氣管保養`、`處方系列`）、**依產地與品牌**（含台灣品牌）、**依飼料型態**、**依顆粒區分**。
- 依狗狗檔案自動高亮 **`符合狗狗`** 欄位，點擊品牌膠囊自動帶入估算熱量，並支援 **飼料 vs 鮮食 PK**。

---

## 🏗️ 系統架構圖

```mermaid
flowchart LR
    User["飼主（瀏覽器 / 手機）"] --> Pages["GitHub Pages<br/>index.html + meal-data.js + food-advice.js"]
    Pages --> LS["localStorage<br/>多狗檔案 / 體重 / 健康日記 / 食譜"]
    Pages -->|"POST JSON（含 CORS 白名單驗證）"| Worker["Cloudflare Worker<br/>worker.js（Serverless Proxy）"]
    Worker -->|"從 Secret 讀取 GEMINI_API_KEY"| Gemini["Google Gemini API<br/>gemini-3.5-flash-lite"]
    Gemini -->|"check_food 模式"| Search["Google Search Grounding<br/>即時聯網查證"]
```

### 🔒 資安與隱私設計
- **API Key 不落地前端**：`GEMINI_API_KEY` 加密存放在 Cloudflare Worker **Secret** 環境變數中，前端原始碼完全不含任何金鑰。
- **CORS 網域白名單**：Worker 僅接受授權來源網域的請求，防止 API 額度遭到濫用。
- **Prompt Injection / 輸出控管**：強制 AI 回傳純 JSON 結構化資料與繁體中文精簡內容，並於前端進行 HTML Escape 防止 XSS。
- **隱私本地儲存**：所有狗狗檔案、體重與健康日記皆儲存於瀏覽器 `localStorage`，不收集個人資料到後端資料庫。

---

## 📂 專案結構

```text
├── index.html          # 主應用程式（5 大分頁 Wellny Pastel Bento UI + 深淺色模式）
├── meal-data.js        # 劇毒／避開清單、模糊搜尋引導與類別預設資料
├── food-advice.js      # 317 種單一食材獨立資料庫（熱量／烹調／優缺點）
├── worker.js           # Cloudflare Worker 代理後端（4 種 AI action）
├── dog-mascot-head.png # 封面去背互動毛孩插畫
├── archive/            # 早期開發版本封存
└── README.md           # 專案說明文件
```

### `worker.js` 支援的 4 種 AI Action
| Action | 功能 | 備註 |
| :--- | :--- | :--- |
| `check_food` | 查詢未收錄食材安全性 | 啟用 Google Search Grounding |
| `diet_advice` | 依狗狗完整檔案與健康備註給飲食建議 | 含過敏原、分餐數與粗體重點 |
| `compare_kibble_fresh` | 飼料 vs 鮮食 PK 比較 | 客製搭配建議與注意事項 |
| `analyze_image` | 拍照辨識飼料成分表／桌上食材 | Gemini Multimodal 視覺辨識 |

---

## 🛠️ 技術棧
- **Frontend**：HTML5、Tailwind CSS（CDN）、Vanilla JavaScript（零建置架構）、HTML5 Canvas（圖片壓縮 & 分享圖產生）、SVG（折線圖 & 簡約插畫）
- **Backend / Proxy**：Cloudflare Workers（Serverless Edge Function）
- **AI**：Google Gemini API（`gemini-3.5-flash-lite`、Structured JSON Output、Google Search Grounding、Multimodal Vision）
- **Hosting**：GitHub Pages

---

> ⚠️ **免責聲明**：本工具提供的熱量、食材與 AI 飲食建議僅供日常衛教與備餐參考，不能取代獸醫師診斷與處方。若狗狗有心臟病、腎臟病、胰臟炎或其他特殊疾病，請務必遵從獸醫師指示。
