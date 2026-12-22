#!/bin/sh
# Compila la versión firmada y la deja en descargas/ junto con version.json, que es lo que la app consulta
# para ofrecer la actualización. Antes, sube versionCode y versionName en app/build.gradle.
# Uso: MINEMODS_FIRMA=ruta/firma.properties ./publicar.sh "Novedad 1" "Novedad 2"
set -e
cd "$(dirname "$0")"
./gradlew -q assembleRelease
cp app/build/outputs/apk/release/mine-mods.apk descargas/mine-mods.apk
python3 - "$@" <<'P'
import hashlib, json, re, sys
g = open('app/build.gradle').read()
json.dump({
    'codigo': int(re.search(r'versionCode (\d+)', g)[1]),
    'nombre': re.search(r"versionName '([^']+)'", g)[1],
    'sha256': hashlib.sha256(open('descargas/mine-mods.apk', 'rb').read()).hexdigest(),
    'novedades': sys.argv[1:],
}, open('descargas/version.json', 'w'), ensure_ascii=False, indent=2)
P
cat descargas/version.json
