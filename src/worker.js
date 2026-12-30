export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/telegram" && request.method === "POST") {
      if (env.WEBHOOK_SECRET) {
        const supplied = request.headers.get("X-Telegram-Bot-Api-Secret-Token");
        if (supplied !== env.WEBHOOK_SECRET) return new Response("Unauthorized", { status: 401 });
      }

      const update = await request.json();
      const message = update.message;

      if (message?.text?.startsWith("/start")) {
        const pageUrl = new URL("/", request.url).toString();
        await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            chat_id: message.chat.id,
            text: "Для тебя ❤️",
            reply_markup: {
              inline_keyboard: [[{
                text: "Открыть 🌹",
                web_app: { url: pageUrl }
              }]]
            }
          })
        });
      }
      return new Response("ok");
    }

    return env.ASSETS.fetch(request);
  }
};
