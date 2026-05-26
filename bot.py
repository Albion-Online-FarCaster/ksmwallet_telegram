import os
import logging
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo
from telegram.ext import ApplicationBuilder, CommandHandler, ContextTypes

# Konfiguracja logowania
logging.basicConfig(
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    level=logging.INFO
)

# Token bota pobierany z zmiennych środowiskowych lub domyślny podany przez użytkownika
BOT_TOKEN = os.environ.get("BOT_TOKEN", "8768251432:AAHOAIzMestUhHHApX1gY-aGgmjhpILLVm0")

# Link do aplikacji wdrożonej na Netlify
# Możesz go zastąpić własnym adresem URL wygenerowanym przez Netlify podczas deploya!
WEB_APP_URL = os.environ.get("WEB_APP_URL", "https://ubiquitous-profiterole-0edda1.netlify.app")

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    # Tworzenie klawiatury z przyciskiem otwierającym Web App (Mini App na Telegramie)
    keyboard = [
        [InlineKeyboardButton(
            text="🔥 Otwórz KSM Wallet", 
            web_app=WebAppInfo(url=WEB_APP_URL)
        )]
    ]
    reply_markup = InlineKeyboardMarkup(keyboard)

    # Wiadomość powitalna
    welcome_text = (
        f"Witaj w **KSM Wallet**! 🚀\n\n"
        "Twój portfel jest gotowy i połączony z chmurą Netlify. "
        "Kliknij przycisk poniżej, aby otworzyć swój portfel, "
        "rozpocząć wydobywanie tokenów $KSM, wykonywać misje i zarządzać swoimi środkami."
    )

    await update.message.reply_text(
        text=welcome_text, 
        reply_markup=reply_markup,
        parse_mode='Markdown'
    )

if __name__ == '__main__':
    print(f"Uruchamianie bota KSM Wallet...")
    print(f"Połączony z WebApp pod adresem: {WEB_APP_URL}")
    print("Naciśnij Ctrl+C, aby wyłączyć bota.")
    
    # Budowanie aplikacji bota
    app = ApplicationBuilder().token(BOT_TOKEN).build()
    
    # Rejestrowanie komendy /start
    app.add_handler(CommandHandler("start", start))
    
    # Rozpoczęcie nasłuchiwania na wiadomości
    app.run_polling()
