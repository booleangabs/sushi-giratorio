# 🍣 Sushi Giratório

A casual sushi restaurant arcade game built with **TypeScript**, **Vite**, and **Capacitor**, designed primarily for Android devices.

Manage a rotating sushi plate, serve customers before they lose patience, keep your little chef's restaurant running, and climb through increasingly challenging levels. Between runs, spend your coins in the store, claim achievements, and watch your career rating grow.

This is a personal, non-commercial project developed for learning, experimentation, and entertainment.

## 🎮 Gameplay

Customers arrive with sushi orders and wait for their requested dishes.

Your job is to:

- **Serve customers:** Tap the conveyor belts to send the sushi at the front onto the rotating plate.
- **Time your deliveries:** Sushi is delivered automatically when it reaches the plate position closest to the customer who ordered it.
- **Manage the plate:** The plate holds ten dishes and fills like a queue: the first dish lands at the southmost spot, and each new one lands right behind the previous one, against the direction of the spin.
- **Keep customers happy:** Quick service raises the restaurant's mood; slow service, wasted dishes, and lost customers lower it.
- **Survive:** A run ends when you run out of lives, the mood reaches zero, or the plate jams.

### How a run ends

| Condition | Rule |
|---|---|
| Lives | You start with 3 lives (4 with the *Vida extra* upgrade). Every **two** customers who leave cost one life. |
| Mood | A meter from 0 to 100. It rises when you serve quickly and falls when customers leave, wait too long, or you send dishes nobody ordered. Zero ends the run. |
| Full plate | If the plate is full and no customer wants any of its dishes, the run ends, unless you can still afford *Limpar* (you get a short grace period to use it). |

A **game over screen** summarizes each run: score, level, time, coins gained or spent, and the change in your career stars.

### Game mechanics

| Mechanic | Description |
|---|---|
| Conveyor belts | Six belts supply sushi. Early on, ordered dishes are kept near the front; at higher levels they sit deeper, so you must plan ahead. |
| Rotating plate | Holds up to ten dishes, delivers matching orders, and spins slightly faster at higher levels. |
| Customers | Up to four at once. Orders grow bigger and mixed (several sushi kinds) as levels rise. |
| Restarts | A new run starts at half of the last run's final level (minimum 1), with extra patience that fades over its first 3 levels. |
| Levels | The level appears as a banner when it changes; the top bar shows the running time. New sushi arrives every 3 levels (10 kinds in total). Patience tightens gradually, and a lost life returns every 10 levels. |
| Frenzy | Temporary ×3 score multiplier, faster plate rotation, and simplified orders. |
| Zen rounds | A relaxed bonus round every 5 levels with no patience pressure and ×2 score. |
| Special customers | **VIP** (×3 points, bonus coins), **Rushed** (short patience, ×2 points), **Picky** (orders two or more kinds, ×2.5 points). |
| Golden sushi | Rare dishes worth triple points and bonus coins. |
| Rainbow sushi | Very rare. Tapping one instantly satisfies up to four outstanding pieces across customers, without using a plate spot. |
| Power-ups | **Congelar** pauses customer patience, **Trocar** replaces a conveyor belt, **Limpar** removes a random half of the dishes on the plate. |

### Career rating and customers

Your career rating (1 to 5 stars) is updated after every run based on how far you got and how happy the restaurant was. It shapes who walks in: higher ratings bring more VIP and picky customers, lower ratings bring more rushed ones.

## 🏠 Lobby, store, and progression

All progress is saved locally on the device.

- **Coins:** Every 25 points earned equals one coin. Spending coins never reduces your score.
- **Store:**
  - *Chefs:* Hana, Kenji, Yumi, Taro, and the premium Lara (15,000 coins: ×3 golden sushi, ×3 rainbow sushi, +30% coins), each with a perk.
  - *Hats and outfits:* cosmetic items with perks. The three outfits increase the chance of rainbow sushi by ×2, ×3, and ×4.
  - *Upgrades:* extra life, longer freeze, and a longer grace period when the plate jams.
  - *Power-up stock:* bought in advance at a lower price. During a run, stock is used first; without stock, power-ups can be bought on the spot at a higher price.
- **Achievements:** 60+ goals covering orders, levels, survival time, special sushi, power-up habits, the store, a few cheeky roasts (overusing power-ups, spending more than you earn, losing in under 30 seconds), and restart challenges. Rewards are claimed manually, and each goal shows a description and progress bar.
- **Records and statistics:** best score, longest run, highest level, orders served, coins earned, a graph of your star rating over recent runs, and your last runs.
- **Settings:** set your name (stored only on the device), toggle sound effects, music, vibration, and reduced animations, and fully reset your progress. Your name and settings are kept on reset.

## 🎭 Events, customers, and companions

New mechanics unlock gradually by level, and each one is introduced by a one-time chef speech bubble.

- **Customers:** influencers (viral mood swings), kids, grandmas (big orders, big tips), tourists (change their order once), ninjas (hidden order until patience runs low), health inspectors (hate a nearly full plate), and food critics every 10 levels (a 3-dish order with a big reward and a big penalty). Some customers arrive as pairs who share a table and give a bonus when both are served.
- **Hazards and events:** lucky cat (coins ×2), soy sauce spills on a belt, a thief cat that steals a dish unless tapped, blackouts, and a plate that reverses direction at high levels. Wasabi trap sushi costs mood when nobody ordered it.
- **Tips jar:** fast service drops tip coins you can tap to collect.
- **Companions:** four Maneki-neko pets with different perks and four assistants with different jobs, all bought in the store.
- **Sushidex:** a collection page with served counts, star milestones, and trivia for each sushi.
- **Run modifier:** an optional no-power-ups mode that pays +40% coins.
- **Easter eggs:** tap your chef ten times in a run, play with a name the chef recognizes, and look for the hidden achievements.

## 🎨 Visuals

The game's artwork is original pixel art drawn in code, with no image files to manage.

- Sprites are 32×32 with shaded fills and colored outlines, generated at startup by `src/pixel.ts` and cached.
- That covers all ten sushi plus rainbow, every chef, hat, outfit, and customer look, the UI icons, the table, plate, and belt textures, and the logo.
- Chefs and customers have a two-frame idle animation plus happy and angry expressions. Dishes plop onto the plate and fly toward the customer when eaten, and buttons have pressed and latched states.
- The interface font is *M PLUS Rounded 1c*, loaded from Google Fonts with system fallbacks when offline.

## 🔊 Audio

All sound is synthesized in the browser with the Web Audio API, so there are no audio files. `src/audio.ts` provides:

- **Music:** an 8-bit chiptune scheduled on a single timeline (square lead, triangle bass and arpeggio, synthesized drums) in a Japanese pentatonic scale. There are separate themes for the lobby, a run, and zen rounds, and the run's tempo rises with the level and during frenzy.
- **Sound effects:** taps, plating, serving, completed orders, lost customers, rainbow and golden sushi, power-ups, level-ups, purchases, and game over.
- **Settings:** sound effects and music can be switched off independently. Audio starts after the first tap, as browsers and Android WebView require, and pauses when the app goes to the background.

## 🛠️ Technology

- **TypeScript** — Game logic and application code.
- **Vite** — Development server and web build tooling.
- **Capacitor** — Native Android integration.
- **HTML / CSS** — Interface and animations.
- **Android Studio** — Android development and APK generation.

The game is designed to run in a browser as well as inside a native Android application.

## 📁 Project structure

```text
.
├── android/              # Native Android project
├── assets/               # Launcher icon source
├── src/
│   ├── assets.ts         # Sushi definitions (names, colors, sprites)
│   ├── pixel.ts          # Pixel art engine and all authored artwork
│   ├── audio.ts          # Synthesized chiptune music and sound effects
│   ├── game.ts           # Core gameplay, difficulty, and rendering
│   ├── lobby.ts          # Lobby, store, achievements, records, settings, game over
│   ├── save.ts           # Save data, store catalog, achievements, settings
│   ├── main.ts           # Application entry point
│   └── style.css         # Interface styling and animations
├── index.html
├── capacitor.config.ts
├── package.json
├── package-lock.json
├── tsconfig.json
└── vite.config.ts
```

## 🚀 Development

### Requirements

- Node.js 24 or newer.
- npm.
- A modern web browser.

### Install dependencies

```bash
npm install
```

### Start the development server

```bash
npm run dev
```

Vite will print the local development URL.

You can also access the development server from a mobile browser using the same local network.

### Build for production (web)

```bash
npm run build
```

The resulting web build is generated in `dist/`.

### Tuning the game

Difficulty and economy values are constants at the top of `src/game.ts` (patience, orders per level, lives, coin rate, rainbow and golden odds). Store prices and perks live in `src/save.ts`.

## 📱 Android

The Android application is built using Capacitor.

### Requirements

- Node.js 24 or newer.
- Android Studio.
- Android SDK.
- A configured Android development environment.

### Initial Android setup

If the Android platform has not yet been added:

```bash
npx cap add android
```

Generate launcher icons (initial setup):

```bash
npm run icons
```

### Build and synchronize

```bash
npm run android
```

This project command builds the web application, synchronizes the generated files with the Android project, and opens Android Studio.

### Generate an APK

In Android Studio:

1. Open the Android project.
2. Select **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
3. Wait for the build to finish.
4. Locate the generated APK using the notification provided by Android Studio.

For direct installation on a connected device, enable Developer Options and USB debugging, connect the device, and use Android Studio's Run action.

### Native configuration

The application currently:

- Locks screen orientation to portrait.
- Hides the Android status bar.
- Uses Capacitor plugins for native functionality.
- Requests a screen wake lock during gameplay when supported.

The application ID is configured in `capacitor.config.ts`:

```typescript
appId: 'com.sushigiratorio.app'
```

Change it if you intend to maintain a separate application identity or build variant.

## 🎨 Credits

All in-game sprites are original pixel art authored for this project.

The first versions of the game used two third-party packs. They are no longer used by the game. If you keep their image files anywhere in the repository, keep the credits below as well:

- **MetroCity – Free Top Down Character Pack** by JIK-A-4 (itch.io), licensed CC0 1.0 Universal. Attribution is not required and is given as a courtesy.
- **FREE Sushi Pixel Art Pack 16x16** by stcrbcn (itch.io), licensed CC BY 4.0. Attribution is required if the assets are redistributed, and any modifications must be identified.

The interface font, *M PLUS Rounded 1c*, is distributed through Google Fonts under the SIL Open Font License.

## 📜 License and usage

**This project is intended exclusively for personal, educational, and non-commercial use.**

There is currently no intention to commercialize, monetize, sell, or distribute this game as a commercial product.

You are welcome to explore the implementation, learn from the source code, and experiment with the project for personal or educational purposes.

Please note:

- This project is not intended for commercial exploitation.
- Third-party resources and dependencies are not owned by this project and remain subject to their original licenses.
- Non-commercial use of this project does not grant additional rights to third-party resources.
- Any redistribution or modification should preserve applicable third-party attribution and licensing requirements.

**No commercial license or permission is granted by this README.**

---

Made with 🍣, Claude and TypeScript.