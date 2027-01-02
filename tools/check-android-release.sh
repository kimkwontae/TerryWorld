#!/usr/bin/env bash
# Inspect actual merged permissions and the packaged offline game, not just source declarations.
set -euo pipefail
AAB=android/app/build/outputs/bundle/release/app-release.aab
APK=android/app/build/outputs/apk/release/app-release.apk
if [[ ! -s "$APK" ]]; then APK=android/app/build/outputs/apk/release/app-release-unsigned.apk; fi
BUILD_TOOLS=$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)
"$BUILD_TOOLS/zipalign" -c -P 16 4 "$APK"
badging=$("$BUILD_TOOLS/aapt" dump badging "$APK")
grep -F "package: name='com.terri.amusement' versionCode='$VERSION_CODE' versionName='$VERSION_NAME'" <<< "$badging"
grep -F "targetSdkVersion:'36'" <<< "$badging"
if grep -q "^application-debuggable" <<< "$badging"; then
  echo "Release must not be debuggable"
  exit 1
fi
permissions=$("$BUILD_TOOLS/aapt" dump permissions "$APK")
echo "$permissions"
if grep -E 'AD_ID|ACCESS_ADSERVICES' <<< "$permissions" ||
   grep -E 'android\.permission\.' <<< "$permissions" | grep -Ev "android\.permission\.(INTERNET|ACCESS_NETWORK_STATE|WAKE_LOCK)'"; then
  echo 'Unexpected platform permission. Review merged manifest before release.'
  exit 1
fi
grep -F "com.android.vending.BILLING" <<< "$permissions"
# Check the resolved manifest and generated release fields, including in the
# unsigned internal build. The presence of BILLING alone says nothing about checkout.
mode=${TERRI_ADS_MODE:-test}
app_id='ca-app-pub-3940256099942544~3347511713'
result_id='ca-app-pub-3940256099942544/6300978111'
parent_id=$result_id
live=false
play=false
case "$mode" in
  test) ;;
  internal) play=true ;;
  live)
    live=true
    play=true
    app_id=${ADMOB_APP_ID:?}
    result_id=${ADMOB_RESULT_ID:?}
    parent_id=${ADMOB_PARENT_ID:?}
    ;;
  *) echo "Invalid TERRI_ADS_MODE"; exit 1 ;;
esac
manifest=$("$BUILD_TOOLS/aapt" dump xmltree "$APK" AndroidManifest.xml)
grep -F -A 1 'com.google.android.gms.ads.APPLICATION_ID' <<< "$manifest" | grep -F "\"$app_id\"" > /dev/null
config=android/app/build/generated/source/buildConfig/release/com/terri/amusement/BuildConfig.java
for field in "LIVE_ADS = $live" "PLAY_PURCHASES = $play" "RESULT_AD = \"$result_id\"" "PARENT_AD = \"$parent_id\""; do
  if ! grep -Fq "$field;" "$config"; then
    echo "Unexpected ${field%% *} for mode $mode"
    exit 1
  fi
done
echo "Verified $mode configuration (live ads: $live, Play checkout: $play)"

python3 - "$AAB" "$APK" <<'PY'
from pathlib import Path
from sys import argv
from zipfile import ZipFile

voices = list(Path('dist/assets').glob('*.mp3'))
assert voices and all(p.name.isascii() for p in voices), 'Speech URLs must be ASCII'
print('Checking', len(voices), 'speech recordings')

for archive, prefix in [(argv[1], 'base/'), (argv[2], '')]:
    with ZipFile(archive) as z:
        assert z.testzip() is None
        assert not any(n.endswith('.so') for n in z.namelist()), 'Native dependencies require page-size review'
        for path in Path('dist').rglob('*'):
            if path.is_file() and not path.name.startswith('.'):
                name = prefix + 'assets/public/' + path.relative_to('dist').as_posix()
                assert z.read(name) == path.read_bytes(), name
        print('Verified offline files in', archive)
PY
