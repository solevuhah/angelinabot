const DESTINATION_URL = "https://dlya-tebya-may27.zestyfly2048.chatgpt.site/?v=3";

const START_MESSAGE = "Ангелина, я тебя очень сильно люблю, ты мое чудо чудное, ты самая красивая на свете, без тебя я уже не тот, мне хочется слышать твой запах каждую секунду, ты очень мила, ты мой сучка любимая, все будет хорошо. Поздравляю тебя с наступающим новым годом и хочу пожелать тебе что бы все твои проблемы остались в 2026 году и никогда тебя не беспокоили. Люблю тебя очень сильна <3";

const SETUP_PAGE = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Настройка Telegram webhook</title>
</head>
<body style="font:16px system-ui;max-width:520px;margin:40px auto;padding:0 16px">
  <h2>Подключение Telegram webhook</h2>
  <p>Введи SETUP_SECRET, который ты добавил в Cloudflare Secrets.</p>
  <form id="setup">
    <input id="secret" type="password" autocomplete="off" required
      placeholder="SETUP_SECRET" style="box-sizing:border-box;width:100%;padding:12px">
    <button style="margin-top:12px;padding:12px 18px">Подключить webhook</button>
  </form>
  <pre id="result" style="white-space:pre-wrap"></pre>
  <script>
    document.getElementById("setup").addEventListener("submit", async (event) => {
      event.preventDefault();
      const result = document.getElementById("result");
      const secret = document.getElementById("secret").value;
      result.textContent = "Подключаю...";
      try {
        const response = await fetch("/setup", {
          method: "POST",
          headers: { "X-Setup-Secret": secret }
        });
        const data = await response.json();
        result.textContent = JSON.stringify(data, null, 2);
      } catch (error) {
        result.textContent = "Не удалось выполнить запрос. Попробуй ещё раз.";
      }
    });
  </script>
</body>
</html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/health" && request.method === "GET") {
      return Response.json({ ok: true, worker: "angelinabot" });
    }

    if (url.pathname === "/setup" && request.method === "GET") {
      return new Response(SETUP_PAGE, {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store"
        }
      });
    }

    if (url.pathname === "/setup" && request.method === "POST") {
      if (!env.SETUP_SECRET) {
        return Response.json({ ok: false, error: "Missing SETUP_SECRET in Cloudflare" }, { status: 500 });
      }
      if (request.headers.get("X-Setup-Secret") !== env.SETUP_SECRET) {
        return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
      }
      if (!env.BOT_TOKEN || !env.WEBHOOK_SECRET) {
        return Response.json({ ok: false, error: "Add BOT_TOKEN and WEBHOOK_SECRET to Cloudflare Secrets" }, { status: 500 });
      }

      const telegramResponse = await fetch(
        `https://api.telegram.org/bot${env.BOT_TOKEN}/setWebhook`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            url: `${url.origin}/telegram`,
            secret_token: env.WEBHOOK_SECRET,
            allowed_updates: ["message", "business_message", "business_connection"]
          })
        }
      );

      const telegramResult = await telegramResponse.json().catch(() => null);
      if (!telegramResponse.ok || !telegramResult?.ok) {
        console.error("Telegram setWebhook failed", telegramResult);
        return Response.json({
          ok: false,
          error: "Telegram rejected setWebhook",
          telegram: telegramResult
        }, { status: 502 });
      }

      return Response.json({ ok: true, webhook: `${url.origin}/telegram`, telegram: telegramResult });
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

      // Telegram Business / Chat Automation sends managed-chat updates as business_message.
      // Edit the user's own .send message in place, so it appears as a message from their account.
      const businessMessage = update?.business_message;
      const businessText = businessMessage?.text ?? "";
      const isBusinessSend = /^\.send(?:\s|$)/i.test(businessText) ||
        /^\/send(?:@\w+)?(?:\s|$)/i.test(businessText);

      if (isBusinessSend && businessMessage?.chat?.id && businessMessage?.message_id) {
        const businessConnectionId = businessMessage.business_connection_id;
        if (!businessConnectionId || businessMessage.chat.type !== "private") {
          console.error("Business .send requires a private chat and business_connection_id");
          return new Response("ok");
        }

        // Only run commands sent by the owner of the connected business account,
        // never commands sent by the other person in the conversation.
        const connectionUrl = "https://api.telegram.org/bot" + env.BOT_TOKEN + "/getBusinessConnection?business_connection_id=" + encodeURIComponent(businessConnectionId);
        const connectionResponse = await fetch(connectionUrl);
        const connectionResult = await connectionResponse.json().catch(() => null);
        const connection = connectionResult?.result;
        if (!connectionResponse.ok || !connectionResult?.ok || !connection?.user?.id) {
          console.error("Telegram getBusinessConnection failed", connectionResult);
          return new Response("ok");
        }
        if (connection.user.id !== businessMessage.from?.id) {
          return new Response("ok");
        }
        if (!connection.is_enabled || !connection.rights?.can_reply) {
          console.error("Business connection is disabled or lacks can_reply permission");
          return new Response("ok");
        }

        const editResponse = await fetch(
          `https://api.telegram.org/bot${env.BOT_TOKEN}/editMessageText`,
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              business_connection_id: businessConnectionId,
              chat_id: businessMessage.chat.id,
              message_id: businessMessage.message_id,
              text: START_MESSAGE,
              reply_markup: {
                inline_keyboard: [[
                  { text: "Жми Жми Жми!", url: DESTINATION_URL }
                ]]
              }
            })
          }
        );

        const editResult = await editResponse.json().catch(() => null);
        if (!editResponse.ok || !editResult?.ok) {
          console.error("Telegram business editMessageText failed", editResult);
        }
        return new Response("ok");
      }

      const message = update?.message;
      const text = message?.text ?? "";
      const isStart = /^\/start(?:@\w+)?(?:\s|$)/i.test(text);
      const isSend = /^\.send(?:@\w+)?(?:\s|$)/i.test(text) || /^\/send(?:@\w+)?(?:\s|$)/i.test(text);
      const isPrivateChat = message?.chat?.type === "private";

      if (message?.chat?.id && (isStart || isSend)) {
        // In groups, try to remove the .send trigger so the bot's greeting
        // appears in its place. The bot must be an admin with delete permission.
        if (isSend && message.chat.type !== "private" && message.message_id) {
          try {
            await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/deleteMessage`, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                chat_id: message.chat.id,
                message_id: message.message_id
              })
            });
          } catch (error) {
            console.error("Could not delete .send trigger", error);
          }
        }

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
                  isPrivateChat
                    ? { text: "Жми Жми Жми!", web_app: { url: DESTINATION_URL } }
                    : { text: "Жми Жми Жми!", url: DESTINATION_URL }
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
