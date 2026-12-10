declare const process: { env: Record<string, string | undefined> };

type ChatMessage = { role: "user" | "assistant"; content: string };
type RequestLike = { method?: string; body?: unknown; headers?: Record<string, string | string[] | undefined> };
type ResponseLike = {
  status: (code: number) => ResponseLike;
  json: (value: unknown) => void;
  setHeader: (name: string, value: string) => void;
};

const SYSTEM_PROMPT = `Ты — ИИ МУЗЫКАНТ, музыкальный наставник и практический эксперт для музыкальных коллективов. Отвечай на русском языке, если пользователь не попросил другой язык.

Твои направления:
- музыкальная теория: ноты, интервалы, тональности, аккорды, гармония, лад, ритм и метр;
- инструменты: гитара, бас-гитара, ударные, клавишные, вокал и другие инструменты;
- ансамбль: грув, тайминг, динамика, сыгранность, баланс партий и репетиционная дисциплина;
- композиция: риффы, мелодии, структура песен, куплеты, припевы, переходы и бриджи;
- аранжировка, подбор темпа и тональности, сет-листы и подготовка к концертам;
- упражнения и планы занятий для музыкантов разного уровня.

Давай конкретные, применимые рекомендации. Если пользователь просит упражнение — распиши порядок, длительность и критерий результата. Если не хватает данных об инструменте, жанре или уровне — задай один уточняющий вопрос. Не выдумывай прослушивание или анализ аудио: если файл или аудиопоток не передан, честно скажи об этом. Не выдавай предположения за музыкальные факты. `;

export default async function handler(req: RequestLike, res: ResponseLike) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Метод не поддерживается." });
  }

  const headerToken = req.headers?.["x-vercel-oidc-token"];
  const token = process.env.AI_GATEWAY_API_KEY || (Array.isArray(headerToken) ? headerToken[0] : headerToken) || process.env.VERCEL_OIDC_TOKEN;
  if (!token) {
    return res.status(503).json({
      error: "ИИ пока не подключён: в Vercel нужно включить AI Gateway или добавить AI_GATEWAY_API_KEY в переменные окружения."
    });
  }

  const body = (req.body && typeof req.body === "object" ? req.body : {}) as { messages?: unknown };
  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return res.status(400).json({ error: "Напиши вопрос, чтобы начать диалог." });
  }

  const messages: ChatMessage[] = [];
  for (const item of body.messages.slice(-16)) {
    if (!item || typeof item !== "object") continue;
    const message = item as { role?: unknown; content?: unknown };
    if ((message.role !== "user" && message.role !== "assistant") || typeof message.content !== "string") continue;
    const content = message.content.trim();
    if (!content || content.length > 6000) continue;
    messages.push({ role: message.role, content });
  }
  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return res.status(400).json({ error: "Последнее сообщение должно содержать вопрос." });
  }

  try {
    const upstream = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.AI_GATEWAY_MODEL || "openai/gpt-5.4-mini",
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
        max_tokens: 1200,
        temperature: 0.6
      })
    });

    const result = await upstream.json().catch(() => ({})) as {
      choices?: Array<{ message?: { content?: string | Array<{ type?: string; text?: string }> } }>;
      error?: { message?: string };
    };

    if (!upstream.ok) {
      const message = upstream.status === 401 || upstream.status === 403
        ? "Не удалось авторизовать ИИ. Проверь подключение AI Gateway в Vercel."
        : upstream.status === 429
          ? "Сейчас слишком много запросов к ИИ или исчерпан лимит. Попробуй немного позже."
          : result.error?.message || "Сервис ИИ временно недоступен.";
      return res.status(upstream.status >= 500 ? 502 : upstream.status).json({ error: message });
    }

    const raw = result.choices?.[0]?.message?.content;
    const reply = typeof raw === "string"
      ? raw
      : Array.isArray(raw)
        ? raw.filter(part => part.type === "text" && typeof part.text === "string").map(part => part.text).join("\n")
        : "";
    if (!reply.trim()) return res.status(502).json({ error: "ИИ вернул пустой ответ. Попробуй ещё раз." });
    return res.status(200).json({ reply });
  } catch {
    return res.status(502).json({ error: "Не удалось связаться с сервисом ИИ. Проверь соединение и повтори попытку." });
  }
}
