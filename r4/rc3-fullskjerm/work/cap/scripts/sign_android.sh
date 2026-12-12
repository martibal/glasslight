#!/usr/bin/env bash
# Never run with xtrace or expose signing secrets to npm/Gradle.
set +x
set -euo pipefail
umask 077
export LC_ALL=C
: "${ANDROID_KEYSTORE_BASE64:?Missing ANDROID_KEYSTORE_BASE64}"
: "${ANDROID_KEYSTORE_PASSWORD:?Missing ANDROID_KEYSTORE_PASSWORD}"
: "${ANDROID_KEY_ALIAS:?Missing ANDROID_KEY_ALIAS}"
: "${ANDROID_KEY_PASSWORD:?Missing ANDROID_KEY_PASSWORD}"
: "${ANDROID_HOME:?Missing Android SDK}"
in=${1:-unsigned}; out=${2:-release}; tools="$ANDROID_HOME/build-tools/36.0.0"
[[ -f "$in/app-unsigned.apk" && -f "$in/app-unsigned.aab" ]]
[[ -x "$tools/apksigner" && -x "$tools/zipalign" ]]
tmp=$(mktemp -d "${RUNNER_TEMP:-/tmp}/glasslight-sign.XXXXXXXX")
trap 'rm -rf -- "$tmp"' EXIT
ks="$tmp/upload.p12"
printf '%s' "$ANDROID_KEYSTORE_BASE64" | base64 --decode > "$ks"
unset ANDROID_KEYSTORE_BASE64
# The exported certificate is public; do not print the keystore or passwords.
keytool -exportcert -keystore "$ks" -storetype PKCS12 -storepass:env ANDROID_KEYSTORE_PASSWORD -alias "$ANDROID_KEY_ALIAS" > "$tmp/cert.der"
expected=$(sha256sum "$tmp/cert.der" | cut -d' ' -f1)
mkdir -p "$out"
# AAB (JAR signature) and APK (Android signature) require different tools.
jarsigner -keystore "$ks" -storetype PKCS12 -storepass:env ANDROID_KEYSTORE_PASSWORD -keypass:env ANDROID_KEY_PASSWORD -sigalg SHA256withRSA -digestalg SHA-256 -signedjar "$out/Glasslight-release.aab" "$in/app-unsigned.aab" "$ANDROID_KEY_ALIAS" > "$tmp/sign-aab.log"
jarsigner -verify "$out/Glasslight-release.aab" > "$tmp/verify-aab.log"
grep -q 'jar verified\.' "$tmp/verify-aab.log"
actual=$(keytool -printcert -jarfile "$out/Glasslight-release.aab" | awk '/SHA256:/{print $2;exit}' | tr -d ':' | tr 'A-F' 'a-f')
[[ "$actual" == "$expected" ]] || { echo 'AAB signing fingerprint mismatch' >&2; exit 1; }
"$tools/zipalign" -P 16 -f 4 "$in/app-unsigned.apk" "$tmp/aligned.apk"
"$tools/apksigner" sign --ks "$ks" --ks-type PKCS12 --ks-key-alias "$ANDROID_KEY_ALIAS" --ks-pass env:ANDROID_KEYSTORE_PASSWORD --key-pass env:ANDROID_KEY_PASSWORD --out "$out/Glasslight-release.apk" "$tmp/aligned.apk"
"$tools/apksigner" verify --verbose --print-certs "$out/Glasslight-release.apk" > "$tmp/verify-apk.log"
actual=$(awk -F': ' '/Signer #1 certificate SHA-256 digest:/{print $2;exit}' "$tmp/verify-apk.log" | tr 'A-F' 'a-f' | tr -d ':')
[[ "$actual" == "$expected" ]] || { echo 'APK signing fingerprint mismatch' >&2; exit 1; }
"$tools/zipalign" -c -P 16 4 "$out/Glasslight-release.apk"
# Verify the signed APK still has the correct offline permissions.
"$tools/aapt" dump permissions "$out/Glasslight-release.apk" > "$out/APK-permissions.txt"
if grep -q 'android.permission.INTERNET' "$out/APK-permissions.txt"; then echo 'Unexpected INTERNET permission' >&2; exit 1; fi
printf '%s\n' "$expected" > "$out/upload-certificate-sha256.txt"
cp "$tmp/verify-aab.log" "$out/AAB-signature-verification.txt"
cp "$tmp/verify-apk.log" "$out/APK-signature-verification.txt"
cp "$in/build-info.txt" "$out/build-info.txt"
cp "$in/package-lock.json" "$out/package-lock.json"
(cd "$out"; sha256sum Glasslight-release.apk Glasslight-release.aab > SHA256SUMS)
echo 'APK and AAB signature checks passed; certificate fingerprints match.'
