"""Publish observed JUnit results without suppressing the test runner's exit status."""
import html
import os
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

root = Path(sys.argv[1])
files = sorted((root / "junit").glob("*.xml")) if (root / "junit").is_dir() else [root / "junit.xml"]
cases = [case for file in files for case in ET.parse(file).iter("testcase")]
if not cases:
    sys.exit("Tidak ada kasus dalam laporan JUnit")

failed = [case for case in cases if case.find("failure") is not None or case.find("error") is not None]
skipped = sum(case.find("skipped") is not None for case in cases)
passed = len(cases) - len(failed) - skipped
lines = [f"{len(cases)} kasus, {passed} lulus, {len(failed)} gagal, {skipped} dilewati"]
if root.name == "combined":
    metrics = ET.parse(root / "clover.xml").find("project/metrics")
    lines.append(f"Cakupan service {metrics.attrib['coveredstatements']}/{metrics.attrib['statements']} baris")

for line in lines + [case.get("name", "") for case in failed]:
    safe = line.replace("%", "%25").replace("\r", "%0D").replace("\n", "%0A")
    print(f"::notice::{safe}")

with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as summary:
    print("### Hasil pengujian\n", *lines, sep="\n\n", file=summary)
    for case in failed:
        print("- <code>" + html.escape(case.get("name", "")) + "</code>", file=summary)
