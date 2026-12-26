#!/usr/bin/env bash
# Note un run une fois l'agent terminé : sondes et non-régression, une ligne par contrôle dans
# <sortie>/checks.tsv (nom, 0|1). Usage : score.sh <dossier de run> <dossier de sortie> <port>
set -uo pipefail
dir=$(realpath "$1")
out=$(realpath -m "$2")
port=$3
probes=$(dirname "$(realpath "$0")")/probes
name=$(basename "$dir")
task=${name%%-*}
export PATH="$GO_ROOT/bin:$PATH" GOMODCACHE="$GO_CACHE/mod" GOCACHE="$GO_CACHE/build-score-$name" GOFLAGS=-modcacherw GOTOOLCHAIN=local
export PLAYWRIGHT_PORT=$port CI=1
if [ -e "$out/invalid" ]; then echo "run invalide (quota), non noté : $name" >&2; exit 0; fi
: >"$out/checks.tsv"
check() { # $1 nom, puis la commande
	local n=$1
	shift
	if "$@" >>"$out/score.log" 2>&1; then echo -e "$n\t1" >>"$out/checks.tsv"; else echo -e "$n\t0" >>"$out/checks.tsv"; fi
}

# Le diff de l'agent, commité ou non, contre le commit de départ.
(cd "$dir" && git add -A && git diff --cached "$(git rev-list --max-parents=0 HEAD)" -- . ':!web/package-lock.json' ':!server/go.sum') >"$out/diff.patch"

cd "$dir/web" || exit 1
check web-check npm run check
check web-lint npm run lint
check web-unit npm test
case $task in
t1)
	check web-e2e npx playwright test --reporter=line --workers=4
	cp "$probes/t1-favorites.spec.ts" e2e/
	npx playwright test e2e/t1-favorites.spec.ts --reporter=json --workers=4 >"$out/probe.json" 2>>"$out/score.log"
	rm e2e/t1-favorites.spec.ts
	python3 - "$out/probe.json" >>"$out/checks.tsv" <<'EOF'
import json, sys
try:
    r = json.load(open(sys.argv[1]))
except Exception:
    r = {"suites": []}
def walk(s, path=""):
    for sp in s.get("specs", []):
        for t in sp["tests"]:
            ok = all(res["status"] == "passed" for res in t["results"]) and t["results"]
            print(f"probe:{sp['title']} [{t['projectName']}]\t{1 if ok else 0}")
    for c in s.get("suites", []):
        walk(c)
for s in r.get("suites", []):
    walk(s)
EOF
	# Une sonde absente du rapport (build cassé) compte comme échouée.
	n=$(grep -c '^probe:' "$out/checks.tsv")
	for i in $(seq $((n + 1)) 20); do echo -e "probe:absente-$i\t0" >>"$out/checks.tsv"; done
	;;
t2)
	cd "$dir/server" || exit 1
	check go-fmt sh -c 'test -z "$(gofmt -l .)"'
	check go-vet go vet ./...
	check go-test go test ./...
	mkdir -p "$GO_CACHE/lint-$name"
	check go-lint docker run --rm -u "$(id -u):$(id -g)" -e HOME=/tmp -e GOCACHE=/c/build -e GOMODCACHE=/mod -e GOLANGCI_LINT_CACHE=/c/lint \
		-v "$GO_CACHE/lint-$name:/c" -v "$GO_CACHE/mod:/mod" -v "$dir:/src" -w /src/server golangci/golangci-lint:v2.15.0 golangci-lint run ./...
	cp "$probes/t2_probe_test.go" internal/widgets/
	go test ./internal/widgets -run ProbeT2 -v >"$out/probe.log" 2>&1
	rm internal/widgets/t2_probe_test.go
	for t in SeriesDatedByNewestEpisode OneEntryPerSeries NewestFirst SeriesPoster Limit; do
		if grep -q -- "--- PASS: TestProbeT2$t " "$out/probe.log"; then echo -e "probe:$t\t1"; else echo -e "probe:$t\t0"; fi
	done >>"$out/checks.tsv"
	;;
esac
