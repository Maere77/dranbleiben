#!/usr/bin/env bash
# Baut die signierte APK ohne Android Studio.
# Benötigt: JDK, aapt2, zipalign, apksigner, dalvik-exchange (apt: aapt zipalign apksigner dalvik-exchange)
# ANDROID_JAR zeigt auf android.jar (API 34) oder org.robolectric:android-all:14-robolectric-10818077.
# Signiert wird mit KEYSTORE (Standard: signing.jks). Das Passwort kommt aus KEYSTORE_PASSWORD oder der Datei signing.pass.
# Beide Dateien stehen in .gitignore. Fehlt der Schlüssel, wird ein neuer erzeugt.
set -euo pipefail
cd "$(dirname "$0")"
KEYSTORE="${KEYSTORE:-signing.jks}"
if [ -z "${KEYSTORE_PASSWORD:-}" ] && [ -f signing.pass ]; then KEYSTORE_PASSWORD="$(cat signing.pass)"; fi
export KEYSTORE_PASSWORD="${KEYSTORE_PASSWORD:?Passwort für den Signaturschlüssel setzen (KEYSTORE_PASSWORD oder signing.pass)}"
: "${ANDROID_JAR:?Pfad zu android.jar setzen}"
VERSION_CODE="${1:?Aufruf: build.sh <versionCode> <versionName>}"
VERSION_NAME="${2:?Aufruf: build.sh <versionCode> <versionName>}"
OUT="$(mktemp -d)"
trap 'rm -rf "$OUT"' EXIT
mkdir -p "$OUT/classes" "$OUT/gen" dist

aapt2 compile --dir res -o "$OUT/res.zip"
aapt2 link -I "$ANDROID_JAR" --manifest AndroidManifest.xml -A assets --java "$OUT/gen" \
  --min-sdk-version 26 --target-sdk-version 34 \
  --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" -o "$OUT/app.apk" "$OUT/res.zip"
javac -Xlint:-options --release 8 -encoding UTF-8 -classpath "$ANDROID_JAR" -d "$OUT/classes" \
  $(find src "$OUT/gen" -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output="$OUT/classes.dex" "$OUT/classes"
(cd "$OUT" && zip -q app.apk classes.dex)
zipalign -f 4 "$OUT/app.apk" "$OUT/aligned.apk"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -storepass:env KEYSTORE_PASSWORD -alias app -keyalg RSA -keysize 3072 \
    -validity 20000 -dname "CN=Dranbleiben"
fi
APK="dist/Dranbleiben-$VERSION_NAME.apk"
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYSTORE_PASSWORD --ks-key-alias app --out "$OUT/signed.apk" "$OUT/aligned.apk"
cp "$OUT/signed.apk" "$APK"
echo "$APK"
