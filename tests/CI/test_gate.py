"""Exercise gate decisions using disposable reports, never application fixtures."""
import json
from pathlib import Path
import tempfile
import unittest
import xml.etree.ElementTree as ET

from gate import evaluate


class GateTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.baseline = {
            "source": "fixture",
            "cases": {"pest-coverage": ["Service :: known", "Service :: normal"]},
            "failures": {"Service :: known": {"id": "DEF-X", "contains": ["wrong result"]}},
            "lint": {"Lint": ["existing"]},
        }
        self.xml = ET.fromstring('<testsuite><testcase classname="Service" name="known">'
                                 '<failure>wrong result</failure></testcase>'
                                 '<testcase classname="Service" name="normal"/></testsuite>')
        self.write("pest-coverage/clover.xml", '<coverage><project><metrics files="8" statements="97" '
                   'coveredstatements="97"/></project></coverage>')
        self.write("lint/summary.json", json.dumps({"checks": [
            {"name": "Lint", "status": "FAIL", "issues": ["existing"]}]}))
        self.write("frontend/manifest.json", json.dumps({
            "resources/js/app.js": {"file": "app.js"}, "resources/css/app.css": {"file": "app.css"}}))
        self.write("frontend/app.js", "js")
        self.write("frontend/app.css", "css")

    def write(self, name, text):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")

    def decide(self):
        self.write("pest-coverage/junit.xml", ET.tostring(self.xml, encoding="unicode"))
        return evaluate(self.root, "", self.baseline)

    def test_known_failure_still_blocks_release(self):
        result = self.decide()
        self.assertEqual(result["regression"], "PASS")
        self.assertEqual(result["release"], "BLOCKED")
        self.assertEqual(result["tests"]["pest-coverage"]["failed"], 1)

    def test_changed_assertion(self):
        self.xml[0][0].text = "unrelated error"
        self.assertEqual(self.decide()["regression"], "FAIL")

    def test_unexpected_pass(self):
        self.xml[0].remove(self.xml[0][0])
        self.assertEqual(self.decide()["regression"], "REVIEW")

    def test_missing_case(self):
        self.xml.remove(self.xml[1])
        self.assertEqual(self.decide()["regression"], "FAIL")

    def test_duplicate_case(self):
        self.xml.append(self.xml[1])
        self.assertEqual(self.decide()["regression"], "FAIL")

    def test_new_failure_skip_or_error(self):
        for tag in ["failure", "skipped", "error"]:
            with self.subTest(tag=tag):
                node = ET.SubElement(self.xml[1], tag)
                self.assertEqual(self.decide()["regression"], "FAIL")
                self.xml[1].remove(node)

    def test_missing_artifact(self):
        (self.root / "frontend/app.js").unlink()
        self.assertEqual(self.decide()["regression"], "FAIL")

    def test_lower_coverage(self):
        self.write("pest-coverage/clover.xml", '<coverage><project><metrics files="8" statements="97" '
                   'coveredstatements="96"/></project></coverage>')
        self.assertEqual(self.decide()["regression"], "FAIL")

    def test_changed_lint_same_count(self):
        self.write("lint/summary.json", json.dumps({"checks": [
            {"name": "Lint", "status": "FAIL", "issues": ["new"]}]}))
        self.assertEqual(self.decide()["regression"], "FAIL")


if __name__ == "__main__":
    unittest.main()
