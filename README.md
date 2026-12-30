# angelinabot 🌹

Telegram bot + Cloudflare Worker + romantic particle rose Web App.

## What it does
- User sends `/start` to the bot in a private chat.
- The bot replies with **«Для тебя ❤️»** and an **«Открыть 🌹»** Web App button.
- The button opens the rose animation hosted by the same Cloudflare Worker.

## Deploy to Cloudflare

Requirements: Node.js and a Cloudflare account.

```bash
npm install
npx wrangler login
npm run deploy
```

After deploying, copy the Worker URL, for example:
`https://angelinabot.<your-subdomain>.workers.dev`

## Configure Telegram

1. Create a bot with [@BotFather](https://t.me/BotFather) using `/newbot`.
2. In Cloudflare, open **Workers & Pages → angelinabot → Settings → Variables and Secrets**.
3. Add these secrets:
   - `BOT_TOKEN`: token from BotFather.
   - `WEBHOOK_SECRET`: a random string of 32+ characters (letters and digits).
4. Set the Telegram webhook. Replace placeholders and open this URL in a browser:

```text
https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=https://angelinabot.<your-subdomain>.workers.dev/telegram&secret_token=<WEBHOOK_SECRET>
```

5. Open your bot in Telegram and send `/start`.

## Notes
- Telegram Web App buttons are supported in a private chat with the bot.
- The Worker serves the static page and receives Telegram updates at `/telegram`.
- Never commit bot tokens or webhook secrets to GitHub.
- This is the first visual implementation; the rose particle silhouette and timing can be tuned further against the reference video.
