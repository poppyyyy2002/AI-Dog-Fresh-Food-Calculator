/**
 * Cloudflare Worker：狗狗鮮食 AI 警衛程式（v2 雙模式版）
 * ---------------------------------------------------------
 * 這個檔案要「貼到 Cloudflare Worker 雲端」執行，不要放在 GitHub Pages 前端！
 * 它幫你做 3 件事：
 *   1. 把 GEMINI_API_KEY 鎖在雲端保險箱，外人看不到
 *   2. 只接受你指定的網站（CORS 白名單）傳來的問題
 *   3. 規定 AI 只能用「繁體中文＋固定 JSON 格式」安全回答
 *
 * 支援兩種 action：
 *   - action: "check_food"  → 查資料庫未收錄食材的安全性（開啟 Google 聯網查證！）
 *   - action: "diet_advice" → 依狗狗檔案＋備註疾病給出專屬飲食建議（推薦／避開／小叮嚀）
 */

const ALLOWED_ORIGINS = [
  "https://poppyyyy2002.github.io",
  "http://localhost:8080",
  "http://127.0.0.1:8080",
];

function getCorsHeaders(origin) {
  const allowOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json; charset=utf-8",
  };
}

function extractJson(rawText) {
  const cleaned = String(rawText || "")
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  return JSON.parse(match ? match[0] : cleaned);
}

async function callGemini(env, prompt, { useSearch = false, temperature = 0.25 } = {}) {
  const apiKey = String(env.GEMINI_API_KEY || "").trim();
  const url =
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" +
    encodeURIComponent(apiKey);

  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { temperature },
  };

  if (useSearch) {
    // 啟用 Google 搜尋聯網查證（Gemini 原生 Google Search Grounding）
    payload.tools = [{ google_search: {} }];
  } else {
    payload.generationConfig.responseMimeType = "application/json";
  }

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API ${res.status}: ${errText.slice(0, 180)}`);
  }

  const data = await res.json();
  const candidate = data?.candidates?.[0] || {};
  const text = candidate?.content?.parts?.map((p) => p.text || "").join("") || "{}";
  const sources = (candidate?.groundingMetadata?.groundingChunks || [])
    .map((c) => ({ title: c?.web?.title || "", uri: c?.web?.uri || "" }))
    .filter((s) => s.uri)
    .slice(0, 3);

  return { parsed: extractJson(text), sources };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = getCorsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "僅支援 POST 請求" }), {
        status: 405,
        headers: cors,
      });
    }
    if (!env.GEMINI_API_KEY) {
      return new Response(JSON.stringify({ error: "尚未在 Cloudflare 設定 GEMINI_API_KEY" }), {
        status: 500,
        headers: cors,
      });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return new Response(JSON.stringify({ error: "請求格式錯誤" }), {
        status: 400,
        headers: cors,
      });
    }

    const action = body.action || "check_food";

    try {
      // ===== 模式 1：查詢未收錄食材安全性（搭配 Google 聯網查證） =====
      if (action === "check_food") {
        const food = String(body.food || "").trim().slice(0, 30);
        if (!food) {
          return new Response(JSON.stringify({ error: "請提供食材名稱" }), {
            status: 400,
            headers: cors,
          });
        }

        const prompt = `你是一位謹慎的犬隻鮮食營養助手，請判斷狗狗是否可以吃「${food}」。
請務必遵守：
- 一律使用繁體中文，內容簡短好讀（每欄 25 字內）。
- 若有毒性或明確危險，status 設為 "toxic"。
- 若高脂、高鹽、加工品、帶骨或不建議，status 設為 "avoid"。
- 若只能少量或需特殊處理（如去籽、必煮熟），status 設為 "caution"。
- 若健康成犬可安心適量食用，status 設為 "safe"。
- role 請從 "protein" | "organ" | "veg" | "carb" | "oil" | "treat" | "supp" 挑一個最適合的。
- 若不確定安全性，請保守設為 "caution"。

請只回傳以下純 JSON（不要加 markdown 標記或額外說明）：
{
  "status": "safe | caution | avoid | toxic",
  "role": "veg",
  "reason": "一句話結論",
  "cook": "建議烹調方式",
  "pros": "優點",
  "cons": "缺點或風險",
  "kcalPer100g": 45
}`;

        const { parsed, sources } = await callGemini(env, prompt, { useSearch: true, temperature: 0.2 });
        return new Response(JSON.stringify({ action, food, ...parsed, sources }), {
          status: 200,
          headers: cors,
        });
      }

      // ===== 模式 2：依狗狗檔案＋備註疾病給出專屬飲食建議 =====
      if (action === "diet_advice") {
        const p = body.profile || {};
        const name = String(p.name || "狗狗").slice(0, 16);
        const weight = String(p.weight || "未填").slice(0, 10);
        const age = String(p.age || "未填").slice(0, 10);
        const activity = String(p.activity || "一般").slice(0, 20);
        const size = String(p.size || "未填").slice(0, 20);
        const notes = String(p.notes || "無特殊疾病備註").slice(0, 120);
        const freshRatio = Number(p.freshRatio ?? 100);

        const prompt = `你是一位謹慎、友善的犬隻營養衛教助手。請根據這隻狗狗的資料給出精簡、實用的日常飲食建議：
- 名字：${name}
- 體重：${weight} kg
- 年紀：${age} 歲
- 體型：${size}
- 活動量：${activity}
- 鮮食比例：鮮食 ${freshRatio}% / 飼料 ${100 - freshRatio}%
- 備註／健康狀況：${notes}

請務必遵守：
- 一律使用繁體中文，語氣溫和白話，讓一般飼主一看就懂。
- 若有疾病（如胰臟炎、腎臟病、糖尿病、結石、心臟病、腸胃炎、肝臟疾病），務必針對該疾病調整建議並提醒遵從獸醫醫囑。
- 每個陣列放 3～4 個簡短重點（每點 18 字內）。
- 絕不可推薦洋蔥、蔥蒜、葡萄、巧克力、夏威夷豆、酪梨果肉、熟骨頭等危險食材。

請只回傳以下純 JSON（不要加 markdown 標記）：
{
  "headline": "一句話總結這隻狗狗的飲食方向",
  "recommended": ["優先推薦食材或方向 1", "重點 2", "重點 3"],
  "avoid": ["需避開食材或地雷 1", "重點 2", "重點 3"],
  "tips": ["日常餵食小叮嚀 1", "重點 2", "重點 3"]
}`;

        const { parsed } = await callGemini(env, prompt, { useSearch: false, temperature: 0.35 });
        return new Response(JSON.stringify({ action, ...parsed }), {
          status: 200,
          headers: cors,
        });
      }

      // ===== 模式 3：飼料 vs 鮮食 一鍵 PK =====
      if (action === "compare_kibble_fresh") {
        const p = body.profile || {};
        const brand = String(body.brand || "一般商業飼料").slice(0, 40);
        const items = Array.isArray(body.items) ? body.items.slice(0, 12).join("、") : "尚未選擇鮮食食材";
        const freshRatio = Number(p.freshRatio ?? 50);

        const prompt = `你是一位客觀、友善的犬隻營養助手。請比較這隻狗狗「${brand}（飼料 ${100 - freshRatio}%）」與「目前鮮食配方（${items}，鮮食 ${freshRatio}%）」的優缺點：
- 年紀：${p.age || "未填"} 歲｜體重：${p.weight || "未填"} kg｜備註：${p.notes || "無"}

請用繁體中文、每點 18 字內，只回傳以下純 JSON：
{
  "verdict": "一句話結論與建議混餵比例",
  "kibblePros": ["飼料優點 1", "優點 2"],
  "freshPros": ["鮮食優點 1", "優點 2"],
  "watchout": "搭配時最需要注意的一件事"
}`;

        const { parsed } = await callGemini(env, prompt, { useSearch: false, temperature: 0.3 });
        return new Response(JSON.stringify({ action, ...parsed }), {
          status: 200,
          headers: cors,
        });
      }

      return new Response(JSON.stringify({ error: `不支援的 action：${action}` }), {
        status: 400,
        headers: cors,
      });
    } catch (err) {
      return new Response(
        JSON.stringify({ error: "分析過程發生錯誤", detail: String(err).slice(0, 200) }),
        { status: 500, headers: cors }
      );
    }
  },
};
