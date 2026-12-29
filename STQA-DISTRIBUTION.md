# Panduan kerja tim STQA · Forum WHY?

**Mulai dari sini.** Pilih peran bersama tim, buka branch pribadi di editor, lalu salin satu prompt di bawah. Lampirkan file ini ke percakapan AI jika belum ada di branch kamu. Detail teknis di bagian akhir bisa dibaca saat dibutuhkan.

| Pilih sesuai materi demo | Tugas | Kapan mulai |
|---|---|---|
| [Anggota 1](#anggota-1-untuk-pengujian-fungsional) · Bab 2–4 | Menguji logika aplikasi dan integrasi | Pertama, setelah koordinator menyiapkan aturan laporan |
| [Anggota 2](#anggota-2-untuk-pengujian-kinerja) · Bab 6–7 | Mengukur kinerja dengan k6 | Setelah hasil anggota 1 masuk ke `stqa-final` |
| [Anggota 3](#anggota-3-untuk-browser-dan-cicd) · Bab 11, 9 dan 10 | Menguji browser, lalu menyiapkan GitHub Actions | Browser bersamaan dengan anggota 2. CI/CD setelah kedua bagian selesai digabung |

**Branch pribadi** mengikuti nama kamu, yaitu `stqa-christopher`, `stqa-gaby` atau `stqa-michelle`. Nomor anggota mengikuti materi yang kalian pilih. Semua perubahan dikumpulkan melalui *pull request* (PR), yaitu permintaan untuk meninjau dan menggabungkan pekerjaan ke `stqa-final`. Branch ini sudah tersedia. Gunakan `stqa-1` sebagai referensi.

## Prompt AI siap salin

Ganti `stqa-<nama>` dengan nama branch lengkap, misalnya `stqa-gaby`. Salin seluruh isi kotak untuk peranmu. Jika masih menunggu anggota lain, kamu bisa meminta AI memeriksa alat yang diperlukan dan menjelaskan contoh kode terlebih dahulu.

### Anggota 1 untuk pengujian fungsional

```text
Saya anggota 1. Saya bekerja di branch stqa-<nama>.
Baca STQA-DISTRIBUTION.md. Periksa branch dan perubahan lokal, lalu jalankan git fetch origin.
Gunakan stqa-1 pada commit e06bc5d sebagai acuan. Baca STQA.md, MILESTONES.md dan DEMO.md
dari commit itu dengan git show. Jelaskan rencana singkat sebelum mulai.

Kerjakan Bab 2–4 untuk PR A setelah aturan laporan tersedia di stqa-final.
- Ikuti M1–5, audit defect 2090c6a, M7–9, M6, lalu baca pemetaan 0dbaeff.
- Uji perilaku controller sebelum dan sesudah memindahkan logika ke service.
- Sertakan repository, factory, test doubles, patching, coverage, Behat dan file Composer.
- Pastikan SQLite :memory: aktif sebelum tes HTTP. Jalankan Pest dan Behat.
- Jelaskan hasil coverage, DEF-001 dan DEF-002. Sebutkan factory M4 yang dibutuhkan tim.

Sinkronkan branch saya dengan origin/stqa-final sesuai urutan PR dalam panduan.
Jika prasyarat belum tersedia, lanjutkan hanya persiapan yang bisa dilakukan.
Gunakan peta commit di lampiran. Pertahankan perilaku aplikasi dan semua kegagalan tes.
Jangan menimpa pekerjaan lokal. Serahkan dokumen bersama dan reports/.gitignore ke koordinator.
Jelaskan dan uji tiap tahap. Buat commit lokal per milestone dengan SHA sumber dan uraian
kontribusi saya. Siapkan ringkasan PR ke stqa-final. Jangan push tanpa izin.
```

### Anggota 2 untuk pengujian kinerja

```text
Saya anggota 2. Saya bekerja di branch stqa-<nama>.
Baca STQA-DISTRIBUTION.md. Periksa branch dan perubahan lokal, lalu jalankan git fetch origin.
Gunakan stqa-1 pada commit e06bc5d sebagai acuan. Baca STQA.md, MILESTONES.md dan DEMO.md
dari commit itu dengan git show. Jelaskan rencana singkat sebelum mulai.

Kerjakan Bab 6–7 untuk PR B. Pastikan PR A sudah digabung dan factory M4 tersedia.
- Batasi perubahan pada tests/Performance, M16–22.
- Periksa MySQL khusus tes, port, k6 dan PHP workers. Mulai dengan smoke test.
- Ikuti bagian Verifikasi per anggota. Periksa transaksi langsung di database.
- Jelaskan Little’s Law dan bandingkan satu dengan dua proses k6.
- Laporkan hasil 25 skenario, kondisi mesin dan ambang yang terlewati.
  Bedakan hasil baru, hasil historis dan skenario yang belum dijalankan.

Sinkronkan branch saya dengan origin/stqa-final sesuai urutan PR dalam panduan.
Jika prasyarat belum tersedia, lanjutkan hanya persiapan yang bisa dilakukan.
Gunakan peta commit di lampiran. Pertahankan perilaku aplikasi dan semua kegagalan tes.
Jangan menimpa pekerjaan lokal. Serahkan dokumen bersama dan reports/.gitignore ke koordinator.
Jelaskan dan uji tiap tahap. Buat commit lokal per milestone dengan SHA sumber dan uraian
kontribusi saya. Siapkan ringkasan PR ke stqa-final. Jangan push tanpa izin.
```

### Anggota 3 untuk browser dan CI/CD

```text
Saya anggota 3. Saya bekerja di branch stqa-<nama>.
Baca STQA-DISTRIBUTION.md. Periksa branch dan perubahan lokal, lalu jalankan git fetch origin.
Gunakan stqa-1 pada commit e06bc5d sebagai acuan. Baca STQA.md, MILESTONES.md dan DEMO.md
dari commit itu dengan git show. Jelaskan rencana singkat sebelum mulai.

Kerjakan Bab 11, 9 dan 10 dalam dua PR terpisah.
- Setelah PR A digabung, gunakan factory M4 untuk PR C di tests/UI, M10–15.
  Jalankan typecheck dan 81 tes Chromium. Jelaskan DEF-003 sampai DEF-006.
- Setelah PR B dan C digabung, sinkronkan lagi lalu mulai PR D di tests/CI
  dan .github/workflows, M23–28. Sertakan kedua commit M25.
- Ikuti bagian Penyesuaian GitHub Actions. Arahkan workflow ke stqa-final
  dalam commit terpisah. Periksa lint tanpa auto-fix, build, gate dan packaging.
- Setelah merge dan persetujuan manusia, periksa SHA paket baru, artifact,
  enam smoke test dan pembersihan lingkungan. Jangan menyetujui paket sendiri.

Sinkronkan branch saya dengan origin/stqa-final sesuai urutan PR dalam panduan.
Jika prasyarat belum tersedia, lanjutkan hanya persiapan yang bisa dilakukan.
Gunakan peta commit di lampiran. Pertahankan perilaku aplikasi dan semua kegagalan tes.
Jangan menimpa pekerjaan lokal. Serahkan dokumen bersama dan reports/.gitignore ke koordinator.
Jelaskan dan uji tiap tahap. Buat commit lokal per milestone dengan SHA sumber dan uraian
kontribusi saya. Siapkan ringkasan PR ke stqa-final. Jangan push tanpa izin.
```

## Urutan kerja tim

Pilih seorang koordinator dari ketiga anggota. Koordinator menyiapkan aturan laporan, menggabungkan PR dan menyatukan dokumentasi. Minta anggota lain meninjau PR milik koordinator.

1. **Koordinator menyiapkan `stqa-final`.** Tambahkan `reports/.gitignore` agar laporan lokal tidak ikut terkirim ke GitHub. [Lihat perintah Git](#perintah-git).
2. **Anggota 1 mengajukan PR A.** Bagian ini menyediakan *factory*, yaitu pembuat data uji yang dipakai oleh k6 dan Playwright. Setelah PR digabung, kabari kedua anggota lain.
3. **Anggota 2 dan 3 mengambil hasil PR A.** Anggota 2 mengajukan PR B untuk k6. Anggota 3 mengajukan PR C untuk Playwright. Keduanya bisa bekerja bersamaan tanpa menyalin ulang factory.
4. **Anggota 3 mengajukan PR D.** Ambil hasil PR B dan C dari `stqa-final` dahulu. Pipeline memerlukan tes PHP, Behat dan Playwright. Pengujian k6 tetap berjalan terpisah.
5. **Koordinator menyelesaikan dokumentasi.** Gabungkan catatan tim ke STQA.md, MILESTONES.md dan DEMO.md melalui PR dokumentasi. Sertakan panduan ini. Pilih commit akhir untuk QA dan pastikan paket yang disetujui berasal dari commit tersebut.

### Sebelum mengirim PR

- [ ] Periksa perubahan. Hanya file untuk tugasmu yang boleh masuk ke commit.
- [ ] Jelaskan bagian yang diambil dari referensi dan pekerjaan yang kamu lakukan sendiri.
- [ ] Cantumkan perintah, jumlah tes lulus dan gagal, serta tes yang belum dijalankan. Jika hasil berbeda, sertakan bukti dan jelaskan perbedaannya.
- [ ] Setelah siap, kirim branch pribadi ke GitHub. Pilih **base** `stqa-final` dan **compare** branch pribadi. Minta satu rekan meninjau.
- [ ] Koordinator menggunakan **Create a merge commit** agar riwayat tiap anggota tetap tersedia.

## Panduan teknis

Bagian berikut dipakai saat menjalankan perintah atau memeriksa hasil. **M** berarti milestone. **SHA** adalah kode yang menunjuk versi tertentu di Git, misalnya `e06bc5d`.

### Perintah Git

Gunakan PowerShell di folder utama proyek. Jalankan satu blok setiap kali. Pastikan working tree bersih, remote benar dan branch tujuan sesuai. Jika SHA anggota sudah bergerak, periksa commit tambahan dan pertahankan pekerjaan tersebut. Jangan reset, force-push atau merge seluruh `stqa-1`.

```powershell
git fetch origin
git status -sb
git ls-remote --heads origin
git log --reverse --oneline ec2e5d8..e06bc5d
git diff --stat ec2e5d8 e06bc5d
```

Jika Git melaporkan konflik atau gagal berpindah branch, berhenti dan periksa penyebabnya sebelum melanjutkan.

Koordinator menjalankan blok berikut **sekali** jika aturan laporan belum tersedia dan tim menyetujui publikasi.

```powershell
git switch stqa-final
git merge --ff-only origin/stqa-final
git restore --source=e06bc5d -- reports/.gitignore
git add -- reports/.gitignore
git commit -m "Siapkan direktori laporan bersama dari stqa-1@e06bc5d"
git push origin stqa-final
```

Setiap anggota mengganti nilai variabel dengan branch pribadinya. Ulangi sinkronisasi sebelum tiap PR sesuai urutan di atas.

```powershell
$cabang = 'stqa-<nama>'
git fetch origin
git switch $cabang
git merge --ff-only origin/$cabang
git merge origin/stqa-final
git log --oneline origin/stqa-final..HEAD
```

## Verifikasi per anggota

Baca panduan instalasi dan isolasi dengan `git show e06bc5d:STQA.md` sebelum dokumen gabungan tersedia. Jalankan `composer install` dengan dependensi dev, serta `npm ci` dan `npm run build` dari akar sesuai kebutuhan. Jangan memperbarui lockfile untuk mengatasi perbedaan mesin tanpa meninjau diff.

### Anggota 1

Jalankan dahulu blok **Isolasi basis data untuk Pest dan Behat** dari STQA.md di PowerShell yang sama. Pastikan koneksi SQLite `:memory:` dan variabel `$phpOptions` aktif sebelum tes HTTP. Hentikan jika masih mengarah ke database pengembangan.

```powershell
./tests/coverage-services.ps1
php @phpOptions vendor/bin/pest tests/Feature/TestDoubles tests/Unit/TestDoubles tests/Feature/Characterization tests/Unit/Services tests/Feature/Patching --compact
php @phpOptions vendor/bin/behat --config tests/BDD/behat.php --strict --tags '@defect' --format pretty
php tests/BDD/report.php
```

Acuan Pest **126/129**. DEF-001 gagal di HTTP, DEF-002 di HTTP dan unit. Behat **35/37**, satu kegagalan per defect. Periksa identitas admin yang kosong dan pelaporan komentar. Cakupan 63 unit service sudah termasuk dalam Pest.

### Anggota 2

Gunakan sesi PowerShell baru, MySQL khusus pengujian, k6, Nginx dan PHP FastCGI sesuai STQA.md. Pastikan nama database dan port terisolasi sebelum seed. Jalankan satu per satu dan simpan laporan tiap tahap.

```powershell
./tests/Performance/run.ps1 -SmokeOnly
./tests/Performance/run.ps1
./tests/Performance/run.ps1 -MultiWorker
./tests/Performance/run.ps1 -Volume small -RefreshStats
./tests/Performance/run.ps1 -Volume medium -RefreshStats
./tests/Performance/run.ps1 -Volume large -RefreshStats
./tests/Performance/run.ps1 -Transactions
./tests/Performance/run.ps1 -Capacity
./tests/Performance/run.ps1 -Endurance
./tests/Performance/run.ps1 -LittleLaw
./tests/Performance/run.ps1 -Scaling
```

Acuan **25 skenario**. Periksa konsistensi transaksi, p95, throughput dan ambang. Stress dan spike pernah gagal karena latensi, termasuk kegagalan pada PERF-24/25 untuk pengujian scaling. Dua proses k6 berjalan pada satu komputer. Pisahkan pengukuran baru dari data historis dan jangan menuntut angka identik.

### Anggota 3

Untuk PR C, jalankan empat perintah pertama. Untuk PR D, lanjutkan setelah sinkronisasi dan periksa CI di GitHub.

```powershell
npm --prefix tests/UI ci
npm --prefix tests/UI exec -- playwright install chromium
npm --prefix tests/UI run typecheck
npm --prefix tests/UI test
npm --prefix tests/CI ci
npm --prefix tests/CI run lint
python tests/CI/test_gate.py
python tests/CI/test_candidate.py
```

Acuan Playwright **77/81**. Periksa UI-NAV-08, UI-POST-03, UI-DM-08 dan UI-NOTIF-07 (DEF-003 sampai DEF-006). Smoke deployment historis **6/6**. Verifikasi ulang DEP-01–06 dan pembersihan environment untuk paket baru.

### Pemeriksaan koordinator

```powershell
git fetch origin
git diff --stat e06bc5d origin/stqa-final
git diff --exit-code e06bc5d origin/stqa-final -- app composer.json composer.lock tests reports/.gitignore
git diff e06bc5d origin/stqa-final -- .github/workflows
```

- Targetkan diff kosong untuk implementasi yang digunakan ulang persis. Tinjau setiap perbedaan lain dan catat alasannya, terutama workflow serta dokumentasi. Periksa file di luar lingkup lewat diff penuh.
- Cocokkan **238 lulus dan 9 gagal dari 247 tes fungsional**, mewakili enam defect. Periksa identitas setiap kegagalan, termasuk perbedaan dari baseline lint. Jangan menandai kegagalan baru sebagai defect lama. Total unik **278** mencakup tambahan 25 skenario k6 dan 6 smoke deployment.
- Perbarui STQA.md, MILESTONES.md dan DEMO.md dengan nama presenter, branch, SHA, URL run, hasil aktual dan batasan. Tandai hasil lama sebagai historis. Jangan commit kredensial, database, dependensi lokal atau laporan mentah. Catat bagian yang belum dijalankan.

## Penyesuaian GitHub Actions untuk PR D

- Di `.github/workflows/ci.yml`, arahkan filter push dan base pull request ke `stqa-final`. Sesuaikan ketiga pemeriksaan `github.ref` untuk packaging, approval dan deployment. Pertahankan syarat event push agar PR tidak merilis paket. `lint.yml` versi akhir dipanggil lewat `workflow_call`.
- Di `.github/workflows/deploy-qa.yml`, arahkan pemeriksaan ref dan validasi `head_branch` run sumber ke final. **Untuk final, gunakan hanya `workflow_call` dari CI setelah approval**. Lepas pemicu push mandiri beserta blok paths dan tolak digest kosong. Ini mencegah pengujian ulang paket lama saat workflow pertama kali masuk. Pertahankan pemeriksaan SHA, run, attempt, asal workflow dan checksum. Jangan mengubah workflow di branch acuan.
- `tests/CI/approved.json` menunjuk paket historis `4895458` dari M27. Simpan hanya sebagai referensi historis. Alur baru harus memakai identitas run dan digest dari job persetujuan final. Jangan menyalin persetujuan lama. Periksa izin deployment branch pada environment GitHub `stqa-qa` dan reviewer wajib bersama pengelola repo. Jangan melonggarkan proteksi.
- Periksa `git grep -n stqa-1 -- .github/workflows tests/CI`, jalankan actionlint dan tes Python. Setelah merge, verifikasi workflow push pada SHA final, bandingkan baseline, minta persetujuan manusia untuk kandidat tersebut, lalu periksa artifact dan Summary. Jika gate memblokir, dokumentasikan penyebabnya. Jangan memaksa hasil hijau.

## Lampiran untuk AI dan koordinator

Audit memakai `git ls-remote --heads origin`, `git merge-base`, `git log --reverse`, daftar file per commit dan perbandingan isi file akhir. Ini potret saat panduan dibuat. Periksa ulang remote sebelum mulai.

| Referensi | SHA saat audit |
|---|---|
| `master`, `stqa-christopher`, `stqa-gaby`, `stqa-michelle` | `ec2e5d86633c53a8132ab8221392a0351142fadf` |
| `stqa-1` (acuan tetap) | `e06bc5d1e89313a7c49683673811e110476e6507` |
| `stqa-final` | `ec2e5d86633c53a8132ab8221392a0351142fadf` saat diperiksa ulang |

Ada **34 commit tanpa merge** setelah titik awal WFD, dengan **158 file** berbeda (148 baru dan 10 berubah). Sepuluh file lama adalah delapan controller serta `composer.json` dan `composer.lock`. Tidak ada perubahan pada `.gitignore` utama atau lockfile npm utama. Behat ditambahkan melalui Composer pada M7. M2 juga memuat alat coverage M1. M6 dikerjakan setelah M9. Audit defect dan perbaikan Linux M25 wajib ikut meskipun bukan milestone baru.

### Cara memakai peta commit

Baca setiap baris sesuai urutan riwayat dalam lingkup peran. Tinjau patch dengan `git show <SHA> -- <path>`. Untuk memakai ulang file persis dari milestone, ambil **hanya path baris itu pada SHA tersebut**. Jangan mengambil seluruh folder dari versi akhir untuk setiap milestone. Jangan menimpa edit lokal yang belum ditinjau.

Contoh M10 untuk anggota 3 setelah A masuk. Folder UI pertama kali muncul di M10 sehingga seluruh folder dapat diambil pada SHA itu.

```powershell
git show --stat e42cf6b
git restore --source=e42cf6b -- tests/UI
git add -- tests/UI
git diff --cached --stat
git diff --cached --check
# Jalankan pengujian M10 dan periksa hasilnya sebelum commit.
git commit -m "M10: siapkan Playwright dan verifikasi autentikasi" -m "Diadaptasi dari stqa-1@e42cf6b"
```

Untuk commit yang seluruh isinya sesuai lingkup, `git cherry-pick -x <SHA>` mempertahankan author awal. Banyak commit juga menyentuh dokumen bersama sehingga pemilihan path lebih praktis. Catat sumber, perubahan sendiri, perintah dan hasil nyata pada PR. Jangan mengubah identitas author atau tanggal untuk menciptakan riwayat kontribusi semu. Setelah diperiksa dan diizinkan, jalankan `git push origin $cabang` dan pilih base PR `stqa-final`.

## Inventaris lengkap per commit

Setiap baris mencantumkan semua file yang disentuh, termasuk revisi berulang. Awalan direktori diikuti nama file relatif di dalamnya. **Kolom bersama** ditangani koordinator saja. Masing-masing anggota mengirim catatan hasil untuk bagian dokumennya di PR.

### A · Anggota 1

| Tahap | SHA | File implementasi | Bersama |
|---|---|---|---|
| M1 | `f370d8e` | `app/Http/Controllers/` `DirectMessageController.php`, `PostController.php`, `TopicController.php`<br>`app/Services/` `ConversationService.php`, `TopicFollowService.php`, `VoteService.php`<br>`tests/Feature/Characterization/` `CommunityInteractionTest.php`<br>`tests/Unit/Services/` `ConversationServiceTest.php`, `TopicFollowServiceTest.php`, `VoteServiceTest.php` | — |
| M2 | `02a0743` | `app/Http/Controllers/` `NotificationController.php`, `TopicBanController.php`<br>`app/Repositories/` `TopicBanRepository.php`<br>`app/Services/` `NotificationService.php`, `TopicBanService.php`<br>`tests/Feature/Characterization/` `CommunityInteractionTest.php`, `ModerationNotificationTest.php`, `communityFixture.php`<br>`tests/Unit/Services/` `NotificationServiceTest.php`, `TopicBanServiceTest.php`<br>`tests/` `coverage-milestone1.ps1`, `coverage-milestone2.ps1`, `milestone1.xml`, `milestone2.xml` | `reports/.gitignore` |
| M3 | `dc48a23` | `app/Http/Controllers/` `AdminController.php`, `PostCommentController.php`, `ReportController.php`<br>`app/Services/` `AdminService.php`, `AnswerService.php`, `ReportService.php`<br>`tests/Feature/Characterization/` `ReportAnswerAdminTest.php`<br>`tests/Unit/Services/` `AdminServiceTest.php`, `AnswerServiceTest.php`, `ReportServiceTest.php`<br>`tests/` `coverage-milestone3.ps1`, `coverage-services.ps1`, `coverage-services.xml`, `milestone3.xml` | `STQA.md`, `reports/.gitignore` |
| M4 | `6919a3e` | `tests/Doubles/Fakes/` `InMemoryTopicBanRepository.php`<br>`tests/Factories/` `DirectMessageFactory.php`, `GenreFactory.php`, `PostCommentFactory.php`, `PostFactory.php`, `TopicBlockedUserFactory.php`, `TopicFactory.php`, `UserFactory.php`, `UserVoteFactory.php`, `roles.php`<br>`tests/Feature/TestDoubles/` `FactoryTest.php`, `StorageFakeTest.php`<br>`tests/Unit/TestDoubles/` `InMemoryRepositoryTest.php` | `STQA.md` |
| M5 | `7e3d46c` | `tests/Feature/Patching/` `ContainerPatchingTest.php`, `FacadePatchingTest.php` | `STQA.md` |
| Audit | `2090c6a` | `tests/Feature/Characterization/` `ModerationNotificationTest.php`, `ReportAnswerAdminTest.php`<br>`tests/Unit/Services/` `ReportServiceTest.php` | `STQA.md` |
| M7 | `dbd3cb8` | `composer.json`, `composer.lock`<br>`tests/BDD/` `LaravelEnvironment.php`, `VotingContext.php`, `behat.php`<br>`tests/BDD/features/` `voting.feature` | `STQA.md` |
| M8 | `ea82f71` | `tests/BDD/` `AdminContext.php`, `AnswerContext.php`, `AuthenticationContext.php`, `FeatureContext.php`, `NotificationContext.php`, `ReportContext.php`, `TopicContext.php`, `VotingContext.php`, `behat.php`<br>`tests/BDD/features/` `accepted_answer.feature`, `administration.feature`, `authentication.feature`, `notifications.feature`, `reporting.feature`, `topic_ban.feature`, `topic_follow.feature` | `STQA.md` |
| M9 | `9102ff4` | `tests/BDD/` `report-view.php`, `report.php` | `STQA.md`, `reports/.gitignore` |
| M6 | `bf8d9a1` | `tests/Unit/TestDoubles/Advanced/` `DummyTest.php`, `MockExceptionTest.php`, `SpyTest.php`, `StubTest.php` | `STQA.md` |
| Pemetaan | `0dbaeff` | — | `STQA.md` |

### C · Anggota 3

| Tahap | SHA | File implementasi | Bersama |
|---|---|---|---|
| M10 | `e42cf6b` | `tests/UI/` `.gitignore`, `package-lock.json`, `package.json`, `playwright.config.ts`, `tsconfig.json`<br>`tests/UI/fixtures/` `auth.ts`<br>`tests/UI/pages/` `auth.ts`<br>`tests/UI/specs/` `authentication.spec.ts`<br>`tests/UI/support/` `server.php` | `STQA.md`, `reports/.gitignore` |
| M11 | `acbbd8f` | `tests/UI/fixtures/` `discovery.ts`<br>`tests/UI/pages/` `discovery.ts`<br>`tests/UI/specs/` `discovery.spec.ts`<br>`tests/UI/support/` `discovery.php`, `server.php` | `STQA.md` |
| M12 | `bbd783f` | `tests/UI/pages/` `post.ts`, `topic.ts`<br>`tests/UI/specs/` `posts.spec.ts`, `topics.spec.ts` | `STQA.md` |
| M13 | `d24bb07` | `tests/UI/pages/` `discussion.ts`<br>`tests/UI/specs/` `interactions.spec.ts`<br>`tests/UI/support/` `discovery.php` | `MILESTONES.md`, `STQA.md` |
| M14 | `6725b92` | `tests/UI/pages/` `moderation.ts`<br>`tests/UI/specs/` `moderation.spec.ts`<br>`tests/UI/support/` `moderation.php`, `server.php` | `MILESTONES.md`, `STQA.md` |
| M15 | `ba5b06d` | `tests/UI/pages/` `messaging.ts`<br>`tests/UI/specs/` `messaging.spec.ts`<br>`tests/UI/support/` `messaging.php`, `server.php` | `MILESTONES.md`, `STQA.md` |

### B · Anggota 2

| Tahap | SHA | File implementasi | Bersama |
|---|---|---|---|
| M16 | `2df0a3e` | `tests/Performance/` `.gitignore`, `install-k6.ps1`, `report.cjs`, `run.ps1`, `scenario.js`, `seed.php`, `server.php` | `MILESTONES.md`, `STQA.md`, `reports/.gitignore` |
| M17 | `c1c6e6d` | `tests/Performance/` `compare.cjs`, `load-report.cjs`, `load.js`, `load.ps1`, `nginx.conf`, `report.cjs`, `run.ps1`, `server.php`, `volume.php` | `MILESTONES.md`, `STQA.md` |
| M18 | `e0c8ed1` | `tests/Performance/` `run.ps1`, `server.php`, `transaction-report.cjs`, `transactions-seed.php`, `transactions.js`, `transactions.ps1`, `verify.php` | `MILESTONES.md`, `STQA.md` |
| M19 | `f4edc30` | `tests/Performance/` `capacity-report.cjs`, `capacity.js`, `capacity.json`, `capacity.ps1`, `run.ps1`, `volume.php` | `MILESTONES.md`, `STQA.md` |
| M20 | `edb7bd5` | `tests/Performance/` `capacity-report.cjs`, `capacity.js`, `capacity.ps1`, `endurance-report.cjs`, `endurance.json`, `mixed-metrics.cjs`, `performance-history.json`, `performance-html.cjs`, `run.ps1` | `MILESTONES.md`, `STQA.md` |
| M21 | `25426a3` | `tests/Performance/` `capacity.js`, `capacity.ps1`, `little-report.cjs`, `little.json`, `run.ps1` | `MILESTONES.md`, `STQA.md` |
| M22 | `ea4fcbb` | `tests/Performance/` `capacity.js`, `endurance-report.cjs`, `final-report.cjs`, `little-report.cjs`, `performance-html.cjs`, `run.ps1`, `scaling-html.cjs`, `scaling-report.cjs`, `scaling.json`, `scaling.ps1` | `MILESTONES.md`, `STQA.md` |

### Dokumentasi demo

| Tahap | SHA | File implementasi | Bersama |
|---|---|---|---|
| Demo-k6 | `7f9972e` | — | `STQA.md` |
| Demo | `1fa18db` | — | `DEMO.md`, `STQA.md` |

### D · Anggota 3

| Tahap | SHA | File implementasi | Bersama |
|---|---|---|---|
| M23 | `d2c28c9` | `tests/CI/` `.gitignore`, `eslint.config.cjs`, `lint-html.cjs`, `lint.cjs`, `package-lock.json`, `package.json` | `MILESTONES.md`, `STQA.md`, `reports/.gitignore` |
| M24 | `240e5ae` | `.github/workflows/` `lint.yml`<br>`tests/CI/` `.gitignore`, `lint.cjs` | `MILESTONES.md`, `STQA.md` |
| M25a | `7e4698f` | `.github/workflows/` `ci.yml`<br>`tests/CI/` `summarize.py` | `MILESTONES.md`, `STQA.md` |
| M25b | `f1f260e` | `.github/workflows/` `ci.yml` | `MILESTONES.md`, `STQA.md` |
| M26 | `493a327` | `.github/workflows/` `ci.yml`, `lint.yml`<br>`tests/CI/` `.gitignore`, `baseline.json`, `gate.py`, `test_gate.py` | `MILESTONES.md`, `STQA.md`, `reports/.gitignore` |
| M27 | `4895458` | `.github/workflows/` `ci.yml`<br>`tests/CI/` `candidate.py`, `test_candidate.py` | `MILESTONES.md`, `STQA.md`, `reports/.gitignore` |
| M28 | `a1cb0fe` | `.github/workflows/` `ci.yml`, `deploy-qa.yml`<br>`tests/CI/` `approved.json`, `deploy.py` | `DEMO.md`, `MILESTONES.md`, `STQA.md`, `reports/.gitignore` |

### Pembagian presenter

| Tahap | SHA | File implementasi | Bersama |
|---|---|---|---|
| Demo-tim | `e06bc5d` | — | `DEMO.md` |
