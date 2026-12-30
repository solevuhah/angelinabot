# angelinabot

Telegram-бот на Cloudflare Worker.

## Что делает бот

После команды `/start` в личном чате бот отправляет заданное сообщение Ангелине и inline-кнопку **«Жми Жми Жми!»**. Кнопка открывает указанный внешний сайт через Telegram.

Адрес сайта задаётся в начале файла `src/worker.js`.

## Настройки Cloudflare

В Cloudflare Worker с именем `angelinabot` должны быть добавлены Secrets:

- `BOT_TOKEN` — токен бота от @BotFather.
- `WEBHOOK_SECRET` — секретная строка для проверки Telegram webhook.

Не добавляйте токены и секреты в GitHub.

## Webhook

Webhook должен указывать на адрес Worker с окончанием `/telegram` и использовать тот же `WEBHOOK_SECRET`, который сохранён в Cloudflare.

Пример команды (замените значения своими):

```text
https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=https://<WORKER_URL>/telegram&secret_token=<WEBHOOK_SECRET>
```

Проверка Worker:

```text
https://<WORKER_URL>/health
```

Должен вернуться JSON с `"ok": true`.

## Разработка и публикация

```bash
npm install
npm run dev
npm run deploy
```

Cloudflare Worker использует `wrangler.toml`; папка `public` подключена как статические assets.
