import type { Config, Context } from "@netlify/functions";

export default async (req: Request, context: Context) => {
  // Only accept POST from Telegram
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  try {
    const update = await req.json();
    const message = update.message;

    if (message && message.text) {
      const chatId = message.chat.id;
      const text = message.text;

      if (text.startsWith("/start")) {
        // Get Bot Token from environment variable or use the default user token
        const botToken = Netlify.env.get("BOT_TOKEN") || "8768251432:AAHOAIzMestUhHHApX1gY-aGgmjhpILLVm0";
        
        // Get WebApp URL from environment or use site.url, otherwise fallback to site's default deploy slug
        const webAppUrl = Netlify.env.get("WEB_APP_URL") || context.site.url || "https://ubiquitous-profiterole-0edda1.netlify.app";

        // Reply welcome message with inline button opening WebApp
        const responseText = "Witaj w **KSM Wallet**! 🚀\n\nKliknij przycisk poniżej, aby otworzyć swój portfel, rozpocząć wydobywanie tokenów $KSM i wykonywać misje.";
        
        const payload = {
          chat_id: chatId,
          text: responseText,
          parse_mode: "Markdown",
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: "🔥 Otwórz KSM Wallet",
                  web_app: {
                    url: webAppUrl
                  }
                }
              ]
            ]
          }
        };

        // Send request to Telegram Bot API
        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        });
      }
    }

    return new Response("OK", { status: 200 });
  } catch (error) {
    console.error("Bot webhook error:", error);
    return new Response("OK", { status: 200 }); // Always respond with 200 to Telegram
  }
};

export const config: Config = {
  path: "/api/bot",
};
