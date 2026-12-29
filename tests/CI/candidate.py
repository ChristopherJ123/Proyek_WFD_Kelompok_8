"""Build a QA-only Laravel archive from committed sources and matching CI artifacts."""
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import subprocess
import tempfile
import zipfile


RUNTIME = ("bootstrap/cache", "storage/app/private", "storage/app/public",
           "storage/framework/cache/data", "storage/framework/sessions",
           "storage/framework/testing", "storage/framework/views", "storage/logs")
SOURCES = ("app/", "config/", "database/migrations/", "resources/views/", "routes/", "public/")
FILES = {"artisan", "composer.json", "composer.lock", "bootstrap/app.php", "bootstrap/providers.php"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def safe_path(name):
    path = PurePosixPath(name)
    return (not path.is_absolute() and not {"..", ".git", "node_modules", ".github"} & set(path.parts)
            and not any(part.startswith(".env") for part in path.parts)
            and "\\" not in name and ":" not in name
            and not name.lower().endswith((".sqlite", ".sqlite3", ".log", ".pem", ".key"))
            and not name.startswith(("tests/", "reports/", "storage/", "bootstrap/cache/", "public/storage/"))
            and name not in {"public/hot", "auth.json"})


def check_gate(gate, sha, attempt):
    require(gate["run"] == f"-{sha}-{attempt}", "Gate berasal dari eksekusi berbeda")
    require(gate["regression"] == "PASS" and gate["build"] and not gate["problems"]
            and not gate["review"], "Evaluasi regresi atau build belum lulus")
    counts = gate["tests"].values()
    require(sum(c.get("failed", 0) for c in counts) == len(gate["known"])
            and not any(c.get("error_or_skipped", 0) for c in counts),
            "Ada kegagalan di luar baseline")


def stage(folder, sha, frontend):
    # Read committed sources only. Never copy a developer's .env, vendor or storage.
    source = folder.parent / "sources.zip"
    subprocess.run(["git", "archive", "--format=zip", "-o", str(source), sha,
                    "--", *SOURCES, *sorted(FILES)], cwd=Path(__file__).resolve().parents[2], check=True)
    with zipfile.ZipFile(source) as archive:
        for item in archive.infolist():
            if item.is_dir():
                continue
            require(safe_path(item.filename) and (item.filename.startswith(SOURCES) or item.filename in FILES),
                    "Berkas sumber tidak diizinkan: " + item.filename)
            archive.extract(item, folder)
    for directory in RUNTIME:
        (folder / directory).mkdir(parents=True, exist_ok=True)
    shutil.copytree(frontend, folder / "public/build")
    composer = shutil.which("composer")
    require(composer, "Composer tidak tersedia")
    subprocess.run([composer, "install", "--no-dev", "--prefer-dist", "--no-scripts",
                    "--no-plugins", "--no-interaction", "--no-progress", "--optimize-autoloader"],
                   cwd=folder, check=True)


def validate(package, target):
    with zipfile.ZipFile(package) as archive:
        members = [i.filename for i in archive.infolist() if not i.is_dir()]
        require(len(set(members)) == len(members) and all(safe_path(n) for n in members),
                "Berkas terlarang atau duplikat dalam ZIP")
        require(FILES.union({"vendor/autoload.php", "public/index.php", "routes/web.php",
                             "public/build/manifest.json"}) <= set(members), "Isi ZIP tidak lengkap")
        require(archive.testzip() is None, "Arsip rusak")
        archive.extractall(target)
    require(all((target / d).is_dir() for d in RUNTIME), "Direktori runtime tidak lengkap")
    installed = json.loads((target / "vendor/composer/installed.json").read_text(encoding="utf-8"))
    lock = json.loads((target / "composer.lock").read_text(encoding="utf-8"))
    def versions(packages):
        return {p["name"]: p["version"] for p in packages}
    require(not installed["dev"] and versions(installed["packages"]) == versions(lock["packages"]),
            "Dependensi produksi berbeda dari composer.lock")
    build = target / "public/build"
    manifest = json.loads((build / "manifest.json").read_text(encoding="utf-8"))
    for key in ("resources/css/app.css", "resources/js/app.js"):
        require(key in manifest, "Entri Vite hilang: " + key)
    for entry in manifest.values():
        for file in [entry["file"], *entry.get("css", []), *entry.get("assets", [])]:
            asset = (build / file).resolve()
            require(asset.is_relative_to(build) and asset.is_file() and asset.stat().st_size,
                    "Aset tidak valid: " + file)
    env = dict(os.environ, APP_ENV="testing", APP_DEBUG="false", DB_CONNECTION="sqlite",
               DB_DATABASE=":memory:", DB_URL="", SESSION_DRIVER="array", CACHE_STORE="array")
    boot = subprocess.check_output(["php", "artisan", "--version"], cwd=target, env=env, text=True)
    require("Laravel Framework" in boot, "Laravel gagal dimuat")
    return {"files": len(members), "packages": len(installed["packages"]), "laravel": boot.strip()}


def main():
    sha = os.environ["GITHUB_SHA"]
    attempt = os.environ["GITHUB_RUN_ATTEMPT"]
    require(re.fullmatch("[a-f0-9]{40}", sha) and attempt.isdigit(), "Identitas eksekusi tidak valid")
    gate = json.loads(Path("evidence/gates/summary.json").read_text(encoding="utf-8"))
    check_gate(gate, sha, attempt)
    output = Path("reports/delivery")
    output.mkdir(parents=True, exist_ok=True)
    filename = f"why-qa-{sha}.zip"
    with tempfile.TemporaryDirectory() as temp:
        work = Path(temp).resolve()
        app = work / "app"
        stage(app, sha, Path("evidence/frontend"))
        package = work / filename
        with zipfile.ZipFile(package, "w", zipfile.ZIP_DEFLATED) as archive:
            for directory in RUNTIME:
                archive.writestr(directory + "/", b"")
            for file in sorted(app.rglob("*")):
                require(not file.is_symlink(), "Paket tidak boleh berisi symlink")
                if file.is_file():
                    archive.write(file, file.relative_to(app).as_posix())
        result = validate(package, work / "validation")
        digest = hashlib.sha256(package.read_bytes()).hexdigest()
        shutil.copyfile(package, output / filename)
    result.update(commit=sha, attempt=attempt, run=os.environ["GITHUB_RUN_ID"],
                  sha256=digest, validation="PASS", target="QA ONLY", known=gate["known"],
                  lint=gate["lint"], production=gate["release"])
    (output / "validation.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    (output / "SHA256SUMS").write_text(f"{digest}  {filename}\n", encoding="ascii")
    summary = (f"Validasi QA PASS · {result['files']} berkas · {result['packages']} dependensi · "
               f"{len(gate['known'])} kegagalan dikenal · Produksi {gate['release']}")
    print("::notice::" + summary)
    print("::notice::SHA-256 " + digest)
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as f:
        print("digest=" + digest, file=f)
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
        print(f"### Kandidat khusus QA\n\n{summary}\n\n`{filename}`\n\nSHA-256 `{digest}`", file=f)


if __name__ == "__main__":
    main()
