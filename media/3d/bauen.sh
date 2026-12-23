#!/bin/sh
# ./bauen.sh fino|welt|huete ... baut die Modelle und legt sie verkleinert in public/lauf ab.
# PYTHON und GLTF können auf eigene Installationen zeigen.
set -e
cd "$(dirname "$0")"
for name in "$@"; do
  ${PYTHON:-python3} "$name.py"
  # welt.py schreibt die feinen Hindernisse in eine eigene Datei.
  [ "$name" = welt ] && files="welt fuhrpark" || files="$name"
  for file in $files; do
    ${GLTF:-npx @gltf-transform/cli} optimize "$file.glb" "../../public/lauf/$file.glb" --compress meshopt --simplify false --palette false --join false --flatten false --instance false
  done
done
