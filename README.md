# Kopi Kaki ☕

**A voice-first helper that turns a long afternoon scroll into a reason to go out.**

Kopi Kaki helps seniors in Singapore find something nice to do nearby, like a cooking class, a sing-along or a morning walk. They can speak or type in **English, 中文, Bahasa Melayu or தமிழ்**. It learns what they enjoy, checks the live weather, and ranks real upcoming sessions by interest, distance and timing. If they want, it helps them message family on WhatsApp, Telegram, SMS, email or any other app. The message is a conversation starter, never a screen-time report.

## Try it

- **On the web:** open the GitHub Pages link, or open `index.html` in Chrome or Edge.
- **Quick demo:** on the first screen, tap **"Just try it with a sample profile"**, or go to `…/index.html#/demo`.
- **On a phone:** open the link in Chrome, then use *Install app* (Android) or *Share → Add to Home Screen* (iPhone). After the first visit it also works offline.

Voice input needs Chrome or Edge. Spoken replies use the voices installed on the device.

## What it does

| Feature | How it works |
|---|---|
| 🎤 Talk in 4 languages | Web Speech API for voice in and out. Replies come back in the language you used, even if it differs from the app's setting. |
| 🧠 Understands requests | Built-in assistant (no internet needed) reads time ("this afternoon", 明天早上, *hujung minggu*, நாளை), topic, "indoors", "free", "near", "easy on the knees", "want to meet people". |
| ✨ Optional Claude AI | Add an Anthropic API key in **Settings** to have Claude (`claude-opus-5-5`, structured JSON output) handle open-ended chat, pick sessions, and rewrite family messages. If the AI is unavailable, the built-in assistant takes over automatically. |
| 🌦️ Live weather | NEA 2-hour forecast from data.gov.sg. When rain is likely, it suggests indoor places. |
| 📍 Distance & travel time | Uses your GPS or chosen neighbourhood. Shows walking or bus/MRT estimates and opens Google Maps transit directions. |
| 🗓️ Plans | Save a session, add it to Google Calendar or your phone calendar (.ics with a 1-hour alarm), and turn on a reminder notification. |
| 👨‍👩‍👧 Family | Add family members with their own language. Messages are drafted in *their* language and sent through WhatsApp (straight to their number), Telegram, SMS, email, the phone's share sheet, or copied. Sharing is off until the senior turns it on. |
| 💡 Learns gently | Picking, attending and rating sessions adjusts interest weights. Pasting video titles suggests interests. Only interest tags are stored. |
| ♿ Senior-friendly | Large text with 3 size settings, tap targets of 48px or more, high contrast, light and dark themes, reduced motion, read-aloud on every reply. |
| 📱 Installable PWA | Manifest, service worker and offline app shell. |

## Project layout

```
index.html            app shell
css/app.css           design system (light + dark)
js/i18n.js            all interface text in EN / 中文 / BM / தமிழ்
js/data.js            interests (multilingual keywords), neighbourhoods, activities
js/engine.js          language understanding, time windows, ranking, reply + family-message templates
js/services.js        storage, maps/calendar/share links, weather, location, speech, reminders, Claude
js/app.js             screens and interactions
sw.js, manifest.webmanifest, assets/   PWA
tests/engine.html     open in a browser to run the engine checks in all 4 languages
```

There is no build step and no server, so the folder deploys to GitHub Pages as-is.

## Deploy (GitHub Pages)

1. Go to Settings → Pages.
2. Choose "Deploy from a branch", branch `main`, folder `/ (root)`.
3. The site appears at `https://aceeisu.github.io/Kopi-Kaki/`.

## Honest status

| Part | Status |
|---|---|
| Voice, weather, maps, calendar, sharing, reminders, install | **Real and working** |
| Built-in assistant (4 languages) | **Real**, rule-based, runs on the device |
| Claude AI mode | **Real** when you add your own API key (the key is stored only on that device) |
| Venues | Real public places in Singapore with real coordinates |
| Session times | **Sample schedules.** There is no public activity feed yet, and the app says so on every list. Next step: import onePA / library programme listings. |
| Reminders | Fire while the app is open. The calendar entry carries its own alarm for when it's closed. |

## Design rules

- Never shows or sends screen-time figures to family.
- Never pretends to be a friend or a human.
- Family messages need the senior's consent, which they can switch off at any time.
- Stores interest tags, not watch history. Everything lives on the device and can be downloaded or deleted from Settings.

## Team

Jerlyn, Alexandra, Sher Yun. Team name: idk.
