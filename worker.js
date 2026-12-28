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

const GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.8-flash",
];

async function callGemini(env, prompt, { useSearch = false, temperature = 0.25, imageBase64 = "", imageMime = "image/jpeg" } = {}) {
  const apiKey = String(env.GEMINI_API_KEY || "").trim();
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

  let lastErr = null;
  for (const model of GEMINI_MODELS) {
    const url =
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=` +
      encodeURIComponent(apiKey);
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const data = await res.json();
      const candidate = data?.candidates?.[0] || {};
      const text = candidate?.content?.parts?.map((p) => p.text || "").join("") || "{}";
      const sources = (candidate?.groundingMetadata?.groundingChunks || [])
        .map((c) => ({ title: c?.web?.title || "", uri: c?.web?.uri || "" }))
        .filter((s) => s.uri)
        .slice(0, 3);
      return { parsed: extractJson(text), sources, model };
    }

    const errText = await res.text();
    lastErr = new Error(`Gemini API ${res.status} (${model}): ${errText.slice(0, 180)}`);
    // 遇到 503 擁塞 / 429 限流 / 404 模型不可用，自動切換下一個備援模型
    if (![503, 429, 404].includes(res.status)) break;
  }
  throw lastErr || new Error("Gemini API 無法回應");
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
        const recentLogs = String(p.recentLogs || "無近期日記").slice(0, 200);

        const prompt = `你是一位臨床經驗豐富的犬隻營養獸醫師顧問。請**完全針對以下「這隻單一狗狗的檔案」**給出專屬建議。
嚴格禁止寫「每隻狗都適用的萬用廢話」（例如禁止把「蔥蒜洋蔥葡萄巧克力」當成唯一重點，若沒有相關風險請優先把篇幅留給這隻狗狗真正的疾病與體質！）。

【這隻狗狗的完整檔案】
- 名字：${name}
- 體重：${weight} kg｜體型：${size}｜年紀：${age} 歲
- 活動量：${activity}
- 餵食方式：鮮食 ${freshRatio}% / 飼料 ${100 - freshRatio}%，一天分 ${mealsPerDay} 餐
- 已勾選過敏原／忌口：${allergens}
- 備註（病況／體質／品種）：${notes}
- 近期健康日記症狀：${recentLogs}

【臨床營養對應規範（有寫到就一定要點名具體講！）】
- **心臟病（如 B1/B2/C）**：明確提醒**避開以豌豆／扁豆為主成分的高豆類無穀飼料（DCM 心肌病疑慮）**；控鈉禁加工肉；優先補**牛磺酸、左旋肉鹼、EPA/DHA、輔酶 Q10**；定期追蹤心超與靜止呼吸次數。
- **皮膚過敏／換季搔癢**：點名具體**單一低敏蛋白質**（如鴨肉、羊肉、鹿肉或鮭魚，且**絕對避開上面已勾選的過敏原**！）；推薦補 **Omega-3 EPA/DHA、鋅（熟牡蠣）、維生素 E**；少吃重複常見肉源／添加物零食。
- **支氣管不好／氣管塌陷／咳嗽**：建議**溫熱濕潤軟食切小丁或飼料泡軟防嗆咳**；避開乾硬粉塵零食；控制體重減少氣管壓迫。
- **胰臟炎**：嚴格低脂（白肉魚／雞胸／櫛瓜南瓜），禁肥肉與過量油。
- **腎臟病**：控磷低鈉、優質適量蛋白、高含水、避開高磷內臟。
- **糖尿病／結石／腸胃炎／肝臟疾病**：給出對應的核心飲食策略與禁忌。

【輸出格式】
- 繁體中文，**精簡好讀、像醫師小抄一樣俐落**。
- **每點控制在 22～34 字**，格式為「**重點關鍵字**：具體做法」，用 \`**重點**\` 標粗（每點 1～2 處）。
- 每個陣列放 **3～4 點**，務必把「備註每一項問題＋過敏原＋近期症狀＋年齡體型」全部顧到！
- 絕不可推薦毒性食材或該犬已勾選的過敏原；涉及疾病請帶一句遵從獸醫評估。

請只回傳純 JSON（不要加 markdown 標記）：
{
  "headline": "直接點名 ${name} 的年齡體型與核心病況結論（26 字內）",
  "recommended": ["**具體食材／營養素**：為何適合此犬＋做法"],
  "avoid": ["**具體禁忌（如無穀高豆飼料／過敏原／高鈉）**：原因"],
  "tips": ["**實戰照護**：結合分 ${mealsPerDay} 餐、口感、體重與日記症狀"]
}`;

        const { parsed } = await callGemini(env, prompt, { useSearch: false, temperature: 0.3 });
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
