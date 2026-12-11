#!/bin/sh
# Construit l'application Android « La Bible en famille » (fichier .apk) à partir de la version web.
#
# Outils (Ubuntu 24.04) :
#   apt install android-sdk-platform-23 aapt zipalign apksigner dalvik-exchange
#   et un JDK (javac, keytool).
# Usage : android/construire.sh [chemin/du/fichier.apk]
#
# La clé de signature reste hors du dépôt (CLE_ANDROID, par défaut ~/.bible-android/cle.p12).
# Une mise à jour ne s'installe par-dessus l'ancienne version que si elle est signée avec la même clé ;
# sinon il faut désinstaller l'ancienne (copier d'abord la sauvegarde : Réglages › Sauvegarde).
set -eu
ICI=$(cd "$(dirname "$0")" && pwd)
RACINE=$(dirname "$ICI")
SORTIE=$(realpath -m "${1:-$RACINE/La-Bible-en-famille.apk}")
CLE=${CLE_ANDROID:-$HOME/.bible-android/cle.p12}
MDP=${CLE_MDP:-bible-en-famille}
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
VERSION_CODE=${VERSION_CODE:-1}
VERSION_NOM=${VERSION_NOM:-1.0}
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT

echo "1/6 fichiers de l'application"
W="$T/assets/www"
mkdir -p "$W/data"
(cd "$RACINE" && cp -r index.html css js img audio fonts "$W/" && cp -r data/chapitres.js data/text "$W/data/")
cp "$ICI/android.js" "$W/js/android.js"
# le pont avec le téléphone est chargé juste avant l'application
python3 -I - "$W/index.html" <<'PY'
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()
a = '<script src="js/app.js"></script>'
assert s.count(a) == 1, 'balise de js/app.js introuvable'
open(p, 'w', encoding='utf-8').write(s.replace(a, '<script src="js/android.js"></script>\n' + a))
PY

echo "2/6 ressources (icône, thème)"
aapt2 compile --dir "$ICI/res" -o "$T/res.zip"
aapt2 link -o "$T/base.apk" -I "$JAR" --manifest "$ICI/AndroidManifest.xml" -A "$T/assets" \
  --min-sdk-version 21 --target-sdk-version 34 \
  --version-code "$VERSION_CODE" --version-name "$VERSION_NOM" \
  --java "$T/gen" "$T/res.zip"

echo "3/6 code Java"
mkdir -p "$T/classes"
javac -Xlint:-options -source 8 -target 8 -encoding UTF-8 -bootclasspath "$JAR" -d "$T/classes" \
  $(find "$ICI/src" "$T/gen" -name '*.java')

echo "4/6 code Android (dex)"
dalvik-exchange --dex --min-sdk-version=21 --output="$T/classes.dex" "$T/classes"
python3 -I - "$T/base.apk" "$T/classes.dex" <<'PY'
import sys, zipfile
apk, dex = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(apk, 'a', zipfile.ZIP_DEFLATED) as z:
    z.write(dex, 'classes.dex')
with zipfile.ZipFile(apk) as z:
    # Android 11+ exige resources.arsc non compressé
    assert z.getinfo('resources.arsc').compress_type == zipfile.ZIP_STORED, 'resources.arsc compressé'
PY

echo "5/6 alignement"
zipalign -f -p 4 "$T/base.apk" "$T/aligne.apk"
zipalign -c -p 4 "$T/aligne.apk"

echo "6/6 signature"
if [ ! -f "$CLE" ]; then
  mkdir -p "$(dirname "$CLE")"
  keytool -genkeypair -keystore "$CLE" -storetype PKCS12 -storepass "$MDP" -keypass "$MDP" \
    -alias bible -keyalg RSA -keysize 2048 -validity 12000 -dname "CN=La Bible en famille"
fi
apksigner sign --ks "$CLE" --ks-pass "pass:$MDP" --ks-key-alias bible --min-sdk-version 21 \
  --out "$SORTIE" "$T/aligne.apk"
apksigner verify --min-sdk-version 21 "$SORTIE"
echo "APK : $SORTIE ($(du -h "$SORTIE" | cut -f1))"
