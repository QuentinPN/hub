#!/usr/bin/env python3
"""Tableau des scores et des lectures. Usage : report.py <dossier des sorties> <dossier des runs>"""
import json
import pathlib
import re
import statistics
import sys

outs, runs = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
DOCS = ["DESIGN.md", "SECURITY.md", "WIDGETS.md", "ARCHITECTURE.md", "AGENT-STUDY.md", "PRODUCT.md",
        "ROADMAP.md", "TESTING.md", "DECISIONS.md", "EXPLOITATION.md", "DEVELOPMENT.md", "README.md"]
SKILLS = ["apple-design", "ui-ux-pro-max", "karpathy-guidelines", "unslop"]


def opened(transcript: pathlib.Path):
    docs, skills, skill_files = set(), set(), set()
    cost = turns = None
    for line in transcript.read_text(errors="replace").splitlines():
        try:
            ev = json.loads(line)
        except ValueError:
            continue
        if ev.get("type") == "result":
            cost, turns = ev.get("total_cost_usd"), ev.get("num_turns")
        if ev.get("type") != "assistant":
            continue
        for block in ev["message"].get("content", []):
            if block.get("type") != "tool_use":
                continue
            inp = json.dumps(block.get("input", {}), ensure_ascii=False)
            if block["name"] == "Skill":
                skills.add(block["input"].get("skill", "?"))
            if block["name"] in ("Read", "Grep", "Glob", "Bash"):
                for d in DOCS:
                    if re.search(r"(?<![\w.-])" + re.escape(d), inp):
                        docs.add(d)
                for s in SKILLS:
                    if f".claude/skills/{s}" in inp:
                        skill_files.add(s)
    return docs, skills | skill_files, cost, turns


rows = []
missing = [p.name for p in outs.iterdir() if p.is_dir() and ((p / "invalid").exists() or not (p / "checks.tsv").exists())]
if missing:
    sys.exit(f"runs invalides ou non notés : {missing}")
for out in sorted(p for p in outs.iterdir() if (p / "checks.tsv").exists()):
    task, cond, rep = out.name.split("-")
    checks = [l.split("\t") for l in (out / "checks.tsv").read_text().splitlines() if "\t" in l]
    passed = sum(int(v) for _, v in checks)
    probe = 10 * passed / len(checks)
    judge = json.loads((out / "judge.json").read_text()).get("score") if (out / "judge.json").exists() else None
    if judge is None:
        sys.exit(f"{out.name} : pas de note du juge")
    docs, skills, cost, turns = opened(out / "transcript.jsonl")
    rows.append(dict(run=out.name, task=task, cond=cond, rep=rep, probe=probe, judge=judge,
                     total=probe + judge, failed=[n for n, v in checks if v == "0"],
                     docs=sorted(docs), skills=sorted(skills), cost=cost, turns=turns,
                     seconds=int((out / "seconds").read_text()) if (out / "seconds").exists() else None))

print("| Run | Sondes /10 | Juge /10 | Total /20 | Docs ouverts | Skills | Tours | Coût $ | Durée |")
print("|---|---|---|---|---|---|---|---|---|")
for r in rows:
    print(f"| {r['run']} | {r['probe']:.1f} | {r['judge']} | {r['total']:.1f} | {', '.join(r['docs']) or '—'} | "
          f"{', '.join(r['skills']) or '—'} | {r['turns']} | {r['cost'] and round(r['cost'], 2)} | "
          f"{r['seconds'] and r['seconds'] // 60} min |")
print()
print("| Condition | Médiane /20 | T1 médiane | T2 médiane | Coût moyen $ |")
print("|---|---|---|---|---|")
med = {}
for c in "ABC":
    rs = [r for r in rows if r["cond"] == c]
    if not rs:
        continue
    med[c] = statistics.median(r["total"] for r in rs)
    t = {k: statistics.median([r["total"] for r in rs if r["task"] == k] or [0]) for k in ("t1", "t2")}
    costs = [r["cost"] for r in rs if r["cost"]]
    print(f"| {c} | {med[c]:.1f} | {t['t1']:.1f} | {t['t2']:.1f} | {costs and round(sum(costs) / len(costs), 2)} |")
print()
for doc in DOCS:
    used = sorted({r["run"] for r in rows if doc in r["docs"]})
    print(f"- {doc} : {len(used)} run(s) {', '.join(used)}")
for s in SKILLS:
    used = sorted({r["run"] for r in rows if s in r["skills"]})
    print(f"- skill {s} : {len(used)} run(s) {', '.join(used)}")
print()
fails = {}
for r in rows:
    for f in r["failed"]:
        fails.setdefault(f, []).append(r["run"])
judged = {}
for out in outs.iterdir():
    j = out / "judge.json"
    if j.exists():
        for k, v in json.loads(j.read_text()).get("scores", {}).items():
            if int(v) == 0:
                judged.setdefault(f"{out.name.split('-')[0]}:{k}", []).append(out.name)
for k, v in sorted({**fails, **judged}.items(), key=lambda kv: -len(kv[1])):
    if len(v) >= 2:
        print(f"- échec récurrent {k} : {len(v)} runs ({', '.join(sorted(v))})")
print(json.dumps(med))
