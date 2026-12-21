/**
 * Cloudflare Worker：狗狗鮮食 AI 警衛程式
 * ---------------------------------------------------------
 * 這個檔案要「貼到 Cloudflare Worker 雲端」執行，不要放在 GitHub Pages 前端！
 * 它幫你做 3 件事：
 *   1. 把 GEMINI_API_KEY 鎖在雲端保險箱，外人看不到
 *   2. 只接受你指定的網站（CORS 白名單）傳來的問題
 *   3. 規定 AI 只能用「繁體中文＋固定 JSON 格式」安全回答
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

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = getCorsHeaders(origin);

    // 瀏覽器送出正式請求前，會先問一次「可以傳嗎？」（OPTIONS 預檢）
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    // 只允許 POST（把食材名稱送進來）
    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "僅支援 POST 請求" }), {
        status: 405,
        headers: cors,
      });
    }

    // 檢查保險箱裡有沒有放 GEMINI_API_KEY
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

    // 取出食材名稱並限制長度，防止惡意亂塞一大串字消耗額度
    const food = String(body.food || "").trim().slice(0, 30);
    if (!food) {
      return new Response(JSON.stringify({ error: "請提供食材名稱" }), {
        status: 400,
        headers: cors,
      });
    }

    // 給 AI 的固定工作守則（System Prompt）
    const prompt = `你是一位謹慎的犬隻鮮食營養助手，請判斷狗狗是否可以吃「${food}」。
請務必遵守：
- 一律使用繁體中文，內容簡短好讀（每欄 25 字內）。
- 若有毒性或明確危險，status 請設為 "toxic"。
- 若高脂、高鹽、加工品、帶骨或不建議，status 請設為 "avoid"。
- 若只能少量或需特殊處理（如去籽、必煮熟），status 請設為 "caution"。
- 若健康成犬可安心適量食用，status 請設為 "safe"。
- 若不確定是否為食物或安全性不明，請保守設為 "caution" 並提醒先詢問獸醫。

請只回傳以下 JSON 格式（不要加 markdown 標記）：
{
  "status": "safe | caution | avoid | toxic",
  "reason": "一句話結論",
  "cook": "建議烹調方式",
  "pros": "優點",
  "cons": "缺點或風險",
  "kcalPer100g": 80
}`;

    const geminiUrl =
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" +
      env.GEMINI_API_KEY;

    try {
      const apiRes = await fetch(geminiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json",
          },
        }),
      });

      if (!apiRes.ok) {
        const errText = await apiRes.text();
        return new Response(
          JSON.stringify({ error: "Gemini API 回應失敗", detail: errText.slice(0, 200) }),
          { status: 502, headers: cors }
        );
      }

      const data = await apiRes.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
      const parsed = JSON.parse(rawText);

      return new Response(JSON.stringify({ food, ...parsed }), {
        status: 200,
        headers: cors,
      });
    } catch (err) {
      return new Response(
        JSON.stringify({ error: "分析過程發生錯誤", detail: String(err) }),
        { status: 500, headers: cors }
      );
    }
  },
};
