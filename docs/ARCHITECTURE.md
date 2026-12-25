# Architecture

## Runtime model

IRON COACH is a single-page web application hosted in a Capacitor Android WebView or a modern browser. Its core training calculations are implemented in a deterministic JavaScript module so the app does not depend on a remote AI endpoint.

## Main modules

| Module | Responsibility |
|---|---|
| `index.html` | UI, navigation, local application state, workout flow and rendering |
| `coach-engine.js` | Readiness scoring, progression, training plans, volume and strength trend analysis |
| `exercise-media.js` | Exercise instructions and external demonstration references |
| `sw.js` | Versioned app-shell cache, offline fallback and update activation |
| `manifest.webmanifest` | Installable web-app metadata and icon definitions |
| `android/` | Capacitor 7 Android wrapper and native resources |

## State and persistence

The application stores its state in browser/WebView local storage. The exported JSON backup is the portable recovery mechanism. The app includes automatic local backup behavior, but device storage is not a substitute for an independently stored export.

## Coaching flow

1. The user records readiness inputs.
2. The engine evaluates readiness and relevant pain flags.
3. The shift planner determines the current training/recovery context when enabled.
4. The workout generator selects the configured training split and scales working-set volume.
5. Completed sets are persisted and used by progression and performance analytics.

## Safety boundaries

- The engine is deterministic; it is not a generative AI model.
- Pain signals are used to hold progression, reduce volume or block a session according to configured thresholds.
- The engine cannot diagnose an injury or determine whether a movement is medically safe.
- Exercise media may be hosted by third parties.

## Build pipeline

`npm run android:debug` runs the web staging build, syncs Capacitor assets and assembles a debug APK through Gradle. The build script expects JDK 21 and an Android SDK installation. Build output is placed in `dist/` and should not be committed as source unless a release artifact is intentionally published.
