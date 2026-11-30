#!/usr/bin/env python3
"""Compare test scenarios with automated specs and the last Playwright HTML report.

Reads:
  doc/<project>-test-scenarios.md     scenario IDs, priority, status, title
  e2e/tests/**/*.spec.ts              automated test titles (IDs in the title)
  e2e/playwright-report/index.html    last run results (zip embedded in the HTML)

Writes:
  doc/<project>-coverage-gap-YYYY-MM-DD-HHMM.md

Standard library only. Usage (from anywhere):
  python3 coverage_gap.py [--project securebank] [--root <repo>] [--report <html>]
"""
import argparse
import base64
import io
import json
import re
import sys
import zipfile
from collections import Counter, OrderedDict
from datetime import datetime
from pathlib import Path

ID = r"[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*-\d+"
ROW_RE = re.compile(rf"^\|\s*({ID})\s*\|\s*(P[1-3])\s*\|\s*([^|]+?)\s*\|\s*(.+?)\s*\|", re.M)
SPEC_RE = re.compile(r"\btest(?:\.\w+)?\(\s*(['\"`])([^'\"`\n]+)\1")
ID_AT_START = re.compile(rf"^({ID})\b")
OUTCOME = {"expected": "passed", "unexpected": "failed", "flaky": "flaky", "skipped": "skipped"}
# Worst-first ordering used when one ID appears in several projects or retries.
WORST = ["failed", "flaky", "skipped", "passed"]

GAP_ORDER = [
    ("Failing in last run", "failed"),
    ("Flaky in last run", "flaky"),
    ("Skipped in last run", "skipped"),
    ("Automated, not in last run", "not_run"),
    ("Not automated", "not_automated"),
]


def parse_scenarios(path):
    text = path.read_text(encoding="utf-8")
    rows = OrderedDict()
    for m in ROW_RE.finditer(text):
        sid, prio, status, title = m.group(1), m.group(2), m.group(3).strip(), m.group(4).strip()
        rows[sid] = {
            "id": sid,
            "module": sid.rsplit("-", 1)[0],
            "priority": prio,
            "status": status,
            "title": title,
        }
    return rows


def parse_specs(spec_dir):
    """Return {id: [ {title, file, line} ]} for every test whose title starts with an ID."""
    found = {}
    files = sorted(spec_dir.rglob("*.spec.ts"))
    for f in files:
        text = f.read_text(encoding="utf-8")
        for m in SPEC_RE.finditer(text):
            title = m.group(2).strip()
            idm = ID_AT_START.match(title)
            if not idm:
                continue
            line = text.count("\n", 0, m.start()) + 1
            found.setdefault(idm.group(1), []).append(
                {"title": title, "file": str(f.relative_to(spec_dir.parent.parent)), "line": line}
            )
    return found, files


def load_report(path):
    """Return (meta, tests). Playwright embeds the report data as a base64 zip in the HTML."""
    text = path.read_text(encoding="utf-8", errors="replace")
    m = re.search(r"data:application/zip;base64,([A-Za-z0-9+/=]+)", text)
    if not m:
        raise ValueError(f"no embedded report data found in {path}")
    z = zipfile.ZipFile(io.BytesIO(base64.b64decode(m.group(1))))
    meta, tests = {}, []
    for name in z.namelist():
        if not name.endswith(".json"):
            continue
        data = json.loads(z.read(name))
        if name == "report.json":
            meta = {"startTime": data.get("startTime"), "stats": data.get("stats", {})}
            continue
        for t in data.get("tests", []):
            tests.append({
                "title": t.get("title", ""),
                "project": t.get("projectName", ""),
                "file": data.get("fileName", ""),
                "outcome": OUTCOME.get(t.get("outcome", ""), "skipped"),
            })
    return meta, tests


def aggregate_results(tests):
    """Collapse report rows to one status per scenario ID (worst outcome wins)."""
    by_id = {}
    for t in tests:
        idm = ID_AT_START.match(t["title"])
        if not idm:
            continue
        by_id.setdefault(idm.group(1), []).append(t["outcome"])
    result = {}
    for sid, outcomes in by_id.items():
        for state in WORST:
            if state in outcomes:
                result[sid] = state
                break
    return result


def classify(sid, scen, automated, run_status):
    if sid not in automated:
        return "not_automated", "Not automated"
    res = run_status.get(sid)
    if res is None:
        return "not_run", "Automated, not in last run"
    if res == "failed":
        return "failed", "Failing in last run"
    if res == "flaky":
        return "flaky", "Flaky in last run"
    if res == "skipped":
        return "skipped", "Skipped in last run"
    return "passed", "Passing"


def md_escape(s):
    return s.replace("|", "\\|")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--project", default="securebank")
    ap.add_argument("--title", default="SecureBank", help="name used in the report heading")
    ap.add_argument("--root", help="repo root (default: inferred from this script's location)")
    ap.add_argument("--scenarios", help="scenarios markdown (default: doc/<project>-test-scenarios.md)")
    ap.add_argument("--specs", help="spec directory (default: e2e/tests)")
    ap.add_argument("--report", help="Playwright HTML report (default: e2e/playwright-report/index.html)")
    ap.add_argument("--out-dir", help="output directory (default: doc)")
    args = ap.parse_args()

    root = Path(args.root).resolve() if args.root else Path(__file__).resolve().parents[4]
    scen_path = Path(args.scenarios) if args.scenarios else root / "doc" / f"{args.project}-test-scenarios.md"
    spec_dir = Path(args.specs) if args.specs else root / "e2e" / "tests"
    report_path = Path(args.report) if args.report else root / "e2e" / "playwright-report" / "index.html"
    out_dir = Path(args.out_dir) if args.out_dir else root / "doc"

    if not scen_path.exists():
        sys.exit(f"scenarios file not found: {scen_path} (run qa-scenarios first)")
    if not spec_dir.exists():
        sys.exit(f"spec directory not found: {spec_dir}")

    now = datetime.now()
    scenarios = parse_scenarios(scen_path)
    if not scenarios:
        sys.exit(f"no scenario rows found in {scen_path}")
    specs, spec_files = parse_specs(spec_dir)
    newest_spec = max((f.stat().st_mtime for f in spec_files), default=0)

    warnings = []
    meta, tests, report_time = {}, [], None
    if report_path.exists():
        try:
            meta, tests = load_report(report_path)
            if meta.get("startTime"):
                report_time = datetime.fromtimestamp(meta["startTime"] / 1000)
        except (ValueError, zipfile.BadZipFile, json.JSONDecodeError) as e:
            warnings.append(f"Could not read the HTML report ({e}). All automated tests are treated as not run.")
    else:
        warnings.append(f"No HTML report found at `{report_path}`. All automated tests are treated as not run.")

    run_status = aggregate_results(tests)
    if report_time and newest_spec and newest_spec > report_time.timestamp():
        warnings.append(
            "Spec files changed after the last report run "
            f"({datetime.fromtimestamp(newest_spec):%Y-%m-%d %H:%M}). Re-run the suite to refresh results."
        )
    if report_time and len(tests) < len(specs):
        warnings.append(
            f"The last report has {len(tests)} test entries, but {len(specs)} automated IDs exist. "
            "The run was partial or filtered."
        )

    # Classify every scenario.
    rows = []
    for sid, s in scenarios.items():
        key, label = classify(sid, s, specs, run_status)
        rows.append({**s, "key": key, "label": label, "automated": sid in specs,
                     "run": run_status.get(sid, "-")})

    orphans = [(sid, specs[sid]) for sid in specs if sid not in scenarios]
    automated_verify = [r for r in rows if r["automated"] and r["status"] == "Verify"]
    p1_gaps = [r for r in rows if r["priority"] == "P1" and r["key"] != "passed"]

    counts = Counter(r["key"] for r in rows)
    total = len(rows)
    passing = counts["passed"]

    # Module table.
    modules = OrderedDict()
    for r in rows:
        m = modules.setdefault(r["module"], Counter())
        m["scenarios"] += 1
        m["p1"] += r["priority"] == "P1"
        m["automated"] += r["automated"]
        m["passed"] += r["key"] == "passed"
        m["failing"] += r["key"] in ("failed", "flaky")
        m["skipped"] += r["key"] in ("skipped", "not_run")
        m["not_automated"] += r["key"] == "not_automated"

    # Output.
    stamp = now.strftime("%Y-%m-%d-%H%M")
    out_path = out_dir / f"{args.project}-coverage-gap-{stamp}.md"
    L = []
    L.append(f"# {args.title} - Coverage Gap Report")
    L.append("")
    L.append(f"- Generated: {now:%Y-%m-%d %H:%M} (local time)")
    try:
        rel = lambda p: p.relative_to(root)
    except ValueError:
        rel = lambda p: p
    L.append(f"- Scenarios: `{rel(scen_path)}`")
    L.append(f"- Automated tests: `{rel(spec_dir)}` ({len(spec_files)} spec files, {sum(len(v) for v in specs.values())} tests with IDs)")
    if report_path.exists() and report_time:
        L.append(f"- Test results: `{rel(report_path)}`, run started {report_time:%Y-%m-%d %H:%M}, "
                 f"{len(tests)} test entries")
    else:
        L.append(f"- Test results: none loaded (`{rel(report_path)}`)")
    L.append("")

    if warnings:
        L.append("> **Warnings**")
        for w in warnings:
            L.append(f"> - {w}")
        L.append("")

    L.append("## Summary")
    L.append("")
    L.append("| Metric | Count |")
    L.append("|---|---|")
    L.append(f"| Scenarios | {total} |")
    L.append(f"| Automated (a test title carries the scenario ID) | {sum(r['automated'] for r in rows)} |")
    L.append(f"| Passing in last run | {passing} |")
    L.append(f"| Failing in last run | {counts['failed']} |")
    L.append(f"| Flaky in last run | {counts['flaky']} |")
    L.append(f"| Skipped in last run | {counts['skipped']} |")
    L.append(f"| Automated, not in last run | {counts['not_run']} |")
    L.append(f"| Not automated | {counts['not_automated']} |")
    L.append(f"| Automated but expected result still `Verify` | {len(automated_verify)} |")
    L.append(f"| P1 scenarios without a passing test | {len(p1_gaps)} |")
    L.append(f"| Automated tests with no matching scenario ID | {len(orphans)} |")
    pct = (100 * passing / total) if total else 0
    L.append(f"| Coverage (passing / scenarios) | {passing}/{total} ({pct:.1f}%) |")
    L.append("")

    L.append("## Coverage by module")
    L.append("")
    L.append("| Module | Scenarios | P1 | Automated | Passing | Failing / flaky | Skipped / not run | Not automated | Coverage |")
    L.append("|---|---|---|---|---|---|---|---|---|")
    for mod, c in modules.items():
        cov = 100 * c["passed"] / c["scenarios"] if c["scenarios"] else 0
        L.append(f"| {mod} | {c['scenarios']} | {c['p1']} | {c['automated']} | {c['passed']} | "
                 f"{c['failing']} | {c['skipped']} | {c['not_automated']} | {cov:.0f}% |")
    L.append("")

    L.append("## Critical gaps (P1 without a passing test)")
    L.append("")
    if p1_gaps:
        L.append("| ID | Status | Gap | Title |")
        L.append("|---|---|---|---|")
        for r in p1_gaps:
            L.append(f"| {r['id']} | {r['status']} | {r['label']} | {md_escape(r['title'])} |")
    else:
        L.append("None.")
    L.append("")

    L.append("## Gaps by type")
    for heading, key in GAP_ORDER:
        group = [r for r in rows if r["key"] == key]
        L.append("")
        L.append(f"### {heading} ({len(group)})")
        L.append("")
        if not group:
            L.append("None.")
            continue
        L.append("| ID | Priority | Status | Title | Spec location |")
        L.append("|---|---|---|---|---|")
        for r in group:
            loc = ""
            if r["automated"]:
                s = specs[r["id"]][0]
                loc = f"`{s['file']}:{s['line']}`"
            L.append(f"| {r['id']} | {r['priority']} | {r['status']} | {md_escape(r['title'])} | {loc} |")
    L.append("")

    L.append("## Automated tests with no matching scenario")
    L.append("")
    if orphans:
        L.append("| ID | Spec location | Title |")
        L.append("|---|---|---|")
        for sid, entries in orphans:
            for e in entries:
                L.append(f"| {sid} | `{e['file']}:{e['line']}` | {md_escape(e['title'])} |")
        L.append("")
        L.append("These IDs do not exist in the scenarios file. Either add them to the scenarios or "
                 "rename the test titles to the scenario IDs.")
    else:
        L.append("None.")
    L.append("")

    L.append("## Recommended next steps")
    L.append("")
    steps = []
    if counts["not_automated"]:
        steps.append(f"Automate the {counts['not_automated']} scenarios marked *Not automated*, P1 first.")
    if counts["not_run"] or warnings:
        steps.append("Re-run the suite from `e2e/` (`npm test`) so the HTML report covers every automated test.")
    if counts["failed"] or counts["flaky"]:
        steps.append("Triage failing and flaky tests (use the healer skill for diagnosis).")
    if automated_verify:
        steps.append(f"Confirm the expected results for the {len(automated_verify)} automated scenarios still "
                     "marked `Verify` against observed app behavior.")
    if orphans:
        steps.append("Reconcile the orphan test IDs with the scenarios file.")
    if not steps:
        steps.append("No gaps found in the last run.")
    for i, s in enumerate(steps, 1):
        L.append(f"{i}. {s}")
    L.append("")

    out_dir.mkdir(parents=True, exist_ok=True)
    out_path.write_text("\n".join(L), encoding="utf-8")

    print(f"Wrote {out_path}")
    print(f"Scenarios {total} | automated {sum(r['automated'] for r in rows)} | passing {passing} | "
          f"failing {counts['failed']} | flaky {counts['flaky']} | skipped {counts['skipped']} | "
          f"not run {counts['not_run']} | not automated {counts['not_automated']} | orphans {len(orphans)}")
    for w in warnings:
        print(f"WARNING: {w}")


if __name__ == "__main__":
    main()
