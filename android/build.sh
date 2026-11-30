#!/bin/bash
set -e
SDK=/opt/android/sdk; BT=$SDK/build-tools/36.0.0; JAR=$SDK/platforms/android-36/android.jar
cd "$(dirname "$0")"
rm -rf build && mkdir -p build/res build/gen build/classes build/dex
cp /home/claude/app/index.html assets/index.html
$BT/aapt2 compile --dir res -o build/res/res.zip
$BT/aapt2 link -I $JAR --manifest AndroidManifest.xml --min-sdk-version 29 --target-sdk-version 36 --version-code 2 --version-name 1.0.1 -A assets -o build/base.apk --java build/gen build/res/res.zip --auto-add-overlay
javac -nowarn -source 11 -target 11 -encoding UTF-8 -classpath $JAR -d build/classes $(find src build/gen -name '*.java') 2>&1 | grep -v "warning: \[options\]" || true
$BT/d8 --release --min-api 29 --lib $JAR --output build/dex $(find build/classes -name '*.class')
cp build/base.apk build/unsigned.apk
(cd build/dex && zip -q ../unsigned.apk classes.dex)
$BT/zipalign -f -p 4 build/unsigned.apk build/aligned.apk
$BT/apksigner sign --ks /home/claude/android-keys/lyrics2pro.jks --ks-pass file:/home/claude/android-keys/pass.txt --out build/lyrics2pro.apk build/aligned.apk
$BT/apksigner verify build/lyrics2pro.apk && ls -la build/lyrics2pro.apk
