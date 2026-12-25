# IRON COACH

**Offline-first strength training coach for Android and the web.** A Czech-language training app focused on progressive overload, session autoregulation, recovery signals and a repeatable training workflow.

<p align="center"><img src="icons/iron-coach-512.png" width="150" alt="IRON COACH emblem"></p>
<p align="center"><strong>Train with intent. Progress with evidence.</strong></p>
<p align="center"><a href="https://fredyjay4-lab.github.io/Silov-tren-r/">Live demo</a> · <a href="docs/USER_GUIDE.md">User guide</a> · <a href="docs/ARCHITECTURE.md">Architecture</a> · <a href="docs/QA.md">Quality assurance</a></p>

## Product overview

IRON COACH is a lightweight personal strength-training application. It helps athletes plan upper-body sessions, record working sets, understand performance trends and adjust training stress to daily readiness. The app is designed to work offline after its web assets have been installed or cached.

## Screenshots

| Training dashboard | Mobile layout |
|---|---|
| ![Dashboard desktop](docs/screenshots/dashboard-desktop.png) | ![Dashboard mobile](docs/screenshots/dashboard-mobile.png) |

## Core capabilities

- Training log for exercises, working sets, load, repetitions, RIR and completed-set history.
- Conservative load recommendations, rep-range progression and estimated 1RM trends.
- Readiness autoregulation using sleep, energy and pain signals.
- Optional 2 day shifts / 2 night shifts / 4 days off schedule.
- Upper A/B programming and an editable exercise library.
- Supersets, drop sets, warm-up sets and an exercise-aware rest timer.
- Local-first storage with JSON export/import for manual backups.
- Installable web app with versioned offline shell caching.

> IRON COACH is a training log and decision-support tool, not a medical device or a substitute for clinical assessment. Pain and injury symptoms should be handled conservatively.

## Technology

- Vanilla JavaScript, HTML and CSS
- Deterministic offline coaching engine (`coach-engine.js`)
- Capacitor 7 Android wrapper
- Service Worker and Web App Manifest
- Node.js test runner and jsdom UI smoke tests

## Run locally

Requirements: Node.js 22+; JDK 21 and Android SDK for Android builds.

```bash
npm install
npm test
npm run build:web
python3 -m http.server 8766
```

Open `http://127.0.0.1:8766/`.

## Build Android APK

```bash
npm run android:debug
```

The debug APK is written to `dist/IRON-COACH-V51-debug.apk`. It is intended for development and direct testing, not Play Store distribution. A production release requires a separately managed signing key and release build configuration.

## Data and privacy

- Training state is stored in browser/WebView local storage.
- The core coaching engine does not require a cloud AI service or account.
- Export a JSON backup before reinstalling, clearing app storage or making major upgrades.
- A normal in-place Android update is designed to preserve app data; uninstalling the app or clearing storage can delete local records.
- Exercise demonstration links may open external YouTube pages, which are governed by their own privacy policies.

## Project structure

```text
.
├── index.html              # Main UI, navigation and workout flow
├── coach-engine.js         # Training and autoregulation engine
├── exercise-media.js       # Exercise guidance and media references
├── brand/                  # Editable vector brand artwork
├── icons/                  # PWA icons
├── android/                # Capacitor Android project
├── scripts/                # Build and screenshot helpers
├── tests/                  # Engine and UI smoke tests
├── docs/                   # User, architecture and QA documentation
└── COACH_ENGINE.md         # Engine design notes and development history
```

## Quality checks

```bash
npm test
node --check coach-engine.js
node --check exercise-media.js
git diff --check
```

See [QA documentation](docs/QA.md) for verified checks and their scope.

## Current release

**V51 — Brand & presentation refresh.** Introduces the IRON COACH emblem across the app and launcher assets, refreshes project documentation and screenshots, and advances Android version metadata. The V50 training engine and safety-oriented autoregulation remain the functional baseline.

## Roadmap

- Validate the new APK on a physical Android device.
- Continue improving performance analytics and export/restore reliability.
- Prepare a signed production release only after device-level QA.

## License

No open-source license has been assigned yet. All rights remain with the project author unless a license is added explicitly.
