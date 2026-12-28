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

async function callGemini(env, prompt, { useSearch = false, temperature = 0.25, imageBase64 = "", imageMime = "image/jpeg" } = {}) {
  const apiKey = String(env.GEMINI_API_KEY || "").trim();
  const url =
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" +
    encodeURIComponent(apiKey);

  const parts = [{ text: prompt }];
  if (imageBase64) {
    parts.push({ inline_data: { mime_type: imageMime || "image/jpeg", data: imageBase64 } });
  }
  const payload = {
    contents: [{ parts }],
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
        const activityMap = {
          very_low: "極低（幾乎不散步／高齡臥床／減重）",
          low: "偏低（少量短暫散步）",
          normal: "一般（每日正常散步）",
          moderate_high: "偏高（活潑愛跑跳）",
          high: "極高（運動犬／大量訓練）",
        };
        const sizeMap = {
          toy: "超小型（2kg 以下）",
          mini: "迷你型（2～4kg）",
          small: "小型（4～7kg）",
          small_medium: "偏大小型（7～11kg）",
          medium: "中型（11～18kg）",
          medium_large: "偏大中型（18～25kg）",
          large: "大型（25～40kg）",
          giant: "超大型（40kg 以上）",
        };
        const activity = activityMap[p.activity] || String(p.activity || "一般").slice(0, 30);
        const size = sizeMap[p.size] || String(p.size || "未填").slice(0, 30);
        const notes = String(p.notes || "無特殊疾病備註").slice(0, 240);
        const allergens = Array.isArray(p.allergens) && p.allergens.length > 0
          ? p.allergens.slice(0, 15).join("、")
          : "未勾選特定過敏原";
        const freshRatio = Number(p.freshRatio ?? 100);
        const mealsPerDay = Number(p.mealsPerDay ?? 2);

        const prompt = `你是一位專業、細心且務實的犬隻鮮食營養衛教顧問。請針對以下「這隻狗狗的完整資料」給出**具體、可執行、真正量身打造**的飲食建議，絕對禁止給空泛萬用句（例如只寫「選擇優質瘦肉」「注意均衡」）。

【狗狗完整檔案】
- 名字：${name}
- 體重：${weight} kg
- 體型：${size}
- 年紀：${age} 歲
- 活動量：${activity}
- 餵食比例：鮮食 ${freshRatio}% / 飼料 ${100 - freshRatio}%（一天分 ${mealsPerDay} 餐）
- 已勾選過敏原／忌口：${allergens}
- 備註／病況與體質：${notes}

【撰寫要求】
1. 繁體中文，**極度精簡！像筆記重點一樣，絕對不要寫長句子**。
2. 備註裡的「每一項」健康問題都必須點名（如心臟病 B1→低鈉／Omega-3；支氣管→溫潤軟食防嗆；皮膚過敏→低敏蛋白／維E），並結合年齡、體重、活動量、餐數與過敏原。
3. **每點硬性上限 20 字（含標點）！** 只保留「**重點**：超短說明」，用 \`**重點**\` 標粗（每點 1～2 處）。
4. 每個陣列只放 3 點。絕不可推薦洋蔥、蔥蒜、葡萄、巧克力、夏威夷豆、酪梨果肉、熟骨頭或已勾選過敏原。

範例長度參考（一定要像這樣短！）：
- "**鮭魚**：**EPA/DHA** 護心抗敏，蒸熟壓碎"
- "**高鈉加工品**：加重**心臟病 B1** 負擔"
- "**分 2 餐溫軟**：切碎加溫水，防支氣管嗆咳"

請只回傳以下純 JSON（不要加 markdown 程式碼區塊標記）：
{
  "headline": "一句話總結（18 字內）",
  "recommended": ["**食材**：功效＋做法（20 字內，共 3 點）"],
  "avoid": ["**項目**：原因（20 字內，共 3 點）"],
  "tips": ["**做法**：重點提醒（20 字內，共 3 點）"]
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

      // ===== 模式 4：AI 拍照辨識（飼料成分表／桌上食材） =====
      if (action === "analyze_image") {
        const imageBase64 = String(body.imageBase64 || "").replace(/^data:[^;]+;base64,/, "").trim();
        const imageMime = String(body.imageMime || "image/jpeg").slice(0, 40);
        if (!imageBase64) {
          return new Response(JSON.stringify({ error: "請提供圖片內容" }), { status: 400, headers: cors });
        }
        const p = body.profile || {};
        const allergens = Array.isArray(p.allergens) && p.allergens.length > 0 ? p.allergens.join("、") : "無";
        const notes = String(p.notes || "無").slice(0, 120);

        const prompt = `你是犬隻營養與成分把關助手。請分析這張圖片（可能是飼料背面成分表、營養標示或桌上食材）：
- 狗狗過敏原／忌口：${allergens}
- 狗狗健康備註：${notes}

請用繁體中文、極度精簡（每點 22 字內，重點用 **粗體**），只回傳純 JSON：
{
  "kind": "label | food | other",
  "title": "辨識出的物品或飼料名稱（15 字內）",
  "status": "safe | caution | avoid | toxic",
  "kcalPer100g": null,
  "summary": "一句話重點結論（25 字內）",
  "highlights": ["重點 1（如熱量、蛋白、優點）"],
  "warnings": ["過敏原、高鈉、木糖醇、危險成分提醒（若無可放空陣列）"]
}`;
        const { parsed } = await callGemini(env, prompt, { useSearch: false, temperature: 0.2, imageBase64, imageMime });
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
