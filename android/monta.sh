#!/bin/sh
# Gera ../sabe-dizer.apk. Uso: CHAVE=/caminho/chave.jks SENHA=... ./monta.sh
# Ubuntu: apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23
# Para lançar uma versão nova, aumente "versao" em ../app.json antes de rodar.
set -e
cd "$(dirname "$0")"; : "${CHAVE:?}" "${SENHA:?}"
V=$(sed -n 's/.*"versao": *\([0-9]*\).*/\1/p' ../app.json); P=${PLATAFORMA:-/usr/lib/android-sdk/platforms/android-23/android.jar}
T=$(mktemp -d); mkdir -p $T/assets/jogo $T/classes
(cd .. && cp -r index.html app.js perguntas.json mqtt.min.js manifest.webmanifest letras icones $T/assets/jogo/)
aapt package -f -M AndroidManifest.xml -S res -A $T/assets -I $P --min-sdk-version 24 --target-sdk-version 34 --version-code $V --version-name $V.0 -F $T/a.apk
javac -nowarn -encoding UTF-8 -source 8 -target 8 -bootclasspath $P -d $T/classes $(find java -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output=$T/classes.dex $T/classes
(cd $T && aapt add a.apk classes.dex >/dev/null)
zipalign -f 4 $T/a.apk $T/b.apk
apksigner sign --ks $CHAVE --ks-pass env:SENHA --out ../sabe-dizer.apk $T/b.apk
rm -rf $T ../sabe-dizer.apk.idsig; echo "sabe-dizer.apk versão $V"
