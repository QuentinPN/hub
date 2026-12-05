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

runs = sorted(p for p in outs.iterdir() if (p / "diff.patch").exists())
random.shuffle(runs)
mapping = {}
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
    try:
        text = json.loads(res.stdout)["result"]
        verdict = json.loads(re.search(r"\{.*\}", text, re.S).group(0))
        score = sum(int(v) for v in verdict["scores"].values())
    except Exception as e:  # noqa: BLE001
        verdict, score = {"error": str(e), "raw": res.stdout[-2000:]}, None
    (run / "judge.json").write_text(json.dumps({"anon": anon, "score": score, **verdict}, ensure_ascii=False, indent=1))
    print(anon, score, flush=True)
(outs / "judge-map.json").write_text(json.dumps(mapping, indent=1))
