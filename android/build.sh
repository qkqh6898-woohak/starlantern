#!/usr/bin/env bash
# Builds release/starlantern.apk from site/ with the Android SDK and JDK that ship with Unity (no Gradle, no network).
#   bash android/build.sh
set -euo pipefail
cd "$(dirname "$0")/.."
SDK="${ANDROID_SDK:-/n/Unity/Editors/6000.3.31f1/Editor/Data/PlaybackEngines/AndroidPlayer/SDK}"
JDK="${JDK_HOME:-$(dirname "$SDK")/OpenJDK}"
BT="$(ls -d "$SDK"/build-tools/* | sort -V | tail -1)"
PLAT="$(cygpath -w "$SDK/platforms/android-34/android.jar")"
SIGNER="$(cygpath -w "$BT/lib/apksigner.jar")"
KEY=keys/starlantern.pk8; CERT=keys/starlantern.x509.pem
if [ ! -f "$KEY" ] || [ ! -f "$CERT" ]; then echo "서명 열쇠가 없어요 (keys/). 처음 한 번만 bash android/mkkey.sh"; exit 1; fi

VER="$(grep -o -E "SL\.VERSION = '[0-9]+\.[0-9]+\.[0-9]+'" site/js/ui-lobby.js | grep -o -E "[0-9]+\.[0-9]+\.[0-9]+")"
IFS=. read -r MA MI PA <<<"$VER"
CODE=$((MA * 10000 + MI * 100 + PA))

B=android/build
rm -rf "$B"; mkdir -p "$B/assets/site" "$B/gen" "$B/classes" "$B/dex" release
cp -r site/. "$B/assets/site/"
rm -f "$B/assets/site/dev-icons.html" "$B/assets/site/js/dev-kitdemo.js"

"$BT/aapt2.exe" compile --dir android/res -o "$B/res.zip"
"$BT/aapt2.exe" link -o "$B/base.apk" -I "$PLAT" --manifest android/AndroidManifest.xml -A "$B/assets" --java "$B/gen" \
  --min-sdk-version 24 --target-sdk-version 34 --version-code "$CODE" --version-name "$VER" "$B/res.zip"
"$JDK/bin/javac.exe" -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath "$PLAT" -d "$B/classes" \
  $(find android/src "$B/gen" -name '*.java')
"$JDK/bin/java.exe" -cp "$(cygpath -w "$BT/lib/d8.jar")" com.android.tools.r8.D8 --release --min-api 24 --lib "$PLAT" \
  --output "$B/dex" $(find "$B/classes" -name '*.class')

# add the code; resources.arsc must be stored uncompressed (phones on Android 11+ refuse the app otherwise)
python - "$B" <<'PY'
import sys, zipfile
b = sys.argv[1]
src = zipfile.ZipFile(b + '/base.apk')
with zipfile.ZipFile(b + '/packed.apk', 'w') as out:
    for i in src.infolist():
        stored = i.filename == 'resources.arsc' or i.compress_type == zipfile.ZIP_STORED
        out.writestr(i.filename, src.read(i.filename), zipfile.ZIP_STORED if stored else zipfile.ZIP_DEFLATED)
    out.write(b + '/dex/classes.dex', 'classes.dex', zipfile.ZIP_DEFLATED)
PY
"$BT/zipalign.exe" -f -p 4 "$B/packed.apk" "$B/aligned.apk"
"$JDK/bin/java.exe" -jar "$SIGNER" sign --key "$KEY" --cert "$CERT" --out release/starlantern.apk "$B/aligned.apk"
rm -f release/starlantern.apk.idsig
"$JDK/bin/java.exe" -jar "$SIGNER" verify --min-sdk-version 24 release/starlantern.apk
echo "만들었어요: release/starlantern.apk  버전 $VER (코드 $CODE)"
