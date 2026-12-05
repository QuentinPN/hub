#!/usr/bin/env bash
# Relance à l'identique des runs invalidés (coupés par le quota), 2 à la fois, depuis le même
# commit pré-enregistré. Usage : rerun.sh <commit> <dossier de travail> <run>...
# Environnement : GO_ROOT (chaîne Go 1.27).
set -euo pipefail
here=$(dirname "$(realpath "$0")")
commit=$1
work=$(realpath "$2")
shift 2
export GO_CACHE="$work/gocache"

fresh=$(mktemp -d "$work/rebuild.XXXX")
"$here/build.sh" "$commit" "$fresh/runs" >/dev/null
i=0
for n in "$@"; do
	[ -e "$work/out/$n" ] && { echo "déjà noté : $n" >&2; exit 1; }
	rm -rf "$work/runs/$n"
	cp -a "$fresh/runs/$n" "$work/runs/$n"
	i=$((i + 1))
	echo "$n $((4600 + i)) $((4700 + i))"
done | shuf >"$work/replan.txt"
rm -rf "$fresh"

one() {
	"$here/run.sh" "$work/runs/$1" "$work/out/$1" "$2"
	"$here/score.sh" "$work/runs/$1" "$work/out/$1" "$3"
	# /tmp est un tmpfs : on libère ce qui se régénère dès que le run est noté.
	rm -rf "$work/runs/$1/web/node_modules" "$work/runs/$1/web/build" "$work/runs/$1/web/.svelte-kit" "$work/runs/$1/web/test-results" "$GO_CACHE/build-$1" "$GO_CACHE/build-score-$1" "$GO_CACHE/lint-$1"
	[ -e "$work/out/$1/invalid" ] && { echo "invalide $1 (quota)"; return; }
	echo "fini $1 exit=$(cat "$work/out/$1/exit") $(awk -F'\t' '{s+=$2;n++} END{print s"/"n}' "$work/out/$1/checks.tsv") $(($(cat "$work/out/$1/seconds") / 60)) min"
}
export -f one
export here work GO_CACHE
xargs -P 2 -L 1 bash -c 'one "$@"' _ <"$work/replan.txt"
