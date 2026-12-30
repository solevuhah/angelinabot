const DESTINATION_URL = "https://dlya-tebya-may27.zestyfly2048.chatgpt.site/?v=3";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/telegram" && request.method === "POST") {
      if (env.WEBHOOK_SECRET) {
        const supplied = request.headers.get("X-Telegram-Bot-Api-Secret-Token");
        if (supplied !== env.WEBHOOK_SECRET) {
          return new Response("Unauthorized", { status: 401 });
        }
      }

      const update = await request.json();
      const message = update.message;

      if (message?.text?.startsWith("/start")) {
        const telegramResponse = await fetch(
          `https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`,
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              chat_id: message.chat.id,
              text: "Для тебя ❤️",
              reply_markup: {
                inline_keyboard: [[
                  {
                    text: "Открыть ❤️",
                    url: DESTINATION_URL
                  }
                ]]
              }
            })
          }
        );

        if (!telegramResponse.ok) {
          return new Response("Telegram API error", { status: 502 });
        }
      }

      return new Response("ok");
    }

    return env.ASSETS.fetch(request);
  }
};
