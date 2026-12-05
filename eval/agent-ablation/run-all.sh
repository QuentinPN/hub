#!/usr/bin/env bash
# Tout le protocole : construction, 18 runs (6 à la fois, ordre mélangé), notation, juge, rapport.
# Usage : run-all.sh <commit pré-enregistré> <dossier de travail>
# Environnement : GO_ROOT (chaîne Go 1.27).
set -euo pipefail
here=$(dirname "$(realpath "$0")")
commit=$1
work=$(realpath -m "$2")
export GO_CACHE="$work/gocache"
mkdir -p "$GO_CACHE" "$work/out"

"$here/build.sh" "$commit" "$work/runs"

# Modules Go en cache avant les runs, pour qu'aucun ne paie le téléchargement.
(cd "$work/runs/t2-A-1/server" && PATH="$GO_ROOT/bin:$PATH" GOMODCACHE="$GO_CACHE/mod" GOFLAGS=-modcacherw GOTOOLCHAIN=local go mod download)

i=0
for d in $(ls "$work/runs" | shuf); do
	i=$((i + 1))
	echo "$d $((4400 + i)) $((4500 + i))"
done >"$work/plan.txt"

one() { # $1 run, $2 port de l'agent, $3 port de notation
	"$here/run.sh" "$work/runs/$1" "$work/out/$1" "$2"
	"$here/score.sh" "$work/runs/$1" "$work/out/$1" "$3"
	[ -e "$work/out/$1/invalid" ] && { echo "invalide $1 (quota)"; return; }
	echo "fini $1 exit=$(cat "$work/out/$1/exit") $(awk -F'\t' '{s+=$2;n++} END{print s"/"n}' "$work/out/$1/checks.tsv") $(($(cat "$work/out/$1/seconds") / 60)) min"
}
export -f one
export here work
xargs -P 6 -L 1 bash -c 'one "$@"' _ <"$work/plan.txt"

python3 "$here/judge.py" "$work/out"
python3 "$here/report.py" "$work/out" "$work/runs" >"$work/report.md"
echo "rapport : $work/report.md"
