# Tamil Chat Translator (English ↔ Tamil / Tanglish)

A Chrome Manifest V3 extension that lets you **hover or select** English messages on WhatsApp Web, Facebook, or any website to see **Tamil & Tanglish** meanings in a floating popup, plus a **Tanglish / Tamil → English Reply Helper**.

## Features
- **Select to Translate**: Highlight any English text on any webpage to see its Tamil meaning + Tanglish reading.
- **Hover to Translate**: Toggle Hover Mode ON in the popup to translate messages just by hovering your mouse over them (~420ms delay).
- **Right-Click Context Menu**: Select text → Right-click → *Translate to Tamil / Tanglish*.
- **Shadow DOM Isolation**: Floating popup styles stay clean and isolated on WhatsApp Web, Facebook, and other sites.
- **Tanglish / Tamil → English Reply Helper**: Type in Tanglish (e.g. `naan office la irukken, apparam call panren`) or Tamil script inside the extension popup to preview Tamil and get a clean English reply with 1-click Copy.

## How to Install in Chrome (Free)
1. Open `chrome://extensions/` in Google Chrome.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select this `Tamil-Chat-Translator` folder.
4. Pin the extension icon to your toolbar for quick access to Hover/Select toggles and the Reply Helper.
5. Press `Alt + T` (or click `✏️ Type` inside the popup) to type Tanglish or English directly with live auto-suggestions.

## Mobile PWA (GitHub Pages)
The `docs/` folder contains a standalone installable Mobile PWA (`index.html`, `app.js`, `manifest.json`, `sw.js`, `icon.png`) with:
- **Tanglish → English** & **English → Tamil** live typing + auto-suggestions
- **1-tap Paste** & **1-tap Copy Result**
- **Android Web Share Target** (Share text from WhatsApp/Facebook directly to the app)

### Deploy on GitHub Pages (Free)
1. Push this repository to GitHub.
2. Open **Settings → Pages → Build and deployment → Deploy from a branch**.
3. Select branch `main` and folder **`/docs`**, then click **Save**.
4. Open the published GitHub Pages URL on your phone's Chrome and tap **+ Install App** (or **Add to Home screen**).
