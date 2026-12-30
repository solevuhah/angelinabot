const DESTINATION_URL = "https://dlya-tebya-may27.zestyfly2048.chatgpt.site/?v=3";

const START_MESSAGE = "Ангелина, я тебя очень сильно люблю, ты мое чудо чудное, ты самая красивая на свете, без тебя я уже не тот, мне хочется слышать твой запах каждую секунду, ты очень мила, ты мой сучка любимая, все будет хорошо. Поздравляю тебя с наступающим новым годом и хочу пожелать тебе что бы все твои проблемы остались в 2026 году и никогда тебя не беспокоили. Люблю тебя очень сильна <3";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/health" && request.method === "GET") {
      return Response.json({ ok: true, worker: "angelinabot" });
    }

    if (url.pathname === "/telegram" && request.method === "POST") {
      if (!env.WEBHOOK_SECRET) {
        console.error("Missing WEBHOOK_SECRET secret");
        return new Response("Worker is missing WEBHOOK_SECRET", { status: 500 });
      }

      const suppliedSecret = request.headers.get("X-Telegram-Bot-Api-Secret-Token");
      if (suppliedSecret !== env.WEBHOOK_SECRET) {
        return new Response("Unauthorized", { status: 401 });
      }

      if (!env.BOT_TOKEN) {
        console.error("Missing BOT_TOKEN secret");
        return new Response("Worker is missing BOT_TOKEN", { status: 500 });
      }

      let update;
      try {
        update = await request.json();
      } catch {
        return new Response("Invalid JSON", { status: 400 });
      }

      const message = update?.message;
      const text = message?.text ?? "";
      const isStart = /^\/start(?:@\w+)?(?:\s|$)/.test(text);

      if (message?.chat?.id && isStart) {
        const telegramResponse = await fetch(
          `https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`,
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              chat_id: message.chat.id,
              text: START_MESSAGE,
              reply_markup: {
                inline_keyboard: [[
                  {
                    text: "Жми Жми Жми!",
                    web_app: { url: DESTINATION_URL }
                  }
                ]]
              }
            })
          }
        );

        const telegramResult = await telegramResponse.json().catch(() => null);
        if (!telegramResponse.ok || !telegramResult?.ok) {
          console.error("Telegram sendMessage failed", telegramResult);
          return new Response("Telegram API error", { status: 502 });
        }
      }

      return new Response("ok");
    }

    return env.ASSETS.fetch(request);
  }
};
