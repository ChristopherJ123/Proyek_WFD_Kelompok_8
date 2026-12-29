"""Compare a single CI attempt against the reviewed STQA inventory."""
from collections import Counter
import html
import json
import os
from pathlib import Path
import sys
import xml.etree.ElementTree as ET


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def compare_tests(result, suite, cases, expected, signatures):
    counts = Counter()
    seen = set()
    for case in cases:
        key = case.attrib["classname"] + " :: " + case.attrib["name"]
        message = suite + " / " + key
        if key in seen:
            result["problems"].append("Duplikat " + message)
        seen.add(key)
        failure = case.find("failure")
        if case.find("error") is not None or case.find("skipped") is not None:
            counts["error_or_skipped"] += 1
            result["problems"].append("Error atau dilewati " + message)
        elif failure is not None:
            counts["failed"] += 1
            assertion = " ".join((failure.get("message", "") + " " + (failure.text or "")).split())
            signature = signatures.get(key)
            if (signature and key in expected and len(case.findall("failure")) == 1
                    and all(part in assertion for part in signature["contains"])):
                result["known"].append(signature["id"] + " / " + message)
            else:
                result["problems"].append("Kegagalan baru atau berubah " + message)
        else:
            counts["passed"] += 1
            if key in signatures:
                result["review"].append("Defect kini lulus " + message)
    for key in sorted(set(expected) - seen):
        result["problems"].append("Kasus hilang " + suite + " / " + key)
    for key in sorted(seen - set(expected)):
        result["review"].append("Kasus tambahan " + suite + " / " + key)
    result["tests"][suite] = dict(counts)


def compare_lint(result, checks, expected):
    if Counter(c["name"] for c in checks) != Counter(expected.keys()):
        result["problems"].append("Daftar pemeriksaan lint berubah")
    for c in checks:
        name = c["name"]
        issues = c["issues"]
        result["lint"][name] = {"status": c["status"], "entries": len(issues)}
        if c["status"] != ("FAIL" if issues else "PASS"):
            result["problems"].append("Pemeriksaan lint tidak lengkap " + name)
        actual = []
        for issue in issues:
            if isinstance(issue, str):
                actual.append(issue)
            elif "rules" in issue:
                actual.extend(issue["file"] + " :: " + rule for rule in issue["rules"])
            else:
                actual.append(" :: ".join(issue[k] for k in ("file", "rule", "message")))
        previous = Counter(expected.get(name, []))
        for new in (Counter(actual) - previous).elements():
            result["problems"].append("Lint baru " + name + " / " + new)
        for gone in (previous - Counter(actual)).elements():
            result["review"].append("Lint hilang " + name + " / " + gone)


def evaluate(root, suffix, baseline):
    result = {"baseline": baseline["source"], "run": suffix, "tests": {}, "lint": {},
              "known": [], "review": [], "problems": [], "coverage": None, "build": False}

    def artifact(name):
        return root / (name + suffix)

    for suite, expected in baseline["cases"].items():
        folder = artifact(suite)
        try:
            files = sorted((folder / "junit").glob("*.xml")) if suite == "behat" else [folder / "junit.xml"]
            cases = [t for file in files for t in ET.parse(file).iter("testcase")]
            compare_tests(result, suite, cases, expected, baseline["failures"])
        except (OSError, KeyError, ET.ParseError) as error:
            result["problems"].append(f"{suite} / {error}")

    try:
        compare_lint(result, read(artifact("lint") / "summary.json")["checks"], baseline["lint"])
    except (OSError, KeyError, ValueError, TypeError) as error:
        result["problems"].append(f"Lint / {error}")

    try:
        metrics = ET.parse(artifact("pest-coverage") / "clover.xml").find("project/metrics")
        if metrics is None:
            raise ValueError("Metrik Clover tidak tersedia")
        lines, covered, files = (int(metrics.attrib[k]) for k in ("statements", "coveredstatements", "files"))
        result["coverage"] = f"{covered}/{lines} baris, {files} berkas"
        if lines < 97 or files < 8 or covered != lines:
            result["problems"].append("Cakupan service turun")
    except (OSError, KeyError, ValueError, ET.ParseError) as error:
        result["problems"].append(f"Clover / {error}")

    try:
        folder = artifact("frontend").resolve()
        manifest = read(folder / "manifest.json")
        for key in ("resources/js/app.js", "resources/css/app.css"):
            file = (folder / manifest[key]["file"]).resolve()
            if not file.is_relative_to(folder) or not file.is_file() or not file.stat().st_size:
                raise ValueError("Aset tidak valid " + key)
        result["build"] = True
    except (OSError, KeyError, ValueError, TypeError) as error:
        result["problems"].append(f"Build / {error}")

    result["regression"] = "FAIL" if result["problems"] else "REVIEW" if result["review"] else "PASS"
    result["release"] = "BLOCKED" if (result["regression"] != "PASS" or result["known"]
        or any(c["status"] != "PASS" for c in result["lint"].values())) else "READY"
    return result


def publish(result, out):
    out.mkdir(parents=True, exist_ok=True)
    (out / "summary.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    failed = sum(c.get("failed", 0) for c in result["tests"].values())
    passed = sum(c.get("passed", 0) for c in result["tests"].values())
    headline = (f"Regresi {result['regression']} | Rilis {result['release']} | "
                f"{passed} lulus, {failed} gagal, {len(result['known'])} sesuai baseline | "
                f"{len(result['problems'])} masalah, {len(result['review'])} perlu ditinjau")
    lines = ["# STQA · Quality Gates", "", headline, "",
             "Cakupan " + str(result["coverage"]), "", "Build " + ("PASS" if result["build"] else "FAIL"),
             "", "| Suite | Lulus | Gagal | Error atau dilewati |", "|---|---:|---:|---:|"]
    for suite, c in result["tests"].items():
        lines.append(f"| {suite} | {c.get('passed',0)} | {c.get('failed',0)} | {c.get('error_or_skipped',0)} |")
    lines += ["", "## Lint", ""]
    for name, c in result["lint"].items():
        lines.append(f"- {html.escape(name)} · {c['status']} · {c['entries']} entri")
    for key, title in [("known","Kegagalan yang dikenal"), ("problems","Masalah"), ("review","Perlu ditinjau")]:
        lines.extend(["", "## " + title, ""])
        lines.extend("- <code>" + html.escape(item) + "</code>" for item in result[key])
    body = "\n".join(lines) + "\n"
    (out / "summary.md").write_text(body, encoding="utf-8")
    if os.getenv("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as summary:
            summary.write(body)
    print("::notice::" + headline)
    for item in (result["problems"] + result["review"])[:8]:
        print("::warning::" + item[:240].replace("%","%25").replace("\n","%0A").replace("\r","%0D"))


if __name__ == "__main__":
    baseline = read(Path(__file__).with_name("baseline.json"))
    result = evaluate(Path(sys.argv[1]), sys.argv[2], baseline)
    publish(result, Path("reports/ci"))
    sys.exit(0 if result["regression"] == "PASS" else 1)
