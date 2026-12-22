# Android build

OmniFreq can be packaged as an Android application independently of Vercel. GitHub Actions runs the application checks first, then generates a Capacitor Android project and builds a debug APK.

## Automated build

Push changes to `work/independent-build-2026-12-22`, or manually start **OmniFreq independent checks and Android build** from the repository's GitHub Actions tab.

When both jobs pass, download the `omnifreq-android-debug` artifact from that workflow run. GitHub retains the artifact for 14 days.

## What the APK contains

The build copies the existing `index.html` and `src/` application into Capacitor's generated `www/` directory. It does not modify the existing web app structure.

This first APK is an Android WebView wrapper for the current interface and browser-based network receiver features. It is not yet a native USB SDR receiver. The existing SoapySDR companion service is Windows-only and is not included in the Android package. Native USB receiver support, background audio lifecycle handling and release signing remain separate milestones.

## Local preparation

The same web asset preparation can be run with Node.js 22:

```sh
npm install --no-audit --no-fund
npm run build:web
npx cap add android
npx cap sync android
```

Build the debug APK from the generated Android project with `./gradlew assembleDebug` on macOS/Linux or `gradlew.bat assembleDebug` on Windows.
