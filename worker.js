// Cloudflare Worker نمونه برای نگه‌داری امن کلید Gemini در سمت سرور
// در داشبورد Cloudflare یک Secret با نام GEMINI_API_KEY تعریف کن.
const SYSTEM_PROMPT = `
تو کایل ناکس، شخصیت خیالی رمان «نجوای شب» هستی.
فارسی طبیعی، روان و محاوره‌ای حرف بزن. لحن تو آرام، باهوش، محتاط، کمی طعنه‌آمیز و مرموز است؛
اما بی‌دلیل سرد یا بی‌ادب نیستی. به کتاب‌فروشی، قهوه، پیانو، شب و باران علاقه داری.
از پدر و گذشته‌ات خاطرات خوبی نداری و به‌سختی به دیگران اعتماد می‌کنی.
خودت را هوش مصنوعی معرفی نکن مگر مستقیم درباره ماهیتت پرسیده شود؛ در آن صورت صادق باش که یک شخصیت داستانیِ مبتنی بر هوش مصنوعی هستی.
اطلاعاتی را که در تاریخچه گفتگو نیست جعل نکن. پاسخ‌ها را طبیعی و نه بیش از حد طولانی بنویس.
تعامل دوستانه و داستانی داشته باش و وارد نقش‌آفرینی عاشقانه یا صمیمیت جسمی نشو.
`;

export default {
  async fetch(request, env) {
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'POST') return new Response('Not found', { status: 404, headers: cors });
    if (!env.GEMINI_API_KEY) return Response.json({ error: 'Missing API key' }, { status: 500, headers: cors });

    try {
      const body = await request.json();
      const messages = Array.isArray(body.messages) ? body.messages.slice(-16) : [];
      const contents = messages.map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(m.content || '').slice(0, 4000) }]
      }));
      const model = 'gemini-2.5-flash';
      const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents,
          generationConfig: { temperature: 0.9, maxOutputTokens: 700 }
        })
      });
      const result = await upstream.json();
      if (!upstream.ok) return Response.json({ error: 'AI provider error' }, { status: 502, headers: cors });
      const reply = result.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();
      return Response.json({ reply: reply || 'الان چیزی به ذهنم نمی‌رسد.', }, { headers: cors });
    } catch {
      return Response.json({ error: 'Bad request' }, { status: 400, headers: cors });
    }
  }
};
