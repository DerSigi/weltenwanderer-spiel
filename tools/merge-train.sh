#!/usr/bin/env bash
# Schritte des Merge Trains, aufgerufen von .github/workflows/merge-train.yml. Ablauf: AGENTS.md, „Mergen“.
#   waehle                      nächsten Pull Request mit dem Label bestimmen (nr, kopf, basis nach $GITHUB_OUTPUT)
#   zusammen <basis> <kopf> <nr> Pull Request auf den Stand von main legen (Merge-Commit im Arbeitsordner)
#   mergen <basis> <kopf> <nr> <baum>  denselben Merge noch einmal bilden und nach main schieben
#   ausliefern                  Spiel-Update anstoßen, falls seit der letzten Auslieferung Spielcode dazukam
#   raus <nr> <text>            Label entfernen und den Grund kommentieren
set -euo pipefail
LABEL=merge-train
GEBAUT='Weltenwanderer.html weltenwanderer-server.cjs'
ausgabe() { echo "$1" | tee -a "${GITHUB_OUTPUT:-/dev/null}"; }

raus() {
  gh api -X DELETE "repos/$GH_REPO/issues/$1/labels/$LABEL" >/dev/null || true
  gh api "repos/$GH_REPO/issues/$1/comments" -f body="**Merge Train:** $2" >/dev/null
  echo "PR $1 aus dem Zug genommen: $2"
}

waehle() {
  local nr seit
  gh api "repos/$GH_REPO/pulls?state=open&base=main&per_page=100" \
    --jq ".[] | select(any(.labels[]; .name == \"$LABEL\")) | [.number, .draft, .head.repo.full_name == .base.repo.full_name, .head.sha] | @tsv" > "$TMP/zug"
  : > "$TMP/reihe"
  while IFS=$'\t' read -r nr entwurf eigen kopf; do
    if [ "$entwurf" = true ]; then raus "$nr" 'Das ist noch ein Entwurf. Bitte erst fertig melden, dann das Label neu setzen.'; continue; fi
    if [ "$eigen" != true ]; then raus "$nr" 'Pull Requests aus Forks fahren nicht mit, bitte von Hand prüfen und mergen.'; continue; fi
    # Wer das Label zuerst hatte, fährt zuerst.
    seit=$(gh api --paginate "repos/$GH_REPO/issues/$nr/events?per_page=100" \
      --jq ".[] | select(.event == \"labeled\" and .label.name == \"$LABEL\") | .created_at" | tail -n 1)
    printf '%s\t%s\t%s\n' "$seit" "$nr" "$kopf" >> "$TMP/reihe"
  done < "$TMP/zug"
  sort "$TMP/reihe" > "$TMP/sortiert"
  echo "Im Zug: $(cut -f2 "$TMP/sortiert" | tr '\n' ' ')"
  [ -s "$TMP/sortiert" ] || { ausgabe 'nr='; return; }
  IFS=$'\t' read -r _ nr kopf < "$TMP/sortiert"
  ausgabe "nr=$nr"; ausgabe "kopf=$kopf"
  ausgabe "basis=$(gh api "repos/$GH_REPO/git/ref/heads/main" --jq .object.sha)"
}

# Exit-Code 3 = Konflikt, die Dateien stehen dann in $GITHUB_OUTPUT (konflikt=…)
zusammen() {
  local basis=$1 kopf=$2 nr=$3 rest
  git config user.name 'github-actions[bot]'
  git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
  git fetch -q origin main "refs/pull/$nr/head"
  git checkout -q --detach "$basis"
  if ! git merge --no-ff --no-commit "$kopf"; then
    # Gebaute Dateien führt niemand zusammen: Stand von main behalten, die Auslieferung baut selbst.
    for f in $GEBAUT; do
      if [ -n "$(git ls-files -u -- "$f")" ]; then git checkout -q "$basis" -- "$f"; fi
    done
    rest=$(git diff --name-only --diff-filter=U | paste -sd' ' -)
    if [ -n "$rest" ]; then ausgabe "konflikt=$rest"; git merge --abort; return 3; fi
  fi
  if ! git rev-parse -q --verify MERGE_HEAD >/dev/null; then echo 'Schon in main enthalten'; ausgabe "baum=$(git rev-parse 'HEAD^{tree}')"; return; fi
  git commit -q -m "${NACHRICHT:-Merge pull request #$nr}"
  ausgabe "baum=$(git rev-parse 'HEAD^{tree}')"
}

mergen() {
  local basis=$1 kopf=$2 nr=$3 baum=$4 pr zu
  pr=$(gh api "repos/$GH_REPO/pulls/$nr")
  # Während der Tests geändert, geschlossen oder Label entfernt: nicht mergen, der nächste Lauf schaut neu.
  if ! jq -e --arg k "$kopf" --arg l "$LABEL" '.state == "open" and .head.sha == $k and .base.ref == "main" and any(.labels[]; .name == $l)' <<<"$pr" >/dev/null; then
    echo "PR $nr hat sich während der Tests geändert"; ausgabe 'gemergt=nein'; return
  fi
  # „Closes #12“ aus der Beschreibung übernehmen, damit GitHub die Issues schließt.
  zu=$(jq -r '.body // ""' <<<"$pr" | grep -oiE '\b(close[sd]?|fix(e[sd])?|resolve[sd]?) #[0-9]+' | sort -u || true)
  NACHRICHT="Merge pull request #$nr from $(jq -r .head.ref <<<"$pr")

$(jq -r .title <<<"$pr")${zu:+

$zu}"
  zusammen "$basis" "$kopf" "$nr"
  [ "$(git rev-parse 'HEAD^{tree}')" = "$baum" ] || { echo 'Anderer Stand als getestet'; exit 1; }
  # Nur vorwärts: Ist main inzwischen weiter, lehnt GitHub ab und der Zug prüft noch einmal.
  if git push origin HEAD:refs/heads/main 2> "$TMP/push"; then cat "$TMP/push"; ausgabe 'gemergt=ja'; return; fi
  cat "$TMP/push"; ausgabe 'gemergt=nein'
  if [ "$(gh api "repos/$GH_REPO/git/ref/heads/main" --jq .object.sha)" != "$basis" ]; then
    echo 'main ist inzwischen weiter, der nächste Lauf prüft neu'
  elif grep -q workflow "$TMP/push"; then
    raus "$nr" "Alle Tests sind mit dem aktuellen \`main\` (${basis:0:7}) grün. Weil sich \`.github/workflows\` ändert, darf der Zug hier nicht selbst mergen. Bitte jetzt von Hand mergen."
  else
    raus "$nr" "Die Tests sind grün, aber GitHub hat den Merge abgelehnt. [Protokoll]($LAUF)"
  fi
}

ausliefern() {
  local letzte app=false
  # Merges mit dem Token der Action starten desktop.yml nicht von selbst. Verglichen wird mit der letzten
  # gelungenen Auslieferung, damit auch nichts fehlt, wenn dazwischen eine abgebrochen wurde.
  letzte=$(gh api "repos/$GH_REPO/actions/workflows/desktop.yml/runs?branch=main&status=success&per_page=1" --jq '.workflow_runs[0].head_sha // empty')
  git fetch -q origin main
  if [ -n "$letzte" ] && git cat-file -e "$letzte^{commit}" 2>/dev/null; then
    git diff --name-only "$letzte" origin/main > "$TMP/neu"
    if ! grep -qvE '\.md$|^grafik/|^LICENSE$' "$TMP/neu"; then echo 'Nur Doku, kein Update nötig'; return; fi
    if grep -qE '^(desktop/|Spielrunde/|\.github/workflows/desktop\.yml)' "$TMP/neu"; then app=true; fi
  else app=true; fi
  gh api "repos/$GH_REPO/actions/workflows/desktop.yml/dispatches" -f ref=main -F "inputs[app]=$app"
  echo "Spiel-Update angestoßen (App-Hülle neu bauen: $app)"
}

TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
"$@"
