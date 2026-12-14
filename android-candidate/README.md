# Glasslight R4 Optical Celebrations V2 – Android candidate

Separate native Android WebView test wrapper for the exact snapshot on the parent branch. The Gradle build reconstructs and verifies the HTML against the existing manifest; no changes to puzzle code or art.

Build with JDK 17, Gradle 8.9, Python 3 and Android SDK 35:
```sh
gradle -p android-candidate :app:assembleDebug
```
APK: android-candidate/app/build/outputs/apk/debug/app-debug.apk. Debug signing is for sideload testing only. Candidate package ID com.glasslight.candidate is provisional and separate from production. Existing browser saves are not automatically migrated. Local HTML is served over WebViewAssetLoader HTTPS; no internet permission. File picker is bridged, but blob-download/export, vibration, graphics, audio, save migration and physical device behavior require verification. No production signing or Play Store release is implied.

CI uploads an APK and SHA256 after build and verifies embedded HTML bytes. No merge to main.
