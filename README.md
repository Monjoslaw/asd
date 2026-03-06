# 🎵 Discord Music Bot

Discord Music Bot sa podrškom za **YouTube**, **Spotify** i **Radio streamove**. Napravljen sa Discord.js 14 i @discordjs/voice.

## ✨ Funkcije

### 🎶 Izvori muzike
- **YouTube** - Video i Playlist reprodukcija
- **Spotify** - Track, Album i Playlist (konverzija u YouTube)
- **Radio** - Stream URL-ovi i preset stanice

### 📋 Komande
| Komanda | Opis |
|---------|------|
| `/play <query>` | Reprodukuje pesmu (YouTube/Spotify/Radio URL ili pretraga) |
| `/playlist <url>` | Dodaje celu YouTube ili Spotify playlistu |
| `/skip` | Preskače trenutnu pesmu |
| `/stop` | Zaustavlja reprodukciju i čisti queue |
| `/pause` | Pauzira pesmu |
| `/resume` | Nastavlja pesmu |
| `/queue` | Prikazuje queue |
| `/nowplaying` | Info o trenutnoj pesmi sa kontrolama |
| `/volume <1-100>` | Podešava jačinu zvuka |
| `/loop <mode>` | Loop mode (none/song/queue) |
| `/shuffle` | Meša queue |
| `/clear` | Briše queue |
| `/remove <pos>` | Uklanja pesmu sa pozicije |
| `/move <from> <to>` | Premešta pesmu |
| `/radio play <station>` | Reprodukuje radio |
| `/radio list` | Lista preset stanica |
| `/radio search <query>` | Pretraga stanica |
| `/leave` | Izbacuje bota iz voice kanala |
| `/help` | Prikazuje sve komande |

---

## 🚂 Railway Deployment

### Brzi Start (preporučeno)

#### 1. Kreiraj Discord Bot
1. Idi na [Discord Developer Portal](https://discord.com/developers/applications)
2. Klikni **New Application** i daj ime
3. Idi na **Bot** → **Add Bot**
4. Kopiraj **Token** (čuvaće ti trebati)
5. Kopiraj **Application ID** (sa General Information stranice)
6. U **Bot** sekciji uključi ove Intents:
   - ✅ Presence Intent
   - ✅ Server Members Intent
   - ✅ Message Content Intent

#### 2. (Opciono) Spotify API
1. Idi na [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. Kreiraj novu aplikaciju
3. Kopiraj **Client ID** i **Client Secret**

#### 3. Deploy na Railway

**Opcija A: Deploy preko GitHub-a**
```bash
# 1. Push na GitHub
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/discord-music-bot.git
git push -u origin main

# 2. Idi na railway.app i poveži GitHub repo
```

**Opcija B: Deploy direktno**
1. Idi na [Railway.app](https://railway.app)
2. Klikni **Start a New Project**
3. Odaberi **Deploy from GitHub repo** ili **Empty project**
4. Upload-uj folder ili poveži repo

#### 4. Podesi Environment Variables
U Railway dashboard-u, idi na **Variables** tab i dodaj:

| Variable | Value | Obavezno |
|----------|-------|----------|
| `DISCORD_TOKEN` | Tvoj bot token | ✅ Da |
| `CLIENT_ID` | Application ID | ✅ Da |
| `SPOTIFY_CLIENT_ID` | Spotify Client ID | ❌ Ne |
| `SPOTIFY_CLIENT_SECRET` | Spotify Client Secret | ❌ Ne |

#### 5. Deploy!
Railway će automatski:
- Instalirati zavisnosti
- Registrovati slash komande
- Pokrenuti bota

#### 6. Pozovi bota na server
```
https://discord.com/api/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=36700160&scope=bot%20applications.commands
```

---

## 💻 Lokalni Razvoj

### 1. Instalacija
```bash
cd discord-music-bot
npm install
```

### 2. Podesi .env
```bash
cp .env.example .env
# Ispuni vrednosti u .env fajlu
```

### 3. Registruj komande
```bash
npm run deploy
```

### 4. Pokreni
```bash
npm start
# ili za development:
npm run dev
```

---

## ⚙️ Konfiguracija

### .env Fajl
```env
# Obavezno
DISCORD_TOKEN=your_bot_token
CLIENT_ID=your_client_id

# Opciono (za Spotify)
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret

# Opciono
PREFIX=!
GUILD_ID=your_test_guild_id  # Za brže deploy-ovanje komandi
```

### Potrebne Dozvole
Bot treba ove dozvole:
- Connect (Povezivanje)
- Speak (Pričanje)
- View Channel (Pregled kanala)
- Send Messages (Slanje poruka)
- Embed Links (Embed linkovi)

---

## 📁 Struktura Projekta

```
discord-music-bot/
├── commands/           # Slash komande
├── structures/         # Klase (Song, MusicQueue, MusicManager)
├── utils/              # Utility funkcije (YouTube, Spotify, Radio)
├── scripts/            # Deploy skripta
├── index.js            # Glavni fajl
├── config.js           # Konfiguracija
├── Procfile            # Railway start komanda
├── railway.toml        # Railway konfiguracija
├── package.json
└── .env.example
```

---

## 📻 Radio Stanice

Podržane su:
- Direktni stream URL-ovi (MP3, AAC, OGG)
- PLS playliste
- M3U/M3U8 playliste
- Preset stanice (koristi `/radio list`)

---

## ⚠️ Napomene

- Spotify ne dozvoljava direktan streaming, pa se pesme konvertuju u YouTube ekvivalente
- YouTube može ograničiti pristup nekim video snimcima
- Radio stream-ovi moraju biti validni audio stream-ovi
- Bot automatski napušta kanal ako ostane sam 30 sekundi

---

## 🐛 Troubleshooting

### Bot se ne povezuje na voice
- Proveri da li bot ima dozvole Connect i Speak
- Proveri da li je voice kanal pun

### Komande se ne pojavljuju
- Na Railway-u se komande registruju automatski pri deploy-u
- Za globalne komande sačekaj do 1 sat

### Spotify ne radi
- Proveri da li su SPOTIFY_CLIENT_ID i SPOTIFY_CLIENT_SECRET podešeni
- Proveri da li je Spotify app aktivan

### Railway greška "Port binding"
- Bot već ima HTTP server za health check - ne bi trebalo da se desi
- Proveri Railway logove

---

## 📜 Licenca

MIT License
