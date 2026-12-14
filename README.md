# 🍣 Sushi Giratório

A casual sushi restaurant arcade game built with **TypeScript**, **Vite**, and **Capacitor**, designed primarily for Android devices.

Manage a rotating sushi plate, serve customers before they lose patience, keep the restaurant running, and progress through increasingly challenging levels.

This is a personal, non-commercial project developed for learning, experimentation, and entertainment.

## 🎮 Gameplay

Customers arrive with sushi orders and wait for their requested dishes.

Your job is to:

- **Serve customers:** Tap the conveyor belts to send sushi onto the rotating plate.
- **Time your deliveries:** Sushi is automatically delivered when it reaches the position closest to the customer who ordered it.
- **Manage the plate:** The plate has limited capacity, so avoid filling it with unwanted dishes.
- **Keep customers happy:** Serve orders quickly to maintain the restaurant's mood.
- **Progress through levels:** New sushi varieties, increasingly demanding orders, and shorter customer patience make the game progressively harder.

### Game mechanics

| Mechanic | Description |
|---|---|
| Conveyor belts | Six belts continuously supply sushi. |
| Rotating plate | Holds up to ten sushi dishes and automatically delivers matching orders. |
| Customers | Up to four customers can order simultaneously. |
| Levels | Progressively introduce new sushi varieties and challenges. |
| Frenzy | Temporary ×3 score multiplier, faster plate rotation, and simplified orders. |
| Zen rounds | Periodic bonus rounds with no customer patience pressure and ×2 score. |
| Special customers | VIP, impatient, and picky customers have different scoring and patience characteristics. |
| Golden sushi | Rare dishes worth triple points and additional coins. |
| Rainbow sushi | Rare special dishes that can satisfy multiple outstanding orders. |
| Power-ups | Freeze customer patience, clean the plate, or replace a conveyor belt. |

### Progression

The game features persistent progression elements, including:

- High scores and personal records.
- Coins earned through gameplay.
- Unlockable upgrades and customization.
- Power-up inventory.
- Achievements and performance statistics.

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
├── assets/               # Game artwork and other assets
├── src/
│   ├── assets.ts         # Game asset definitions
│   ├── game.ts           # Core gameplay and rendering
│   ├── main.ts           # Application entry point
│   ├── lobby.ts          # Lobby and game result screens
│   ├── save.ts           # Progression and save system
│   └── style.css         # Interface styling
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

## 🎨 Third-party assets and credits

This project incorporates artwork created by independent artists:

### MetroCity – Free Top Down Character Pack
- Creator: JIK-A-4
- Source: MetroCity Free Top Down Character Pack (itch.io)
- License: CC0 1.0 Universal
- Attribution: Not required; credit is provided as a courtesy.

### FREE Sushi Pixel Art Pack 16x16
- Creator: stcrbcn
- Source: Sushi Pack (itch.io)
- License: Creative Commons Attribution 4.0 International (CC BY 4.0)
- Attribution: Required under the original license.

The sushi artwork is used under CC BY 4.0. Any modifications to these assets should be identified when redistributed.

All artwork remains subject to its respective license. These licenses apply to the original assets, not automatically to the game's source code.

Special thanks to both creators for making their artwork available to the community.

## 📜 License and usage

**This project is intended exclusively for personal, educational, and non-commercial use.**

There is currently no intention to commercialize, monetize, sell, or distribute this game as a commercial product.

You are welcome to explore the implementation, learn from the source code, and experiment with the project for personal or educational purposes.

Please note:

- This project is not intended for commercial exploitation.
- Third-party artwork, assets, and dependencies are not owned by this project and remain subject to their original licenses.
- Non-commercial use of this project does not grant additional rights to third-party resources.
- Any redistribution or modification should preserve applicable third-party attribution and licensing requirements.

**No commercial license or permission is granted by this README.**

---

Made with 🍣 and TypeScript.
