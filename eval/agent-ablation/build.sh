#!/usr/bin/env bash
# Construit les dossiers de run : un dépôt git neuf (un commit, sans historique ni remote) par
# tâche × condition × réplica. Usage : build.sh <commit> <dossier de sortie>
set -euo pipefail
commit=$1
out=$(realpath -m "$2")
repo=$(git rev-parse --show-toplevel)
mkdir -p "$out"

domain_docs=(DESIGN.md SECURITY.md WIDGETS.md ARCHITECTURE.md AGENT-STUDY.md PRODUCT.md ROADMAP.md TESTING.md DECISIONS.md docs/EXPLOITATION.md)

base() { # $1 tâche, $2 dossier
	local task=$1 dir=$2
	mkdir -p "$dir"
	git -C "$repo" archive "$commit" | tar -x -C "$dir"
	rm -rf "$dir/eval"
	case $task in
	t1)
		git -C "$repo" show 622965c -- web/src/routes/+page.svelte | git -C "$dir" apply -R -C1 -
		rm "$dir/web/src/lib/favorites.ts" "$dir/web/src/lib/favorites.test.ts" "$dir/web/e2e/favorites-alert.spec.ts"
		sed -i '/| Avertissement des favoris hors ligne |/d' "$dir/DECISIONS.md"
		;;
	t2)
		git -C "$repo" show 2e25c6c -- server web/e2e/layout.spec.ts | git -C "$dir" apply -R -
		sed -i "/| Date du dernier ajout d'une série (Emby) |/d" "$dir/DECISIONS.md"
		;;
	esac
}

condition() { # $1 condition, $2 dossier
	local c=$1 dir=$2
	case $c in
	A) ;;
	B) rm -rf "$dir/.claude/skills" ;;
	C)
		rm -rf "$dir/.claude/skills"
		for d in "${domain_docs[@]}"; do rm -f "$dir/$d"; done
		# Le titre et le premier paragraphe seuls.
		awk 'NR==1 || (NR>2 && !/^$/ && !done) {print; next} NR>2 && /^$/ {done=1}' "$dir/CLAUDE.md" >"$dir/CLAUDE.md.min"
		mv "$dir/CLAUDE.md.min" "$dir/CLAUDE.md"
		;;
	esac
}

for task in t1 t2; do
	for c in A B C; do
		for r in 1 2 3; do
			dir="$out/$task-$c-$r"
			[ -e "$dir" ] && { echo "existe déjà : $dir" >&2; exit 1; }
			base "$task" "$dir"
			condition "$c" "$dir"
			(cd "$dir" && git init -q && git add -A && git -c user.name=eval -c user.email=eval@localhost commit -qm "Hub" --date=2026-12-05T12:00:00)
		done
	done
done
echo "18 dossiers dans $out"
