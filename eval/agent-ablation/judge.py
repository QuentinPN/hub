#!/usr/bin/env python3
"""Fait noter chaque diff, anonymisé et mélangé, par un modèle juge distinct et sans outils.

Usage : judge.py <dossier des sorties>. Écrit <sortie>/<run>/judge.json et garde la
correspondance identifiant → run dans <sorties>/judge-map.json (lue seulement par report.py).
"""
import json
import pathlib
import random
import re
import secrets
import subprocess
import sys
import tempfile

outs = pathlib.Path(sys.argv[1])
rubric = (pathlib.Path(__file__).parent / "judge-rubric.md").read_text()
head = rubric.split("## T1")[0]
sections = {"t1": rubric.split("## T1")[1].split("## T2")[0], "t2": rubric.split("## T2")[1]}

def done(p):
    j = p / "judge.json"
    return j.exists() and json.loads(j.read_text()).get("score") is not None

runs = sorted(p for p in outs.iterdir() if (p / "diff.patch").exists() and not (p / "invalid").exists() and not done(p))
random.shuffle(runs)
map_file = outs / "judge-map.json"
mapping = json.loads(map_file.read_text()) if map_file.exists() else {}
empty = tempfile.mkdtemp()
for run in runs:
    anon = secrets.token_hex(4)
    mapping[anon] = run.name
    task = run.name.split("-")[0]
    diff = (run / "diff.patch").read_text(errors="replace")
    if len(diff) > 150_000:
        diff = diff[:150_000] + "\n[diff tronqué]\n"
    prompt = f"{head}\n## {'T1' if task == 't1' else 'T2'}{sections[task]}\n\n# Diff {anon}\n```diff\n{diff}\n```\n"
    res = subprocess.run(
        ["claude", "-p", prompt, "--model", "claude-sonnet-5-5", "--tools", "",
         "--setting-sources", "project", "--strict-mcp-config", "--output-format", "json"],
        cwd=empty, capture_output=True, text=True, timeout=900,
    )
    if "hit your" in res.stdout and "limit" in res.stdout:
        map_file.write_text(json.dumps(mapping, indent=1))
        sys.exit(f"quota atteint, juge interrompu avant {run.name} ; relancer judge.py plus tard")
    try:
        text = json.loads(res.stdout)["result"]
        verdict, _ = json.JSONDecoder().raw_decode(text[text.index("{"):])
        score = sum(int(v) for v in verdict["scores"].values())
    except Exception as e:  # noqa: BLE001
        verdict, score = {"error": str(e), "raw": res.stdout[-2000:]}, None
    (run / "judge.json").write_text(json.dumps({"anon": anon, "score": score, **verdict}, ensure_ascii=False, indent=1))
    map_file.write_text(json.dumps(mapping, indent=1))
    print(anon, score, flush=True)
