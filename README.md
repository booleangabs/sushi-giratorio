# Sushi Giratório (TypeScript + Vite + Capacitor)

Source in `src/`: `game.ts` (rules + rendering, typed), `assets.ts` (pixel-art imports), `main.ts` (bootstrap + native setup), `style.css`.

## Run in the browser
    npm install
    npm run dev        # open the printed URL (use phone browser on same Wi-Fi too)

## Build the Android APK
Needs Node 24+ (Capacitor CLI requirement) and Android Studio (it bundles the JDK/SDK).

    npm install
    npx cap add android          # once: generates the android/ project
    npm run icons                # once: launcher icons from assets/icon-only.png
    npm run android              # builds web, syncs, opens Android Studio

In Android Studio: **Build > Build APK(s)** (debug, sideload) or **Build > Generate Signed Bundle / APK** (release / Play Store).
To run on the Moto Edge 60 Fusion directly: enable Developer options + USB debugging, plug it in, press Run.

Change `appId` in `capacitor.config.ts` (default `com.sushigiratorio.app`) before publishing.
Orientation is locked to portrait and the status bar hidden at runtime via Capacitor plugins.

Art: MetroCity characters and Sushi Pixel Art Pack (check each pack's licence before releasing commercially).
