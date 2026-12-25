#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if [[ -z "${JAVA_HOME:-}" ]]; then
  for candidate in "$HOME/.local/jdk21/usr/lib/jvm/java-21-openjdk-amd64" "/usr/lib/jvm/java-21-openjdk-amd64"; do
    if [[ -x "$candidate/bin/java" ]]; then JAVA_HOME="$candidate"; break; fi
  done
fi
if [[ -z "${JAVA_HOME:-}" || ! -x "$JAVA_HOME/bin/java" ]]; then
  echo "JDK 21 is required. Set JAVA_HOME to a JDK 21 installation." >&2
  exit 2
fi
export JAVA_HOME
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-$ANDROID_HOME}"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"
cd "$ROOT"
npm run android:sync
cd android
./gradlew assembleDebug

APK_SOURCE="$ROOT/android/app/build/outputs/apk/debug/app-debug.apk"
mkdir -p "$ROOT/dist"
cp "$APK_SOURCE" "$ROOT/dist/IRON-COACH-V51-debug.apk"
cd "$ROOT/dist"
sha256sum IRON-COACH-V51-debug.apk > IRON-COACH-V51-debug.apk.sha256
echo "APK: $ROOT/dist/IRON-COACH-V51-debug.apk"
echo "SHA256: $(cut -d' ' -f1 IRON-COACH-V51-debug.apk.sha256)"
