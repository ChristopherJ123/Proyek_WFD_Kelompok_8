"""Smoke-test the approved, immutable QA package in a disposable Laravel runtime."""
import base64
import hashlib
import http.client
import json
import os
from pathlib import Path
import secrets
import socket
import sqlite3
import subprocess
import sys
import tempfile
import time
import zipfile

from candidate import require, safe_path

OUT = Path("reports/deployment")
CHECKS = [
    "Server PHP dan Laravel aktif",
    "Health endpoint /up",
    "Formulir login dan CSRF",
    "Explore menampilkan postingan uji",
    "Aset CSS dan JavaScript sesuai manifest",
    "Koneksi dan kueri melalui Laravel",
]


def unpack(folder, target, spec):
    metadata = json.loads((folder / "validation.json").read_text(encoding="utf-8"))
    require(all(metadata[k] == spec[k] for k in ("run", "attempt", "commit", "sha256"))
            and metadata["target"] == "QA ONLY" and metadata["validation"] == "PASS",
            "Identitas atau status kandidat tidak sesuai")
    package = folder / ("why-qa-" + spec["commit"] + ".zip")
    require(hashlib.sha256(package.read_bytes()).hexdigest() == spec["sha256"]
            and (folder / "SHA256SUMS").read_text().split() == [spec["sha256"], package.name],
            "Checksum paket berbeda")
    with zipfile.ZipFile(package) as archive:
        files = [i.filename for i in archive.infolist() if not i.is_dir()]
        require(len(files) == len(set(files)) == metadata["files"] and all(map(safe_path, files)),
                "Isi ZIP tidak sesuai")
        archive.extractall(target)
    return metadata


def seed(db, title):
    with sqlite3.connect(db) as conn:
        conn.executescript("""
            PRAGMA foreign_keys=ON;
            INSERT INTO roles(id,name) VALUES(1,'member');
            INSERT INTO genres(id,name) VALUES(1,'Education');
            INSERT INTO users(id,role_id,email,email_verified_at,username,password,birth_date)
            VALUES(1,1,'smoke@example.test',CURRENT_TIMESTAMP,'smoke','disabled','2000-01-01');
            INSERT INTO topics(id,owner_id,genre_id,name,description)
            VALUES(1,1,1,'Smoke','Temporary QA topic');
        """)
        conn.execute("""INSERT INTO posts(id,author_id,topic_id,title,description,created_at,updated_at)
                     VALUES(1,1,1,?,'Temporary QA post',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)""", (title,))
    conn.close()


def smoke(app, rows):
    php = ["php"]
    if "pdo_sqlite" not in subprocess.check_output(php + ["-m"], text=True).splitlines():
        php.extend(["-d", "extension=pdo_sqlite"])
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    address = f"127.0.0.1:{port}"
    db = app.parent / "smoke.sqlite"
    db.touch(exist_ok=False)
    env = {k: os.environ[k] for k in ("PATH", "SYSTEMROOT", "TEMP", "TMP", "HOME") if k in os.environ}
    env.update(APP_ENV="testing", APP_DEBUG="false", APP_URL="http://" + address,
               APP_KEY="base64:" + base64.b64encode(secrets.token_bytes(32)).decode(),
               DB_CONNECTION="sqlite", DB_DATABASE=str(db), DB_URL="", SESSION_DRIVER="file",
               CACHE_STORE="array", MAIL_MAILER="array", QUEUE_CONNECTION="sync")
    options = dict(cwd=app, env=env)
    subprocess.run(php + ["artisan", "migrate", "--force", "--no-interaction"], **options,
                   timeout=90, check=True)
    title = "QA smoke " + secrets.token_hex(6)
    seed(db, title)

    def get(path):
        conn = http.client.HTTPConnection("127.0.0.1", port, timeout=10)
        try:
            conn.request("GET", path)
            response = conn.getresponse()
            body = response.read()
            require(response.status == 200, f"GET {path} HTTP {response.status}")
            return body
        finally:
            conn.close()

    def ready():
        for _ in range(50):
            require(server.poll() is None, "Proses server berhenti")
            try:
                with socket.create_connection(("127.0.0.1", port), timeout=1):
                    break
            except OSError:
                time.sleep(0.1)
        else:
            raise TimeoutError("Server belum siap")
        version = subprocess.check_output(php + ["artisan", "--version"], **options, text=True, timeout=15)
        require("Laravel Framework" in version, "Laravel gagal dimuat")
        return version.strip()

    def health():
        require(b"Application up" in get("/up"), "Penanda kesehatan Laravel tidak ditemukan")
        return "HTTP 200 · Application up"

    def login():
        page = get("/login")
        for field in (b'<form', b'method="POST"', b'name="_token"', b'name="username-email"', b'name="password"'):
            require(field in page, "Elemen login hilang " + field.decode())
        return "HTTP 200 · POST, token, akun dan kata sandi"

    def explore():
        page = get("/explore").decode()
        require('id="posts"' in page and title in page.split('id="posts"', 1)[1].split("</ul>", 1)[0],
                "Postingan uji tidak muncul di daftar")
        return "HTTP 200 · judul dari SQLite terlihat"

    def assets():
        build = app / "public/build"
        manifest = json.loads((build / "manifest.json").read_text(encoding="utf-8"))
        page = get("/login").decode()
        for key in ("resources/css/app.css", "resources/js/app.js"):
            name = manifest[key]["file"]
            path = "/build/" + name
            require(path in page and (build / name).resolve().is_relative_to(build), "Referensi aset salah")
            content = get(path)
            require(content and content == (build / name).read_bytes(), "Isi aset berbeda")
        return "CSS dan JS cocok dengan berkas paket"

    def database():
        query = r"""
        require 'vendor/autoload.php';
        $app = require 'bootstrap/app.php';
        $app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
        $db = $app->make('db')->connection();
        if ($db->getDriverName() !== 'sqlite' || $db->getDatabaseName() !== getenv('DB_DATABASE')) exit(1);
        echo $db->table('posts')->where('id', 1)->value('title');
        """
        value = subprocess.check_output(php + ["-r", query], **options, timeout=15, text=True)
        require(value.strip() == title, "Kueri Laravel tidak cocok dengan fixture")
        return "Laravel membaca baris yang benar melalui SQLite"

    server = subprocess.Popen(php + ["-S", address, "-t", "public"], **options,
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for row, test in zip(rows, (ready, health, login, explore, assets, database), strict=True):
            try:
                row["detail"] = test()
                row["status"] = "PASS"
            except Exception as error:
                row.update(status="FAIL", detail=str(error))
            print(row["id"], row["status"], row["detail"])
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()
            server.wait()


def main():
    spec = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8"))
    rows = [dict(id=f"DEP-{i:02}", name=name, status="SKIP") for i, name in enumerate(CHECKS, 1)]
    report = dict(source=spec, checks=rows, verified=False, cleaned=False)
    try:
        with tempfile.TemporaryDirectory(prefix="why-qa-") as tmp:
            app = Path(tmp).resolve() / "app"
            metadata = unpack(Path(sys.argv[1]), app, spec)
            report.update(verified=True, production=metadata["production"], known=len(metadata["known"]))
            smoke(app, rows)
    except Exception as error:
        report["error"] = str(error)
        print("::error::", error)
    finally:
        report["cleaned"] = "tmp" in locals() and not Path(tmp).exists()
        passed = sum(r["status"] == "PASS" for r in rows)
        report["success"] = passed == 6 and report["cleaned"] and "error" not in report
        OUT.mkdir(parents=True, exist_ok=True)
        (OUT / "summary.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
        headline = f"{passed}/6 lulus · Paket terverifikasi {report['verified']} · Lingkungan dihapus {report['cleaned']}"
        lines = ["# Deployment QA sementara", "", headline, "", "Commit aplikasi " + spec["commit"],
                 "", "SHA-256 " + spec["sha256"], "", "| ID | Pemeriksaan | Hasil | Bukti |", "|---|---|---|---|"]
        for r in rows:
            lines.append(f"| {r['id']} | {r['name']} | {r['status']} | {r.get('detail','—')} |")
        if "error" in report:
            lines.extend(["", report["error"]])
        summary = "\n".join(lines) + "\n"
        (OUT / "summary.md").write_text(summary, encoding="utf-8")
        if os.getenv("GITHUB_STEP_SUMMARY"):
            with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as output:
                output.write(summary)
        print("::notice::" + headline)
    return int(not report["success"])


if __name__ == "__main__":
    sys.exit(main())
