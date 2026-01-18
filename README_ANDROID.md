# Bodestat - Android Build Guide

Quick reference for building the Android app locally.

## Prerequisites

- **Node.js** 18+ ([nodejs.org](https://nodejs.org))
- **Git** ([git-scm.com](https://git-scm.com))
- **Android Studio** Ladybug (2024.2.1) or newer
- **JDK 17** (bundled with Android Studio or install separately)

## Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
cd YOUR_REPO

# 2. Install dependencies
npm install

# 3. Build the web app
npm run build

# 4. Add Android platform (generates android/ folder)
npx cap add android

# 5. Sync web assets to Android
npx cap sync android

# 6. Open in Android Studio
npx cap open android
```

## NPM Scripts Available

| Script | Description |
|--------|-------------|
| `npm run build` | Build web app to `dist/` |
| `npm run cap:add:android` | Add Android platform |
| `npm run cap:sync` | Sync web assets to native |
| `npm run cap:copy` | Copy web assets only |
| `npm run cap:open:android` | Open Android Studio |
| `npm run android:prepare` | Build + copy + sync (all-in-one) |

## After Adding Android Platform

1. **Add required permissions** from `docs/android/ANDROID_PERMISSIONS.md`
2. **Sync Gradle** in Android Studio (File → Sync Project with Gradle Files)
3. **Run on device/emulator** (green play button)

## Building APK

### Debug APK
```bash
cd android
./gradlew assembleDebug
```
APK location: `android/app/build/outputs/apk/debug/app-debug.apk`

### Release APK
```bash
cd android
./gradlew assembleRelease
```
APK location: `android/app/build/outputs/apk/release/app-release-unsigned.apk`

## Troubleshooting

### "ENOENT: package.json not found"
You downloaded ZIP instead of cloning. Use `git clone` instead.

### Gradle sync fails
1. File → Invalidate Caches and Restart
2. Delete `android/.gradle` and `android/app/build` folders
3. Sync again

### JDK version mismatch
Ensure Android Studio uses JDK 17:
- File → Settings → Build → Gradle → Gradle JDK → Select "17"

## Project Versions

- Gradle Wrapper: 8.7
- Android Gradle Plugin: 8.5.2
- Kotlin: 1.9.24
- compileSdk/targetSdk: 34
- minSdk: 23

## Notes

- The `android/` folder is gitignored - generate it locally
- For production, remove the `server.url` from `capacitor.config.ts`
- See `ANDROID_SETUP.md` for detailed setup instructions
