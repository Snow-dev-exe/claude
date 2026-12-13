#!/usr/bin/env bash
# En cas d'échec d'une fabrication automatique : résume chaque journal (*.log) donné en argument
# dans une annotation GitHub, visible en haut de la page de la fabrication (et lisible par l'API
# « check-runs »). D'abord les lignes d'erreur, puis la fin du journal.
for f in "$@"; do
  [ -f "$f" ] || continue
  {
    echo "— Lignes d'erreur —"
    grep -n -i -E "error[: ]|erreur|failed|failure|what went wrong|exception|ERR!|cannot|not found|BUILD FAILED" "$f" \
      | grep -v -i -E "warning|0 errors|ignoring|deprecat" | head -n 40
    echo "— Fin du journal —"
    tail -n 40 "$f"
  } | cut -c1-240 | sed -e 's/\r//g' -e 's/%/%25/g' > "$f.annot"
  body=$(awk 'BEGIN{ORS="%0A"} {print}' "$f.annot")
  echo "::error title=Échec : $(basename "$f")::${body}"
  rm -f "$f.annot"
done
exit 0
