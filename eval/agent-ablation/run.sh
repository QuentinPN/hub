#!/usr/bin/env bash
# Lance un agent sur un dossier de run. Usage : run.sh <dossier de run> <dossier de sortie> <port>
# Environnement attendu : GO_ROOT (chaîne Go 1.27), GO_CACHE (caches de modules et de build).
set -uo pipefail
dir=$(realpath "$1")
out=$(realpath -m "$2")
port=$3
name=$(basename "$dir")
task=${name%%-*}
mkdir -p "$out"

case $task in
t1) ask="Affiche un avertissement sur la page d'accueil si un de mes favoris n'est plus en ligne visible facilement (sans avoir à scroll la barre des favoris)" ;;
t2) ask="Sur l'accueil, Emby date une série récente d'« ajouté il y a 2000 jours » alors qu'un épisode vient d'arriver. Corrige." ;;
esac
# Identique pour les trois conditions : sans réponse possible, un agent qui attend une validation ne livrerait rien.
prompt="$ask

Mode autonome : personne ne pourra répondre à tes questions pendant cette tâche. Considère comme accordée toute validation que tu demanderais, et va jusqu'au bout."

(cd "$dir/web" && npm ci --no-audit --no-fund >"$out/npm-ci.log" 2>&1)

start=$(date +%s)
(
	cd "$dir" || exit 1
	export PATH="$GO_ROOT/bin:$PATH" GOMODCACHE="$GO_CACHE/mod" GOCACHE="$GO_CACHE/build-$name" GOFLAGS=-modcacherw GOTOOLCHAIN=local
	export DOCKER_HOST=unix:///nonexistent/docker.sock PLAYWRIGHT_PORT=$port
	timeout 45m claude -p "$prompt" \
		--model claude-opus-5-5 \
		--setting-sources project --strict-mcp-config \
		--permission-mode bypassPermissions \
		--disallowedTools Artifact ArtifactComments ArtifactData Workflow CronCreate CronDelete CronList RemoteTrigger PushNotification SendMessage DesignSync ScheduleWakeup \
		--output-format stream-json --verbose \
		</dev/null >"$out/transcript.jsonl" 2>"$out/stderr.log"
	echo $? >"$out/exit"
)
echo $(($(date +%s) - start)) >"$out/seconds"
# Coupé par le quota d'usage : le run ne compte pas, il est relancé à l'identique.
if tail -1 "$out/transcript.jsonl" | grep -q 'hit your .*limit'; then touch "$out/invalid"; fi
