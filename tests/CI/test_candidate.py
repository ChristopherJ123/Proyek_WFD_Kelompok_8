"""Negative checks for the QA delivery policy."""
from pathlib import Path
import tempfile
import unittest
import zipfile

from candidate import check_gate, safe_path, validate


class CandidateTests(unittest.TestCase):
    def setUp(self):
        self.gate = dict(run="-abc-2", regression="PASS", build=True, problems=[], review=[],
                         tests={"example": {"failed": 1}}, known=["DEF-001"], release="BLOCKED")

    def test_known_defect_can_be_inspected_without_production_release(self):
        check_gate(self.gate, "abc", "2")
        self.assertEqual(self.gate["release"], "BLOCKED")

    def test_reject_other_commit_or_attempt(self):
        for sha, attempt in [("xyz", "2"), ("abc", "1")]:
            with self.assertRaises(ValueError):
                check_gate(self.gate, sha, attempt)

    def test_reject_regression_review_and_incomplete_evidence(self):
        for change in [dict(regression="FAIL"), dict(regression="REVIEW"), dict(build=False),
                       dict(known=[]), dict(tests={"example": {"error_or_skipped": 1}})]:
            with self.subTest(change=change), self.assertRaises(ValueError):
                check_gate(self.gate | change, "abc", "2")

    def test_exclude_runtime_secrets_and_local_files(self):
        for name in [".env", ".env.production", "database/db.sqlite", "public/storage/user.jpg",
                     "storage/logs/laravel.log", "bootstrap/cache/config.php", "auth.json",
                     "tests/UI/specs/example.ts", "node_modules/foo", ".git/config", "../escape"]:
            with self.subTest(name=name):
                self.assertFalse(safe_path(name))

    def test_reject_incomplete_zip(self):
        with tempfile.TemporaryDirectory() as tmp:
            package = Path(tmp) / "bad.zip"
            with zipfile.ZipFile(package, "w") as archive:
                archive.writestr("artisan", "sample")
            with self.assertRaisesRegex(ValueError, "tidak lengkap"):
                validate(package, Path(tmp) / "extract")


if __name__ == "__main__":
    unittest.main()
