# CLF-C02 practice: mobile app

A React Native (Expo SDK 58) app for iOS and Android. It works offline, and results stay on the phone. Everything below runs on your own computer; no cloud build service is used.

| I want to | Go to |
|---|---|
| Change the code and see it live | [Dev work](#dev-work) |
| Install the app on a simulator or my own phone | [Local build](#local-build) |
| Send the app to someone | [Release build for Android](#release-build-for-android) or [for iPhone](#release-build-for-iphone) |

## What you need

- Node.js 24
- **Android:** Android Studio with an SDK, JDK 17, and `ANDROID_HOME` set (on a Mac, usually `~/Library/Android/sdk`)
- **iPhone:** a Mac with Xcode and CocoaPods
- About 15 GB of free disk space for native builds

Run all commands from the `mobile` folder unless a step says otherwise. Install the packages first:

```bash
cd mobile
npm install
```

## Dev work

```bash
npm start
```

Press `i` for the iOS simulator or `a` for the Android emulator, or scan the QR code with the Expo Go app on your phone. Changes appear when you save.

| Command | What it does |
|---|---|
| `npm start` | Starts the dev server |
| `npm run typecheck` | Checks the TypeScript types |
| `npm run questions` | Rebuilds `assets/questions.json` after you edit [the question bank](../docs/aws-clf-c02-questions-answers.md) |
| `npx expo install --check` | Checks that package versions match the Expo SDK |

Add packages with `npx expo install <package>`, not `npm install <package>`, so you get a version that works with this SDK. A wrong version can work in Expo Go and still break a native build.

## Local build

This compiles the real app and installs it, without Expo Go. The first build takes several minutes.

```bash
npx expo run:android
npx expo run:ios
```

Add `--device` to choose a connected phone. An iPhone also needs a signing team, which you set in Xcode (`xed ios`, then **Signing & Capabilities**).

These are debug builds and need the dev server running. To try the finished app, which runs on its own:

```bash
npx expo run:android --variant release
npx expo run:ios --configuration Release
```

After the first build, `npm start` is enough for code changes. Build again when you add a native package or edit `app.json`.

### About the `android` and `ios` folders

Expo generates these folders, and git ignores them. To recreate them from `app.json`:

```bash
npx expo prebuild --clean
```

- This deletes any edits you made inside them, including the signing setup below.
- Generating them also changes the `ios` and `android` scripts in `package.json` from `expo start` to `expo run`. Undo those two lines if you don't want that change.

## Before your first release

Edit `app.json`:

1. **App ID:** this is `com.prosenjit.clfc02practice`, set in `ios.bundleIdentifier` and `android.package`. Don't change it after sharing the app. Phones treat a new ID as a different app, with empty results.
2. **Version:** for each new release, raise `version`, and also `android.versionCode` and `ios.buildNumber`. Add the last two if they are missing:

```json
"version": "1.0.1",
"ios": { "buildNumber": "2" },
"android": { "versionCode": 2 }
```

Add these to the existing `ios` and `android` sections. Then run `npx expo prebuild --clean` so the native folders pick up the changes.

## Release build for Android

The result is an APK, a file you can send to anyone with an Android phone.

### 1. Create a signing key (once)

```bash
mkdir -p ~/keys
keytool -genkeypair -v -keystore ~/keys/clf-upload.keystore -alias clf -keyalg RSA -keysize 2048 -validity 10000
```

Back up this file and its password, and never commit them. Without them you can't update an app you have already shared.

### 2. Save the key details (once)

Add these lines to `~/.gradle/gradle.properties` in your home folder, not in this repo. Keep anything already in that file. Use the full path to the key, because `~` doesn't work here.

```properties
CLF_UPLOAD_STORE_FILE=/Users/yourname/keys/clf-upload.keystore
CLF_UPLOAD_KEY_ALIAS=clf
CLF_UPLOAD_STORE_PASSWORD=your-password
CLF_UPLOAD_KEY_PASSWORD=your-password
```

Both passwords are the same unless you chose a separate key password.

### 3. Turn on signing (after each `prebuild --clean`)

If there is no `android` folder yet, run `npx expo prebuild --platform android`. Then edit `android/app/build.gradle`.

Add a `release` block inside `signingConfigs`, after `debug`:

```gradle
release {
    if (project.hasProperty('CLF_UPLOAD_STORE_FILE')) {
        storeFile file(CLF_UPLOAD_STORE_FILE)
        storePassword CLF_UPLOAD_STORE_PASSWORD
        keyAlias CLF_UPLOAD_KEY_ALIAS
        keyPassword CLF_UPLOAD_KEY_PASSWORD
    }
}
```

Inside `buildTypes`, in the `release` block, change `signingConfigs.debug` to:

```gradle
signingConfig signingConfigs.release
```

If you skip this step, the APK is signed with a public debug key. It still installs, but switching to your own key later means everyone must uninstall the app first, which deletes their results.

### 4. Build

```bash
cd android
./gradlew app:assembleRelease
```

The APK is at `android/app/build/outputs/apk/release/app-release.apk`.

For a faster build and a smaller file (about 33 MB), build only for 64-bit ARM, which nearly all current Android phones use:

```bash
./gradlew app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

To check which key signed it, run this from the `android` folder. `CN=Android Debug` means step 3 was missed.

```bash
$ANDROID_HOME/build-tools/36.0.0/apksigner verify --print-certs app/build/outputs/apk/release/app-release.apk
```

### 5. Share it

Send the APK by Google Drive, email or a chat app. The other person opens it on their phone and allows installing from an unknown source.

For an update, raise the version, build with the **same key**, and send the new APK. Installing it over the old one keeps their results.

### Google Play

Google Play needs an AAB file instead, and a developer account (one-time $25):

```bash
./gradlew app:bundleRelease
```

The file is at `android/app/build/outputs/bundle/release/app-release.aab`. Upload it in Google Play Console.

## Release build for iPhone

You can't send an iPhone app as a simple file. Sharing it needs the paid Apple Developer Program ($99 a year), and TestFlight is the simplest way to do it.

1. In App Store Connect, create an app with the same ID as `ios.bundleIdentifier`.
2. Generate the project and open it in Xcode:

   ```bash
   npx expo prebuild --platform ios
   npx pod-install
   xed ios
   ```

3. Under **Signing & Capabilities**, choose your team.
4. Choose **Product > Archive**, then **Distribute App > App Store Connect**.
5. When Apple has processed the build, invite people from the TestFlight tab in App Store Connect.

To put the app on your own iPhone only, use `npx expo run:ios --configuration Release --device`.

## If something goes wrong

| Problem | Try |
|---|---|
| `Define WORKLETS_STABLE_API_TARGET` error | A package version doesn't match the SDK. Run `npx expo install react-native-worklets react-native-reanimated react-native-gesture-handler`, then `npx expo prebuild --clean` |
| `SDK location not found` | Set `ANDROID_HOME` and open a new terminal |
| "App not installed" on Android | The phone has a copy signed with another key. Uninstalling it fixes this but deletes its results |
| Edits to `app.json` have no effect | Run `npx expo prebuild --clean`, set up signing again, and rebuild |
| Changed questions don't appear | Run `npm run questions`, then rebuild or restart the app |
