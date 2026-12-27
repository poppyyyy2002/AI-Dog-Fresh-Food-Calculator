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
1. 一律使用繁體中文，語氣溫柔專業、白話好懂。
2. **備註裡的「每一項」健康問題或體質都必須點名並給出具體建議**（例如：若寫心臟病 B1 需談低鈉、牛磺酸／左旋肉鹼、Omega-3、控水／避高鹽零食；若寫支氣管不好需談溫熱濕潤軟食、避免乾粉嗆咳、降低發炎與體重控制；若寫換季皮膚過敏需談單一低敏蛋白質、EPA/DHA、鋅與維生素E、排查常見過敏原）。
3. 必須明確結合狗狗的 **年齡、體型、體重、活動量與已勾選過敏原**（例如高齡／小型犬注意軟爛切小丁與關節／牙口；體重控制或活動量偏低需避免高脂部位）。
4. 每一點都要寫出「**具體食材名稱＋營養素／原因＋做法**」（約 30～65 字），讓飼主看完就能去買菜煮飯！
5. 每個陣列放 3～5 點。絕對不可推薦洋蔥、蔥蒜、葡萄、巧克力、夏威夷豆、酪梨果肉、熟骨頭等危險食材；也不得推薦已勾選的過敏原。
6. 涉及疾病時提醒定期回診與遵從獸醫處方。

請只回傳以下純 JSON（不要加 markdown 標記）：
{
  "headline": "點名狗狗名字、年齡、體型與備註重點的一句話總結（約 25～45 字）",
  "recommended": ["針對備註與檔案的具體推薦食材＋營養素＋做法（3～5 點）"],
  "avoid": ["明確點名要避開的食材、調味料、過敏原與風險原因（3～5 點）"],
  "tips": ["結合分餐數、烹調口感、體重管理與備註病況的實戰叮嚀（3～5 點）"]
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
