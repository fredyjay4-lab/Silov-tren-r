# Quality assurance

## Automated checks

Run from the repository root:

```bash
npm test
node --check coach-engine.js
node --check exercise-media.js
node --check scripts/build-web.mjs
git diff --check
```

The test suite covers deterministic engine behavior and selected UI flows. It does not replace physical-device testing.

## V51 release verification

- [x] Engine and UI test suite passes (35/35).
- [x] Web bundle builds and contains the V51 assets.
- [x] Android debug APK assembles successfully.
- [x] APK signature verifies with `apksigner verify` (debug signing).
- [x] APK metadata reports versionCode 51 / versionName 51.0.0.
- [x] APK contains the refreshed PWA icons, Android launcher artwork and branded splash screens; removed nutrition assets are absent.
- [ ] Install/update tested on a physical Android device (pending).
- [ ] Existing workout history, profile, settings and export/import verified after update (pending).

## Known limitations

- The debug APK is not a Play Store release.
- Physical-device installation and data-retention validation must be completed separately.
- Screenshots are documentation captures of the web UI, not proof of Android-device compatibility.
