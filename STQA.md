# Panduan demo STQA — Forum WHY?

WHY? adalah forum diskusi berbasis Laravel 12. Pengguna bisa mengikuti topik, memberi suara, mengirim pesan, dan melaporkan konten. Milestone 1–28 mencakup aturan bisnis, integrasi, pengalaman pengguna di browser, kinerja HTTP hingga 50 pengguna virtual, pemeriksaan kualitas kode, integrasi berkelanjutan penyiapan paket QA dan deployment sementara.

[Alur demo](#alur-demo) · [Demo Bab 2, 3, 4 dan 11](#demo-bab-2-3-4-dan-11) · [Demo Bab 6 dan 7](#demo-bab-6-dan-7) · [Peta modul](#peta-modul) · [Pengukuran awal](#milestone-16) · [Little’s Law](#milestone-21) · [Uji beban dan volume](#milestone-17) · [Transaksi](#milestone-18) · [Kapasitas](#milestone-19) · [Ketahanan dan laporan akhir](#milestone-20) · [Distribusi beban](#milestone-22) · [Linting Bab 9](#milestone-23) · [GitHub Actions](#milestone-24) · [CI Bab 10](#milestone-25) · [Quality Gates](#milestone-26) · [Continuous Delivery](#milestone-27) · [Deployment QA](#milestone-28) · [Temuan](#temuan) · [Persiapan](#persiapan) · [Perintah pengujian](#perintah-pengujian) · [Catatan milestone](MILESTONES.md)

| Alat | Cakupan | Total | Lulus | Gagal | Bukti |
|---|---|---:|---:|---:|---|
| Pest | Unit, isolasi, dan regresi HTTP | 129 | 126 | 3 | [Hasil regresi](reports/combined/regression.xml) |
| Behat | Integrasi dengan BDD | 37 | 35 | 2 | [Laporan BDD](reports/bdd/index.html) |
| Playwright | Antarmuka web di Chromium | 81 | 77 | 4 | [Laporan browser](reports/playwright/html/index.html) |
| **Total pengujian fungsional** | **Milestone 1–15** | **247** | **238** | **9** | **6 defect** |

Angka di atas merangkum eksekusi terakhir yang dicatat untuk masing-masing alat. Setiap baris dataset atau contoh skenario dihitung satu kali. Tes bawaan Laravel tidak disertakan. **Sembilan pengujian gagal karena enam defect** yang muncul di beberapa tingkat pengujian. Lihat [rincian temuan](#temuan) untuk menelusuri hubungan tersebut.

**Kinerja HTTP dihitung terpisah.** Ada 278 kasus dan skenario unik, terdiri dari 247 tes fungsional, 25 skenario k6 dan [6 smoke test deployment](#milestone-28). Buka [laporan akhir PERF-01–25](reports/performance/final.html) dan [laporan Little’s Law PERF-19–21](reports/performance/little.html). Pada empat worker, [baseline](reports/performance/baseline-workers.html) lulus pada 8 dari 9 pengukuran. Seluruh 72 kombinasi [beban dan volume](#pengaruh-persiapan-data) lulus setelah statistik tabel diperbarui. Kelima [skenario transaksi](#milestone-18) lulus, termasuk verifikasi MySQL. Pada [uji kapasitas](#milestone-19), stress dan lonjakan gagal karena latensi.

## Alur demo

Saran durasi sekitar 8 menit. Selesaikan [persiapan](#persiapan) sebelum presentasi dan buka laporan lokal di tiga tab. Jika waktu terbatas, jalankan satu contoh secara langsung dan gunakan laporan untuk contoh lainnya.

| Waktu | Yang ditampilkan | Poin yang dijelaskan |
|---|---|---|
| 1 menit | [VoteServiceTest](tests/Unit/Services/VoteServiceTest.php) dan [VoteService](app/Services/VoteService.php) | Apa yang terjadi jika pengguna menekan upvote dua kali? Tunjukkan ekspektasi pemanggilan `delete()`. |
| 1 menit | [Fake repository](tests/Doubles/Fakes/InMemoryTopicBanRepository.php) dan [tesnya](tests/Unit/TestDoubles/InMemoryRepositoryTest.php) | Tunjukkan bagaimana pemblokiran pertama memengaruhi percobaan kedua tanpa menyentuh basis data. |
| 2 menit | [Skenario voting](tests/BDD/features/voting.feature) dan [langkah PHP](tests/BDD/VotingContext.php) | Ikuti satu contoh dari kondisi awal, permintaan HTTP, sampai pemeriksaan hasil di basis data. |
| 2 menit | [Laporan Playwright](reports/playwright/html/index.html), cari `UI-NAV-08` | Putar rekaman atau buka tangkapan layar. Tunjukkan perubahan pilihan Date menjadi Best di halaman kedua. |
| 1 menit | [Laporan cakupan](reports/combined/html/index.html) dan DEF-002 | Jelaskan bagaimana seluruh baris service bisa dijalankan walaupun hasil suatu keputusan masih salah. |

Untuk satu menit terakhir, buka [laporan akhir](reports/performance/final.html). Tunjukkan bahwa semua respons PERF-25 valid meskipun p95 baca mencapai 5,2 detik. Jika fokus presentasi adalah performance testing, gunakan [alur khusus Bab 6 dan 7](#demo-bab-6-dan-7).

Untuk contoh langsung, jalankan dari direktori utama proyek setelah instalasi.

```powershell
php vendor/bin/pest tests/Unit/Services/VoteServiceTest.php
```

## Demo Bab 2, 3, 4 dan 11

**Durasi sekitar 15 menit** jika laporan sudah tersedia. Untuk versi singkat, ikuti [alur demo umum](#alur-demo). Awali dengan pertanyaan “Bagaimana semua baris service bisa tercakup jika masih ada tes yang gagal?” Ikuti DEF-002 dari aturan bisnis hingga data yang tersimpan. Akhiri dengan empat masalah yang terlihat langsung oleh pengguna browser.

### Persiapan demo fungsional

1. Ikuti [persiapan proyek](#persiapan) dari direktori utama. Buka [cakupan service](reports/combined/html/index.html), [laporan Behat](reports/bdd/index.html) dan [laporan Playwright](reports/playwright/html/index.html). Jika berkas lokal belum tersedia, gunakan [perintah pengujian lengkap](#perintah-pengujian) sebelum presentasi.
2. **Terminal A untuk Pest dan Behat.** Jalankan seluruh blok [isolasi basis data](#isolasi-basis-data-untuk-pest-dan-behat) terlebih dahulu. Blok itu menyiapkan SQLite di memori dan variabel `$phpOptions`. Tes HTTP dapat membangun ulang tabel. Jangan lanjut jika koneksi masih mengarah ke basis data pengembangan.
3. **Terminal B untuk Playwright.** Gunakan sesi PowerShell baru dan pastikan port 8791 kosong. Simpan bukti yang ingin dipertahankan sebelum menjalankan tes terpilih karena Playwright mengganti laporan sebelumnya. Saat waktu terbatas, gunakan rekaman dari laporan lengkap.

### Menit 0–4 · Bab 2 · Unit testing dan cakupan

1. Buka [VoteServiceTest.php](tests/Unit/Services/VoteServiceTest.php) berdampingan dengan [VoteService.php](app/Services/VoteService.php). Cari dataset `remove upvote`. Dua nilai `true` berarti pengguna sudah memberi upvote dan menekan tombol yang sama lagi.
2. Tunjukkan *Arrange–Act–Assert*. Siapkan pengguna, postingan dan relasi suara sebagai fixture. Panggil `toggle()`. Periksa ekspektasi `delete()` tepat sekali serta hasil `expect(...)->toBe(...)`. Bandingkan dengan `change to downvote` yang memanggil `updateOrCreate()`.
3. Jalankan kedua perintah di Terminal A. Perintah pertama memperlihatkan contoh lulus. Perintah kedua menampilkan seluruh hasil unit.

```powershell
php @phpOptions vendor/bin/pest tests/Unit/Services/VoteServiceTest.php
php @phpOptions vendor/bin/pest tests/Unit/Services
```

**Hasil tercatat** untuk voting adalah 10/10 lulus. Dari 63 tes unit, 62 lulus. Buka [ReportServiceTest.php](tests/Unit/Services/ReportServiceTest.php) dan [ReportService.php](app/Services/ReportService.php). Cari `DEF-002` dan dataset `route comment not yet reported`. ID komentar di URL adalah 9, sedangkan isi permintaan menunjuk 10. Tes mengharapkan `false`, tetapi `reportComment()` mengembalikan `true`. Hanya satu variasi dataset ini yang gagal.

**Jawaban untuk pembuka.** Di [laporan Xdebug](reports/combined/html/index.html), tunjukkan 97/97 baris pada delapan service. Cakupan 100% menunjukkan seluruh baris yang diukur pernah dijalankan. Assertion menguji apakah hasilnya benar. Untuk membuat ulang laporan, jalankan `./tests/coverage-services.ps1`. DEF-002 tetap membuat kode keluar 1 setelah laporan ditulis.

### Menit 4–7 · Bab 3 · Test doubles dan isolasi

| Buka di editor | Yang ditunjukkan dan cara membacanya |
|---|---|
| [UserFactory](tests/Factories/UserFactory.php) dan [FactoryTest](tests/Feature/TestDoubles/FactoryTest.php) | Factory menyiapkan data. Bandingkan objek utama dari `make()` dengan baris yang disimpan oleh `create()`. |
| [StorageFakeTest](tests/Feature/TestDoubles/StorageFakeTest.php), [fake repository](tests/Doubles/Fakes/InMemoryTopicBanRepository.php) dan [tesnya](tests/Unit/TestDoubles/InMemoryRepositoryTest.php) | `Storage::fake('public')` mengisolasi berkas unggahan. Repository menyimpan status blokir di memori. Folder `Doubles/Fakes` menyediakan implementasi pendukung, sedangkan `Unit/TestDoubles` dan `Feature/TestDoubles` berisi tes yang dijalankan Pest. |
| [FacadePatchingTest](tests/Feature/Patching/FacadePatchingTest.php) dan [ContainerPatchingTest](tests/Feature/Patching/ContainerPatchingTest.php) | Tunjukkan penggantian autentikasi dan `$this->instance(...)`. Saat repository tiruan menyatakan pengguna sudah diblokir, HTTP 400 adalah hasil yang benar. Tes lulus jika `create()` tidak dipanggil dan tabel tetap kosong. |
| [SpyTest](tests/Unit/TestDoubles/Advanced/SpyTest.php) dan [MockExceptionTest](tests/Unit/TestDoubles/Advanced/MockExceptionTest.php) | Bandingkan `shouldHaveReceived()` setelah operasi dengan ekspektasi mock yang diatur sebelum operasi. Untuk dummy dan stub, lihat [contoh teknik isolasi](#bab-3--test-doubles-dan-isolasi). |

```powershell
# Terminal A
php @phpOptions vendor/bin/pest tests/Feature/TestDoubles tests/Unit/TestDoubles tests/Feature/Patching --compact
```

**Hasil tercatat** sebanyak 42/42 lulus. Pada contoh pertama `SpyTest`, `isModerator()` mengembalikan `false`. Spy memeriksa apakah service mengirim `admin_id` ke repository. Pada DEF-001, admin juga moderator dan tes memeriksa identitas yang benar-benar tersimpan. Perbedaan kondisi dan titik pemeriksaan ini menjelaskan mengapa spy dapat lulus sementara tes HTTP gagal.

### Menit 7–11 · Bab 4 · Integrasi dengan Behat

1. Buka [behat.php](tests/BDD/behat.php) dan [LaravelEnvironment.php](tests/BDD/LaravelEnvironment.php). Tunjukkan bagaimana suite memilih konteks dan lingkungan menyiapkan Laravel serta SQLite tanpa browser.
2. Sejajarkan [voting.feature](tests/BDD/features/voting.feature) dengan [VotingContext.php](tests/BDD/VotingContext.php) dan [FeatureContext.php](tests/BDD/FeatureContext.php). Pilih satu baris `Examples`. Ikuti `Given` untuk kondisi suara awal, `When` untuk permintaan, lalu `Then` untuk jumlah suara dan data tersimpan.
3. Jalankan suite voting, dua tes HTTP pembanding, lalu kedua skenario bertanda `@defect`. Jalankan setiap baris secara terpisah agar keluaran kegagalan mudah dibaca.

```powershell
# Terminal A
php @phpOptions vendor/bin/behat --config tests/BDD/behat.php --strict --suite voting --format pretty
php @phpOptions vendor/bin/pest tests/Feature/Characterization --filter 'DEF-001|DEF-002'
php @phpOptions vendor/bin/behat --config tests/BDD/behat.php --strict --tags '@defect' --format pretty
```

**Hasil tercatat** untuk voting adalah 10/10 lulus. Perintah kedua memilih dua tes Pest yang gagal dan perintah ketiga memilih dua skenario Behat yang gagal. Pada [laporan lengkap Behat](reports/bdd/index.html), 35 dari 37 skenario lulus. Buka langkah pertama yang gagal di tiap skenario.

| Defect dan berkas | Bukti yang perlu dijelaskan |
|---|---|
| DEF-001 · [HTTP](tests/Feature/Characterization/ModerationNotificationTest.php) · [Gherkin](tests/BDD/features/topic_ban.feature) · [langkah PHP](tests/BDD/TopicContext.php) | Pemblokiran oleh admin yang juga moderator mendapat HTTP 200. Pemeriksaan berikutnya gagal karena `admin_id` dan `moderator_id` kosong. Identitas admin seharusnya tersimpan. |
| DEF-002 · [HTTP](tests/Feature/Characterization/ReportAnswerAdminTest.php) · [Gherkin](tests/BDD/features/reporting.feature) · [langkah PHP](tests/BDD/ReportContext.php) | Hubungkan dengan Bab 2. Setelah komentar 10 dilaporkan, permintaan berikutnya mengirim ID berbeda. Sistem seharusnya menolak dan mempertahankan satu laporan. Aktualnya HTTP 200 dan dua laporan tersimpan. |

### Menit 11–15 · Bab 11 · Modern Browser Automation

Buka [playwright.config.ts](tests/UI/playwright.config.ts). Tunjukkan Chromium, satu worker, server lokal dan penyimpanan bukti saat gagal. Bandingkan [interactions.spec.ts](tests/UI/specs/interactions.spec.ts) dengan [Page Object diskusi](tests/UI/pages/discussion.ts). Pada `UI-ANSWER-03`, spesifikasi memilih jawaban kedua. Metode `accept()` mengeklik tombol, memuat ulang halaman, dan memastikan hanya satu tanda jawaban tersisa pada komentar yang dipilih.

```powershell
# Terminal B, satu contoh lulus dan empat kasus defect dalam satu laporan
npm --prefix tests/UI test -- --grep "UI-ANSWER-03|UI-NAV-08|UI-POST-03|UI-DM-08|UI-NOTIF-07"

# Setelah demo, buat kembali laporan lengkap 81 tes
npm --prefix tests/UI test
```

Pada [laporan Playwright](reports/playwright/html/index.html), cari ID kasus dan buka rekaman langkah atau tangkapan layar. Pilihan demo di atas mencakup satu contoh lulus dan empat kegagalan yang tercatat. Hasil lengkap sebelumnya adalah 77 lulus dari 81 tes.

| Kasus dan file | Langkah yang ditunjukkan | Ekspektasi dan hasil aktual |
|---|---|---|
| DEF-003 · [UI-NAV-08](tests/UI/specs/discovery.spec.ts) | Pilih Date di Explore, lalu Next. | Date seharusnya bertahan. Label kembali ke Best. Tes berhenti pada label sebelum memeriksa daftar postingan. |
| DEF-004 · [UI-POST-03](tests/UI/specs/posts.spec.ts) | Isi judul dan biarkan isi postingan kosong. | Label menyebut isi opsional, tetapi validasi mewajibkannya. Konfirmasi kebutuhan produk sebelum memutuskan apakah label atau aturan yang keliru. |
| DEF-005 · [UI-DM-08](tests/UI/specs/messaging.spec.ts) | Masuk sebagai inbox, lalu pilih writer dari daftar percakapan. | Riwayat seharusnya terbuka. Tautan berisi ID numerik dan menghasilkan HTTP 404 karena pencarian memakai username. |
| DEF-006 · [UI-NOTIF-07](tests/UI/specs/messaging.spec.ts) | Buka notifikasi artist setelah Bob memilih jawabannya. | Notifikasi seharusnya menyebut Bob sebagai pemilih. Yang tampil justru artist, penulis komentar. |

**Penutup demo.** Ada 9 kegagalan dari 247 pengujian fungsional. DEF-001 muncul di HTTP dan BDD. DEF-002 muncul di unit, HTTP dan BDD. Empat kasus browser masing-masing menunjukkan satu defect lain. Jadi ada **6 defect unik**. Jika hasil lokal berbeda, cocokkan nama tes, dataset dan assertion dengan [tabel temuan](#temuan). Kode keluar 1 saja belum membuktikan bahwa penyebabnya sama.

## Peta modul

| Materi | Milestone | Lokasi tes | Jumlah |
|---|---|---|---:|
| Bab 2 · Unit Testing | 1–3 | [Unit/Services](tests/Unit/Services/) | 63 |
| Bab 3 · Test Doubles dan Isolasi | 4–6 | [Unit/TestDoubles](tests/Unit/TestDoubles/), [Feature/TestDoubles](tests/Feature/TestDoubles/), [Feature/Patching](tests/Feature/Patching/) | 42 |
| Bab 4 · Integrasi dengan BDD | 7–9 | [BDD/features](tests/BDD/features/) | 37 |
| Bab 11 · Modern Browser Automation | 10–15 | [UI/specs](tests/UI/specs/) | 81 |
| Bab 6 · Performance Testing Fundamentals | 16 dan 21 | [Smoke dan baseline](tests/Performance/scenario.js), [Little’s Law](tests/Performance/little.json) | 6 |
| Bab 7 · Advanced Performance Testing | 17–20 dan 22 | [Beban dan volume](tests/Performance/load.js), [transaksi](tests/Performance/transactions.js), [kapasitas](tests/Performance/capacity.js), [ketahanan](tests/Performance/endurance.json) dan [distribusi beban](tests/Performance/scaling.json) | 19 |
| Bab 9 · DevOps Fundamentals | 23–24 | [Lint lokal](tests/CI/lint.cjs) dan [GitHub Actions](.github/workflows/lint.yml) | Terpisah |
| Bab 10 · Continuous Integration | 25–26 | [STQA CI](.github/workflows/ci.yml) dan [ringkasan JUnit](tests/CI/summarize.py) | Menjalankan ulang 247 tes |
| Bab 10 · Continuous Delivery | 27 | [Paket kandidat QA](tests/CI/candidate.py) dan persetujuan manual | Terpisah |
| Bab 10 · Deployment QA sementara | 28 | [Smoke test setelah deployment](tests/CI/deploy.py) | 6 |
| Pendukung refaktorisasi · Regresi HTTP | 1–3 | [Feature/Characterization](tests/Feature/Characterization/) | 24 |

### Cara membaca direktori

```text
tests/
├── CI/              Runner lint lokal, konfigurasi ESLint dan pembuat laporan
├── Unit/            Tes PHP yang berjalan tanpa server dan basis data
├── Feature/         Tes yang memerlukan lingkungan Laravel
├── Factories/       Pembuat data uji dan peran pengguna
├── Doubles/Fakes/   Implementasi pengganti untuk dependensi
├── BDD/             Skenario Gherkin, langkah PHP, dan konfigurasi Behat
├── UI/              Spesifikasi Playwright, objek halaman, dan server uji
└── Performance/     Skenario k6, server Laravel, data MySQL, dan pembuat laporan
reports/             Hasil eksekusi lokal
```

**Cara membedakan berkas pendukung dan tes.** [UserFactory](tests/Factories/UserFactory.php) menyediakan data akun. [FactoryTest](tests/Feature/TestDoubles/FactoryTest.php) memeriksa nilai dan relasi akun tersebut. Demikian pula, `Doubles/Fakes/` menyediakan objek pengganti, sedangkan `Feature/TestDoubles/` berisi tes yang dijalankan Pest dengan Laravel. Tes untuk repository dalam memori berada di `Unit/TestDoubles/` karena objek itu bisa dipakai langsung dari PHP.

Istilah *feature* juga muncul di dua tempat. [Pest.php](tests/Pest.php) mengatur lingkungan Laravel untuk `tests/Feature/`. [Konfigurasi Behat](tests/BDD/behat.php) menentukan skenario berkas `.feature` yang dijalankan di `tests/BDD/features/`.

### Bab 2 — Unit testing dan cakupan kode

Sebelum logika dipindahkan dari controller ke service, tim menulis tes karakterisasi HTTP untuk mencatat perilaku aplikasi. Controller tetap menangani validasi dan respons HTTP. Pemisahan ini memungkinkan pengujian aturan bisnis secara langsung. Setelah audit, kasus yang menemukan defect memeriksa perilaku yang seharusnya terjadi. Kode aplikasi tetap mempertahankan perilaku aslinya.

| Milestone | Service | Tes | Baris tercakup | Aturan utama |
|---|---|---:|---:|---|
| 1 | [Vote](app/Services/VoteService.php) | [10](tests/Unit/Services/VoteServiceTest.php) | 11/11 | Hapus suara yang sama atau ubah arah suara. |
| 1 | [TopicFollow](app/Services/TopicFollowService.php) | [5](tests/Unit/Services/TopicFollowServiceTest.php) | 5/5 | Ikuti dan berhenti mengikuti topik secara bergantian. |
| 1 | [Conversation](app/Services/ConversationService.php) | [7](tests/Unit/Services/ConversationServiceTest.php) | 7/7 | Cegah pesan ke diri sendiri dan urutkan percakapan unik. |
| 2 | [TopicBan](app/Services/TopicBanService.php) | [12](tests/Unit/Services/TopicBanServiceTest.php) | 18/18 | Periksa wewenang, identitas pemberi sanksi, dan blokir ganda. |
| 2 | [Notification](app/Services/NotificationService.php) | [12](tests/Unit/Services/NotificationServiceTest.php) | 19/19 | Tentukan penerima dan status baca notifikasi. |
| 3 | [Report](app/Services/ReportService.php) | [8](tests/Unit/Services/ReportServiceTest.php) | 22/22 | Periksa target dan duplikasi laporan per pengguna. |
| 3 | [Answer](app/Services/AnswerService.php) | [5](tests/Unit/Services/AnswerServiceTest.php) | 7/7 | Pastikan hanya penulis yang bisa memilih dan mengganti jawaban. |
| 3 | [Admin](app/Services/AdminService.php) | [4](tests/Unit/Services/AdminServiceTest.php) | 8/8 | Periksa keberadaan pengguna dan perubahan peran. |

**Contoh Arrange–Act–Assert.** Pada [TopicFollowServiceTest](tests/Unit/Services/TopicFollowServiceTest.php), siapkan pengguna dan relasi tiruan sebagai *fixture* dengan kondisi awal belum mengikuti topik. Panggil operasi untuk mengubah status. Periksa hasil dan urutan pemanggilan relasi melalui *assertion*. Dataset mengulang pola ini untuk kondisi awal yang berbeda.

**Hasil unit** sebanyak 62 dari 63 kasus lulus. Xdebug mencatat 97/97 baris yang dapat dieksekusi, 19/19 metode termasuk konstruktor, dan 8/8 kelas pada [cakupan service](tests/coverage-services.xml). Cakupan baris 100% hanya menunjukkan bahwa setiap baris pernah dijalankan. Cabang dan jalur keputusan tidak diukur. Controller, model, repository, dan tampilan berada di luar pengukuran ini.

### Bab 3 — Test doubles dan isolasi

Semua 42 kasus lulus. Milestone 4 mencakup 22 kasus, Milestone 5 mencakup 8 kasus, dan Milestone 6 mencakup 12 kasus.

| Teknik | Tujuan dan contoh yang bisa dibuka saat demo |
|---|---|
| Factory | [FactoryTest](tests/Feature/TestDoubles/FactoryTest.php) membangun data dan relasi. `make()` membuat objek utama di memori, sedangkan `create()` menyimpannya. Factory terkait bisa tetap menyimpan data. |
| Fake | [StorageFakeTest](tests/Feature/TestDoubles/StorageFakeTest.php) memakai `Storage::fake('public')` untuk menguji unggahan tanpa mengubah berkas pengguna. [Repository dalam memori](tests/Unit/TestDoubles/InMemoryRepositoryTest.php) menyimpan status blokir antaroperasi. |
| Patching | [FacadePatchingTest](tests/Feature/Patching/FacadePatchingTest.php) mengendalikan autentikasi. [ContainerPatchingTest](tests/Feature/Patching/ContainerPatchingTest.php) mengganti service yang disediakan Laravel untuk controller. |
| Dummy dan stub | [Dummy](tests/Unit/TestDoubles/Advanced/DummyTest.php) mengisi parameter yang tidak digunakan pada jalur tertentu. [Stub](tests/Unit/TestDoubles/Advanced/StubTest.php) memberikan jawaban yang ditentukan sebelumnya. |
| Spy dan mock | [Spy](tests/Unit/TestDoubles/Advanced/SpyTest.php) memeriksa interaksi setelah operasi. [Mock](tests/Unit/TestDoubles/Advanced/MockExceptionTest.php) menetapkan ekspektasi dan menyimulasikan kegagalan dependensi. |

Contoh batas isolasi terlihat pada DEF-001. Spy memastikan service mengirim identitas admin ke repository. Tes HTTP kemudian memeriksa apakah identitas itu benar-benar tersimpan.

### Bab 4 — Pengujian integrasi dengan BDD

Milestone 7 memperkenalkan voting, Milestone 8 menambahkan tujuh fitur lain, dan Milestone 9 menghasilkan [laporan eksekusi](reports/bdd/index.html). Dari 37 skenario, 35 lulus dan 2 gagal. Dari 190 langkah, 188 lulus.

Buka berkas Gherkin dan kelas konteksnya berdampingan. **Given** menyiapkan pengguna dan kondisi awal. **When** mengirim permintaan melalui Laravel. **Then** memeriksa respons dan perubahan data. [FeatureContext](tests/BDD/FeatureContext.php) menyediakan langkah bersama. [LaravelEnvironment](tests/BDD/LaravelEnvironment.php) menyiapkan Laravel dan mengisolasi basis data SQLite. Skenario ini berjalan tanpa browser atau server web terpisah.

| Skenario Gherkin | Implementasi langkah PHP | Lulus | Gagal |
|---|---|---:|---:|
| [voting](tests/BDD/features/voting.feature) | [VotingContext](tests/BDD/VotingContext.php) | 10 | 0 |
| [authentication](tests/BDD/features/authentication.feature) | [AuthenticationContext](tests/BDD/AuthenticationContext.php) | 4 | 0 |
| [topic_follow](tests/BDD/features/topic_follow.feature) | [TopicContext](tests/BDD/TopicContext.php) | 3 | 0 |
| [topic_ban](tests/BDD/features/topic_ban.feature) | [TopicContext](tests/BDD/TopicContext.php) | 4 | 1 |
| [reporting](tests/BDD/features/reporting.feature) | [ReportContext](tests/BDD/ReportContext.php) | 4 | 1 |
| [accepted_answer](tests/BDD/features/accepted_answer.feature) | [AnswerContext](tests/BDD/AnswerContext.php) | 3 | 0 |
| [notifications](tests/BDD/features/notifications.feature) | [NotificationContext](tests/BDD/NotificationContext.php) | 4 | 0 |
| [administration](tests/BDD/features/administration.feature) | [AdminContext](tests/BDD/AdminContext.php) | 3 | 0 |

### Bab 11 — Modern Browser Automation dengan Playwright

Bab 11 melanjutkan materi **Bab 5 — Web UI Automation**. Keduanya menguji alur pengguna melalui browser. Pada Bab 11, Playwright menunggu elemen siap sebelum berinteraksi, memeriksa ulang kondisi sampai terpenuhi atau batas waktu tercapai, dan merekam langkah saat tes gagal. Seluruh kasus Playwright dihitung satu kali di Bab 11.

[Konfigurasi Playwright](tests/UI/playwright.config.ts) menjalankan Chromium melalui server Laravel lokal. Pada pola *Page Object Model*, spesifikasi menjelaskan tindakan dan hasil yang diharapkan. Objek halaman menyimpan cara menemukan dan menggunakan elemen. Contohnya, ikuti pemanggilan `feed.nextPage()` dari [spesifikasi](tests/UI/specs/discovery.spec.ts) ke [FeedPage](tests/UI/pages/discovery.ts).

| Milestone dan ID | Perilaku yang diuji | Lulus | Gagal |
|---|---|---:|---:|
| 10 · [UI-AUTH-01–10](tests/UI/specs/authentication.spec.ts) | Formulir masuk, nama pengguna dan email, validasi, tampilan kata sandi, pendaftaran, sesi, dan keluar | 10 | 0 |
| 11 · [UI-NAV-01–08](tests/UI/specs/discovery.spec.ts) | Home, Popular, Explore, pencarian dengan dan tanpa hasil, pengurutan, serta perpindahan halaman | 7 | 1 |
| 11 · UI-PROF-01–02 | Melihat profil penulis tanpa izin edit dan memastikan perubahan biografi sendiri bertahan setelah halaman dimuat ulang | 2 | 0 |
| 12 · [UI-TOPIC-01–10](tests/UI/specs/topics.spec.ts) | Hak akses, pembuatan topik, validasi, urutan aturan, bergabung, keluar, mengubah deskripsi, dan menghapus topik | 10 | 0 |
| 12 · [UI-POST-01–06](tests/UI/specs/posts.spec.ts) | Menerbitkan, membaca, memvalidasi, menyunting, dan menghapus postingan serta memeriksa tombol khusus penulis | 5 | 1 |
| 13 · [UI-COM-01–05](tests/UI/specs/interactions.spec.ts) | Menulis komentar, menolak isi kosong, membalas komentar tertentu, menghapus komentar sendiri, dan memeriksa pembatasan tamu | 5 | 0 |
| 13 · UI-VOTE-01–05 | Memberi, mengganti, dan membatalkan suara pada postingan dan komentar, memeriksa penghitung terpisah, serta menolak suara tamu | 5 | 0 |
| 13 · UI-FOLLOW-01–02 | Mengikuti dan berhenti mengikuti topik melalui ikon lonceng, lalu memeriksa status keanggotaan | 2 | 0 |
| 13 · UI-ANSWER-01–03 | Memeriksa pembatasan bagi pengguna lain serta memilih dan mengganti jawaban sebagai penulis postingan | 3 | 0 |
| 14 · [UI-REPORT-01–05](tests/UI/specs/moderation.spec.ts) | Melaporkan postingan dan komentar, mewajibkan alasan, serta menolak laporan berulang dari akun yang sama pada kedua jenis konten | 5 | 0 |
| 14 · UI-MOD-01–05 | Memeriksa batas akses anggota, validasi alasan blokir, dampak blokir per topik, pembukaan blokir, dan wewenang admin | 5 | 0 |
| 14 · UI-ADMIN-01–05 | Menolak akses anggota, memeriksa daftar admin, mengangkat anggota, menolak nama pengguna yang tidak ditemukan, dan mencabut akses admin | 5 | 0 |
| 15 · [UI-DM-01–08](tests/UI/specs/messaging.spec.ts) | Daftar kosong, percakapan baru, validasi penerima dan isi, balasan, status baca, urutan kontak, serta riwayat percakapan | 7 | 1 |
| 15 · UI-NOTIF-01–07 | Daftar kosong, tujuan dan status baca untuk pesan, komentar, balasan, jawaban diterima dan upvote, serta identitas pemilih jawaban | 6 | 1 |

[Server uji](tests/UI/support/server.php) membuat basis data SQLite baru untuk setiap eksekusi. Satu worker memakai basis data itu bersama, sedangkan setiap tes mendapat sesi browser baru. [Fixture](tests/UI/fixtures/discovery.ts) masuk sebagai `reader`. [Data uji](tests/UI/support/discovery.php) berisi tiga tulisan dari topik yang diikuti, satu tulisan lain dalam genre pilihan, dan 17 tulisan seni. Total 21 tulisan dengan batas 20 per halaman membuat perpindahan halaman mudah diperiksa.

#### Demo Milestone 12 — Pengelolaan topik dan postingan

1. Buka [TopicPage](tests/UI/pages/topic.ts) dan UI-TOPIC-07. Bob bergabung dengan Books. Setelah halaman dimuat ulang, tombol tetap bertuliskan Joined dan tulisan Reading list muncul di Home.
2. Buka [PostPage](tests/UI/pages/post.ts) dan UI-POST-04. Bob membuat tulisan di Drawing, mengubah judul dan isi, lalu memuat ulang URL yang sama untuk memeriksa hasil penyimpanan.
3. Bandingkan UI-POST-02 dan UI-POST-03. Judul kosong ditolak sesuai harapan. Ketika hanya isi yang kosong, perhatikan perbedaan antara petunjuk formulir dan pesan validasi.

Tes penghapusan hanya menggunakan topik atau postingan yang dibuat dalam kasus itu sendiri. Tes hak akses memeriksa tampilan tombol di browser. Pemeriksaan izin pada permintaan HTTP langsung berada di luar cakupan tes tersebut.

#### Demo Milestone 13 — Interaksi dalam diskusi

Buka [spesifikasi interaksi](tests/UI/specs/interactions.spec.ts) bersama [DiscussionPage](tests/UI/pages/discussion.ts). [Data uji](tests/UI/support/discovery.php) menambahkan dua komentar pada masing-masing postingan Reading list dan Keyboard shortcuts. Bob adalah penulis kedua postingan, reader menulis komentar, dan Alice berperan sebagai anggota lain.

1. **UI-COM-03** — Alice membalas First suggestion. Buka kembali postingan dan tunjukkan bahwa balasan tetap berada di bawah komentar yang dipilih.
2. **UI-VOTE-03** — Alice memberi upvote pada First suggestion. Setelah halaman dimuat ulang, penghitung komentar itu menjadi satu. Penghitung postingan dan komentar lainnya tetap nol.
3. **UI-FOLLOW-02** — Alice bergabung melalui Join, lalu keluar melalui ikon lonceng. Periksa tombol dan ikon setelah memuat ulang halaman. Milestone 12 menguji perubahan daftar postingan di Home, sedangkan contoh ini memeriksa kesesuaian dua kontrol keanggotaan.
4. **UI-ANSWER-03** — Bob membuka Keyboard shortcuts dan memindahkan tanda jawaban dari First suggestion ke Second suggestion. Setelah halaman dimuat ulang, hanya komentar kedua yang bertanda ✓ Marked as Answer.

#### Demo Milestone 14

Buka [spesifikasi pengujian](tests/UI/specs/moderation.spec.ts) bersama [ModerationPage dan AdminPage](tests/UI/pages/moderation.ts). [Fixture moderasi](tests/UI/support/moderation.php) menyiapkan akun terpisah untuk tiap perubahan hak akses. Tiga contoh berikut memperlihatkan perbedaan antara pesan di layar dan dampak tindakan setelah pengguna berganti sesi.

1. **UI-REPORT-05 — Laporan ganda.** Alice melaporkan komentar First suggestion pada postingan Reading list. Setelah halaman dimuat ulang, Alice melaporkan komentar yang sama dengan alasan berbeda. Aplikasi menolak laporan kedua karena akun dan targetnya sama.
2. **UI-MOD-03 — Batas blokir.** Moderator `reviewer` memblokir `visitor` dari Books. Setelah masuk sebagai `visitor`, tunjukkan pesan larangan berkomentar di Books. Buka Keyboard shortcuts di Testing dan tunjukkan bahwa kolom komentar masih aktif.
3. **UI-ADMIN-05 — Pencabutan hak akses.** Admin `operator` menghapus peran admin dari akun `retiring`. Periksa daftar setelah halaman dimuat ulang. Masuk sebagai `retiring` dan buka `/admin-dashboard`. Aplikasi mengarahkan pengguna kembali ke dashboard biasa dan menampilkan peringatan.

**Mengapa DEF-001 dan DEF-002 masih terbuka?** Tes browser memeriksa dampak blokir yang terlihat dan laporan dengan ID yang konsisten. Tes HTTP dan BDD juga memeriksa identitas pemberi sanksi di basis data serta laporan dengan ID komentar yang berbeda antara URL dan isi permintaan.

#### Demo Milestone 15

Buka [spesifikasi pesan dan notifikasi](tests/UI/specs/messaging.spec.ts) bersama [MessagesPage dan NotificationsPage](tests/UI/pages/messaging.ts). [Data uji](tests/UI/support/messaging.php) menggunakan akun terpisah untuk percakapan baru, riwayat percakapan, dan notifikasi yang belum dibaca.

1. **UI-DM-05 — Mengirim dan membaca pesan.** Akun `writer` mengirim pesan ke `recipient` dan melihat status Sent. Penerima membuka percakapan, memeriksa bahwa pesan dari percakapan lain tidak muncul, lalu membalas. Setelah masuk kembali, pengirim melihat balasan dan status Seen.
2. **UI-DM-07 dan UI-DM-08 — Membuka riwayat.** Masuk sebagai `inbox`. Tiga pesan menghasilkan dua kontak unik, dengan `writer` di urutan pertama. Klik nama tersebut untuk memeriksa apakah aplikasi membuka kembali percakapan yang benar.
3. **UI-NOTIF-02 — Membaca notifikasi.** Masuk sebagai `listener`, buka Notifications, lalu klik Open message pada pesan Meeting tomorrow. Pastikan percakapan dengan `writer` terbuka. Kembali ke Notifications dan periksa bahwa pemberitahuan tadi sudah hilang.
4. **UI-NOTIF-07 — Memeriksa identitas pemilih jawaban.** Bob memilih komentar Use soft pastels milik `artist` pada Art lesson 6. Masuk sebagai `artist` dan bandingkan nama yang tampil di notifikasi dengan akun yang memilih jawaban.

## Demo Bab 6 dan 7

**Durasi presentasi sekitar 10 menit** dengan laporan yang sudah disiapkan. Mulai dengan pertanyaan “Jika 10 pengguna sedang aktif, apakah selalu ada 10 permintaan yang sedang diproses?” Setelah menjawabnya lewat Little’s Law, lanjutkan dengan “Ketika aplikasi melambat, bagaimana kita memeriksa apakah penguji ikut kewalahan?”

### Persiapan sebelum presentasi

1. Ikuti [instalasi k6 di Windows](#menjalankan-k6-di-windows) dan [persiapan empat worker PHP](#menjalankan-milestone-17). Buka PowerShell 7.4 atau lebih baru di direktori utama proyek. [Runner](tests/Performance/run.ps1) menyiapkan Laravel dan MySQL khusus pengujian.
2. Buka [laporan akhir](reports/performance/final.html), [Little’s Law](reports/performance/little.html), dan [Distributed Execution](reports/performance/scaling.html) di tiga tab browser. Laporan tersimpan lokal. Jika belum tersedia, jalankan pengujian terkait sebelum demo. Hasil historis di bawah dapat berbeda dari eksekusi baru.
3. Pilih perintah sesuai waktu yang tersedia. Jalankan satu per satu karena runner memakai port yang sama. Catat ID setelah tulisan `Run` di terminal untuk menemukan bukti di `reports/performance/<ID>/`.

```powershell
# Demo singkat untuk memeriksa 20 tindakan campuran
./tests/Performance/run.ps1 -LittleLaw -SmokeOnly

# Bab 6, tiga tahap masing-masing 75 detik
./tests/Performance/run.ps1 -LittleLaw

# Bab 7, empat kasus masing-masing 40 detik ditambah persiapan dan sinkronisasi
./tests/Performance/run.ps1 -Scaling
```

**Saat demo langsung**, jalankan smoke sambil menjelaskan konfigurasi. Tunjukkan `checks_succeeded` dan `http_req_failed` di terminal. Smoke hanya memeriksa alur awal. Untuk menunjukkan perhitungan dan perbandingan beban, gunakan hasil eksekusi penuh.

### Menit 0–2 · Dari parameter ke metrik

| Buka di editor atau browser | Yang ditunjukkan |
|---|---|
| [scenario.js](tests/Performance/scenario.js) dan [baseline](reports/performance/index.html) | Cari `vus`, `thresholds` dan `check`. Tunjukkan satu contoh login. VU dan durasi adalah parameter, sedangkan p95 dan tingkat kegagalan adalah hasil pengukuran. |
| [capacity.js](tests/Performance/capacity.js) | Cari `setup()`, `mix`, `http.request` dan `sleep(1)`. Jelaskan sesi per akun, pemilihan tindakan dan jeda satu detik. Hubungkan dengan [konsep Locust](#locust-dan-implementasi-k6) dari kelas. |

### Menit 2–5 · Little’s Law

1. Buka [jadwal little.json](tests/Performance/little.json). Tunjukkan 1, 5 dan 10 VU. Dari setiap tahap 75 detik, hanya 60 detik tengah yang dihitung. Sepuluh detik pertama untuk pemanasan dan lima detik terakhir untuk penutup.
2. Di [little-report.cjs](tests/Performance/little-report.cjs), cari `activeMs` dan `completed`. Kolom **L terukur** berasal dari total waktu panggilan aktif yang beririsan dengan jendela pengamatan dibagi durasi jendela. Kolom **XW** memakai jumlah respons selesai dan rata-rata durasi HTTP. Dua cara menghitung ini memungkinkan kita memeriksa kesesuaian model.
3. Buka baris **PERF-21** di [laporan Little’s Law](reports/performance/little.html). Hitung bersama audiens dengan angka berikut.

| Langkah | Perhitungan | Makna |
|---|---|---|
| Throughput X | 449 ÷ 60 ≈ 7,483 permintaan/detik | Respons yang selesai setiap detik |
| Waktu respons rata-rata W | 340,91 ms ÷ 1.000 = 0,34091 detik | Satuan waktu harus sama. Gunakan rata-rata untuk rumus ini. |
| Little’s Law, L = XW | 7,483 × 0,34091 ≈ 2,55 | Rata-rata permintaan aktif mendekati pengukuran 2,53 |
| Jumlah pengguna, N ≈ X(W + Z) | 7,483 × (0,34091 + 1) ≈ 10,03 | Dengan jeda Z satu detik, estimasi mendekati 10 VU |

**Jawaban untuk pertanyaan pembuka.** Setiap VU bergantian mengirim satu permintaan dan menunggu sebelum tindakan berikutnya. Karena itu, 10 VU menghasilkan rata-rata sekitar 2,5 permintaan aktif. Deviasi L sebesar 0,67% dan deviasi VU sebesar 0,35% memenuhi toleransi praktikum 5%. Tunjukkan [ketiga hasil dan kriteria lengkap](#milestone-21) untuk menjelaskan pembulatan dan batas jendela.

### Menit 5–7 · Profil beban dan alur pengguna

| Tunjukkan | Cara membaca hasil |
|---|---|
| [Load dan volume](tests/Performance/load.js) · [laporan](reports/performance/comparison.html) | Bandingkan satu operasi pada jumlah VU yang sama di tiga ukuran data. Sebanyak 72 kombinasi lulus setelah [statistik MySQL diperbarui](#pengaruh-persiapan-data). |
| [Transaksi](tests/Performance/transactions.js) · [laporan](reports/performance/transactions.html) | Ikuti pengiriman pesan dari akun pengirim sampai penerima membuka percakapan. Jelaskan mengapa isi pesan dan konsistensi MySQL ikut diperiksa. |
| [Stress, spike dan recovery](tests/Performance/capacity.json) · [laporan](reports/performance/capacity.html) | Bandingkan kenaikan bertahap dengan lonjakan 5 ke 50 VU. Ambang baca pertama kali terlewati pada tahap 20 VU. Pemulihan terkonfirmasi setelah 45 detik. |
| [Soak](tests/Performance/endurance.json) · [laporan](reports/performance/final.html) | Cari “Ketahanan pada beban campuran”. Bandingkan lima menit pertama dan terakhir. p95 gabungan turun dari 533 ke 475 ms selama uji 15 menit. |

### Menit 7–10 · Distributed Execution

1. **Tunjukkan pembagian tugas.** Buka [diagram arsitektur](#koordinator-pembangkit-beban-dan-server) dan [scaling.json](tests/Performance/scaling.json). Bandingkan PERF-24 dan PERF-25. Total tetap 50 VU, dari satu proses berisi 50 VU menjadi dua proses berisi 25 VU. Empat worker PHP tetap melayani aplikasi.
2. **Buktikan koordinasi.** Di [scaling.ps1](tests/Performance/scaling.ps1), cari `Start-Process`, `OFFSET`, `COUNT` dan `START_MS`. PowerShell membagi akun dan menentukan jadwal. Di [capacity.js](tests/Performance/capacity.js), tunjukkan proses k6 menunggu jadwal setelah login. Pada PERF-25, kedua proses mulai dengan selisih 15 ms.
3. **Buktikan agregasi.** Di [scaling-report.cjs](tests/Performance/scaling-report.cjs), cari `points.push` dan `p95(points)`. Pada [laporan distribusi](reports/performance/scaling.html), bagian sumber daya menunjukkan 225 dan 216 permintaan. Jumlahnya 441, sehingga laju permintaan yang dimulai adalah 441 ÷ 40 = 11,025 RPS. p95 gabungan dihitung dari seluruh sampel mentah. Merata-ratakan dua p95 dapat menghasilkan angka yang keliru.
4. **Pisahkan keberhasilan koordinasi dari kinerja.** Tunjukkan kolom *Koordinasi* dan *Hasil*. Pada 10 VU kedua kasus lulus. Pada 50 VU p95 gabungan turun dari 7.567 menjadi 5.242 ms saat beban dibagi. Namun, p95 baca 5.209 ms dan tulis 5.433 ms pada PERF-25 masih melewati target 1.000 dan 1.500 ms. Semua respons valid, tetapi kedua kasus 50 VU gagal.

**Kesimpulan untuk dosen.** CPU rata-rata k6 di bawah 0,40% dari kapasitas 12 prosesor logis. Sampel ini tidak menunjukkan saturasi CPU penguji. Setiap konfigurasi hanya dijalankan sekali dan penguji berbagi mesin dengan server. Untuk memastikan letak hambatan, ulangi perbandingan pada mesin terpisah dengan data awal yang sama.

**Jika terminal menampilkan kode keluar 1**, periksa apakah laporan dengan ID eksekusi terbaru sudah terbentuk. Pada [eksekusi yang didokumentasikan](#hasil-distribusi-lokal), dua kasus gagal karena latensi. Jika laporan baru tidak terbentuk, periksa `worker-*.err` di subdirektori kasus dan pesan runner sebelum menyimpulkan penyebabnya.

## Bab 6 — Performance Testing Fundamentals

Gunakan PERF-01–03 untuk membedakan **smoke** yang memeriksa apakah alur berfungsi dan **baseline** yang mengukur kinerja awal. Bandingkan jumlah permintaan, persentase kegagalan, dan p95 dengan target tiap alur. Milestone 17 mengulangi ketiga skenario ini pada empat worker sebagai pembanding.

### Tujuan dan cara merancang pengujian

Pengujian kinerja mengukur kecepatan, kapasitas, dan kestabilan aplikasi pada beban tertentu. Tentukan alur pengguna dan target lebih dahulu. Siapkan data yang dapat diulang, jalankan smoke, ukur baseline, lalu ubah satu parameter beban sambil menjaga parameter lain tetap sama. Periksa kebenaran respons sebelum menyimpulkan hasil. Halaman login setelah sesi kedaluwarsa bisa cepat tetapi tidak memenuhi tujuan membuka dashboard.

### Locust dan implementasi k6

Materi kuliah menggunakan [Locust](https://docs.locust.io/en/stable/writing-a-locustfile.html). Proyek menjalankan Grafana k6. Tabel ini memetakan konsep yang dapat ditunjukkan lewat [skrip beban campuran](tests/Performance/capacity.js).

| Konsep Locust | Implementasi k6 | Kegunaan |
|---|---|---|
| `HttpUser` dan `self.client` | VU dan `http.request` | Menjalankan tindakan dengan sesi akun masing-masing |
| `on_start` | `setup()` menyiapkan kumpulan sesi satu kali, lalu setiap VU memilih sesinya | Memisahkan biaya login dari pengukuran rutin |
| `@task` dan bobot tugas | Fungsi utama dan urutan `mix` | Mengatur frekuensi tindakan. Skrip memakai urutan tetap per 20 tindakan |
| `wait_time` | `sleep(1)` | Memberi jeda satu detik sesudah respons |
| Jumlah pengguna dan laju penambahan pengguna | Target VU dan durasi transisi pada `ramping-vus` | Menentukan perubahan beban. PERF-19–21 menaikkan target secara langsung |
| Validasi respons | `check()` dan ambang kelulusan | Memeriksa status, isi atau tujuan pengalihan, dan identitas server uji |

### Parameter dan metrik

**Parameter** adalah masukan eksperimen. Catat jumlah VU, durasi atau jumlah iterasi, jeda, proporsi tindakan, ukuran data, jumlah worker server, batas waktu permintaan, dan target kelulusan. Pada model tertutup, VU menunggu respons dan jeda sebelum mengirim permintaan berikutnya. Jika respons melambat, laju permintaan dapat turun walaupun jumlah VU tetap.

**Metrik** adalah hasil pengamatan. Gunakan [referensi metrik k6](https://grafana.com/docs/k6/latest/using-k6/metrics/reference/) saat membaca JSON.

| Metrik | Interpretasi |
|---|---|
| Rata-rata, median dan p95 | Rata-rata dipakai untuk Little’s Law. Median menunjukkan titik tengah. Sekitar 95% durasi berada pada atau di bawah p95. |
| Throughput | Jumlah permintaan selesai dibagi lama pengamatan. Bedakan dari laju respons valid dan jumlah iterasi karena satu iterasi bisa memuat beberapa permintaan. |
| Tingkat kegagalan HTTP dan cek | Status HTTP yang diharapkan belum menjamin isi benar. Cocokkan kedua metrik dengan ambang. |
| CPU dan memori | Membantu menelusuri keterbatasan sumber daya. Sampel server mencakup Nginx, PHP dan MySQL. Milestone 22 juga mengukur setiap proses k6 secara terpisah. |

## Milestone 16

**Performance Testing dengan Grafana k6.** Buka [laporan HTML](reports/performance/index.html) berdampingan dengan [skrip k6](tests/Performance/scenario.js). Saat demo, tunjukkan perbedaan antara satu operasi pengguna dan satu permintaan HTTP.

| ID | Alur yang diukur | Bukti keberhasilan |
|---|---|---|
| PERF-01 | Buka formulir login, kirim kredensial dan token CSRF, lalu buka dashboard dengan sesi yang sama. | Tiga permintaan. Token tersedia, respons 302 menuju dashboard, tautan keluar dan postingan Forum0 terlihat. Sesi baru untuk setiap iterasi. |
| PERF-02 | Tamu membuka Explore. | Respons 200 dan 20 kartu postingan. Urutan acak diperbolehkan. |
| PERF-03 | Tamu membuka detail postingan Forum0. | Respons 200, isi postingan dan kedua komentar yang disiapkan muncul. |

### Hasil pengukuran awal

Pada mesin Windows dengan Intel Core i5-12450H, 12 prosesor logis dan RAM tersedia untuk sistem sekitar 15,6 GiB, ketiga skenario lulus. Generator beban, PHP dan MySQL berjalan pada mesin yang sama. Semua waktu dalam milidetik. Kolom smoke berisi satu pengamatan. Kolom p95 hanya memakai data baseline.

| Skenario | Smoke | p95 putaran 1 | p95 putaran 2 | p95 putaran 3 | Jumlah operasi baseline |
|---|---:|---:|---:|---:|---:|
| PERF-01 · Login dan dashboard | 1.440,0 | 1.391,5 | 1.287,2 | 1.169,6 | 44 |
| PERF-02 · Explore | 446,7 | 375,8 | 348,4 | 300,5 | 71 |
| PERF-03 · Detail postingan | 334,4 | 200,0 | 214,5 | 266,4 | 77 |

Smoke menghasilkan 5 permintaan HTTP dan baseline menghasilkan 280. Seluruh 285 pemeriksaan lulus, dengan 0% kegagalan HTTP. Alur login paling dekat dengan ambang awal pada putaran pertama. Lihat [ringkasan JSON eksekusi acuan](reports/performance/c745269ec67b4cde8e32ae1a03f7c137/summary.json) untuk data per putaran pada mesin demo.

**Smoke** menjalankan tiap alur sekali sebelum pengukuran. **Baseline** menjalankan ketiga skenario secara berurutan selama 30 detik per skenario, sebanyak tiga putaran. Satu pengguna virtual (VU) menunggu satu detik setelah setiap operasi. Ketiga skenario memakai basis data yang sama sepanjang eksekusi. Jeda tidak masuk waktu operasi.

**Cara membaca hasil.** p95 menunjukkan waktu yang mencakup sekitar 95% pengamatan dalam satu putaran. PERF-01 mengukur waktu dari awal pengambilan formulir sampai respons dashboard diterima, termasuk pemrosesan token oleh skrip. PERF-02 dan PERF-03 memakai durasi HTTP k6. Ambang awal p95 adalah di bawah 1.500 ms untuk alur login dan di bawah 1.000 ms untuk masing-masing operasi baca. Semua cek fungsional harus lulus dan tingkat kegagalan HTTP harus di bawah 1%. Ambang ini merupakan target praktikum. Sampel satu VU belum cukup untuk menyimpulkan kapasitas serentak atau waktu render browser.

### Menjalankan k6 di Windows

Gunakan PowerShell 7.4 atau lebih baru dari direktori utama. Siapkan dependensi dengan `composer install` dan `npm ci`. Eksekusi awal memakai PHP 8.4.2 dengan PDO MySQL, MySQL 8.0.30, Node.js 22.18.0 dan Grafana k6 2.4.0. [Pemasang lokal](tests/Performance/install-k6.ps1) memeriksa SHA-256 arsip Windows x64 sebelum ekstraksi.

```powershell
# Sekali pada mesin baru
./tests/Performance/install-k6.ps1
# Demo cepat tanpa baseline
./tests/Performance/run.ps1 -SmokeOnly
# Smoke dan tiga putaran baseline
./tests/Performance/run.ps1
```

[Runner](tests/Performance/run.ps1) memakai direktori bawaan `C:\laragon\bin\mysql\mysql-8.0.30-winx64\bin`. Gunakan parameter `-MysqlBin` untuk lokasi lain atau `-K6` untuk berkas k6.exe lokal. Pastikan port 33816 dan 8792 kosong. Runner membangun aset Vite, membuat direktori MySQL baru dan akun khusus, lalu menjalankan [Laravel](tests/Performance/server.php) pada loopback. Sebelum migrasi, skrip memeriksa nama basis data dan direktori data MySQL. Debug dan Xdebug dinonaktifkan. Sesi dan cache menggunakan database.

[Seeder](tests/Performance/seed.php) menyiapkan 20 pengguna, 10 topik, 200 postingan, 500 komentar dan 1.000 suara. Server PHP satu proses dan MySQL lokal berhenti setelah pengujian. Data, kredensial sementara, dan log di `tests/Performance/.runtime/<id>/` hanya untuk mesin lokal. Jangan bagikan folder itu.

Setiap eksekusi menyimpan JSON k6 per skenario dan putaran, `summary.json`, serta `index.html` di `reports/performance/<id>/`. [Pembuat laporan](tests/Performance/report.cjs) memperbarui tautan demo setelah eksekusi lengkap. Eksekusi smoke saja mempertahankan laporan lengkap terakhir. Git mengabaikan hasil lokal.

## Milestone 21

**Little’s Law.** Buka [laporan HTML](reports/performance/little.html) dan [JSON](reports/performance/little.json). Tujuan demo adalah menjelaskan mengapa 10 pengguna virtual tidak selalu menghasilkan 10 permintaan aktif bersamaan.

- **L = X × W** menghubungkan rata-rata jumlah permintaan aktif (L), throughput dalam permintaan per detik (X), dan rata-rata waktu respons dalam detik (W) pada kondisi stabil. W memakai rata-rata durasi HTTP k6, bukan p95.
- **N ≈ X × (W + Z)** memperkirakan jumlah pengguna pada siklus interaktif dengan satu permintaan per iterasi dan jeda Z sebesar satu detik. Waktu pemrosesan skrip di luar HTTP diabaikan. Lihat [Interactive Response Time Law](https://classes.engineering.wustl.edu/~jain/cse567-13/ftp/k_33ol.pdf#page=23).

[Jadwal](tests/Performance/little.json) menjalankan 1, 5, lalu 10 VU pada empat worker PHP dan data sedang. Tiap tahap berlangsung 75 detik dengan pemanasan 10 detik, pengukuran 60 detik dan penutup 5 detik. Login dan smoke terpisah. Tiga tahap memakai data yang sama dan perubahan data tetap tersimpan sampai akhir eksekusi.

[Pengolah hasil](tests/Performance/little-report.cjs) menghitung L terukur dengan menjumlahkan waktu setiap panggilan HTTP yang berada di dalam jendela pengamatan, lalu membaginya dengan 60 detik. X dan W memakai permintaan yang selesai dalam jendela itu. Permintaan yang melintasi batas jendela dan waktu tambahan di sisi klien dapat menyebabkan selisih kecil. Pengukuran ini mencerminkan panggilan aktif dari sisi klien, termasuk waktu menunggu.

Deviasi absolut relatif dihitung dengan membagi selisih absolut dengan L terukur atau target VU, lalu mengalikannya dengan 100%. Batas praktikum untuk masing-masing deviasi adalah 5%. Cek respons harus lulus. Untuk permintaan yang dimulai dalam jendela, target VU dan kesembilan tindakan harus terwakili, p95 baca di bawah 1.000 ms dan p95 tulis di bawah 1.500 ms. Kesesuaian rumus dan kelulusan target latensi dinilai terpisah sebelum menetapkan hasil kasus.

### Hasil Little’s Law

**Ketiga kasus lulus.** Sebanyak 717 permintaan selesai dalam tiga jendela pengamatan. Jika pemanasan dan penutup disertakan, seluruh 902 cek lulus. Tidak ada kegagalan HTTP dari 922 permintaan termasuk 20 permintaan persiapan sesi. Smoke terpisah lulus 20 dari 20 cek.

| Kasus | VU | Selesai | X (req/s) | W (ms) | L terukur | XW | Deviasi L | Estimasi VU | Deviasi VU |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| PERF-19 | 1 | 47 | 0,783 | 290,44 | 0,2276 | 0,2275 | 0,02% | 1,011 | 1,08% |
| PERF-20 | 5 | 221 | 3,683 | 338,02 | 1,2563 | 1,2450 | 0,90% | 4,928 | 1,43% |
| PERF-21 | 10 | 449 | 7,483 | 340,91 | 2,5342 | 2,5512 | 0,67% | 10,035 | 0,35% |

**Contoh demo PERF-21.** Konversi 340,91 ms menjadi 0,34091 detik. Perkalian 7,483 × 0,34091 menghasilkan sekitar 2,55 permintaan aktif. Setelah memasukkan jeda satu detik, 7,483 × (0,34091 + 1) menghasilkan sekitar 10,03 pengguna. Sebagian besar waktu dalam siklus pengguna dihabiskan untuk menunggu tindakan berikutnya. Deviasi pada tabel dihitung sebelum pembulatan.

Pada PERF-21 ada 445 permintaan yang dimulai dan 449 yang selesai dalam jendela pengamatan. Sebagian panggilan melewati batas jendela. Karena itu, jumlah sampel p95 berdasarkan waktu mulai dapat berbeda dari jumlah respons selesai untuk perhitungan X.

### Menjalankan Little’s Law

Gunakan prasyarat Milestone 17. Eksekusi penuh mencakup smoke. Tambahkan `-SmokeOnly` untuk memeriksa lingkungan saja.

```powershell
./tests/Performance/run.ps1 -LittleLaw
```

Untuk mengolah ulang data mentah tanpa menjalankan k6, ganti `ID_EKSEKUSI` dengan direktori hasil PERF-19–21.

```powershell
node tests/Performance/little-report.cjs reports/performance/ID_EKSEKUSI
```

## Bab 7 — Advanced Performance Testing

PERF-04–18 dan PERF-22–25 menguji pengaruh ukuran data, jumlah pengguna serentak, lamanya beban, dan jumlah proses pembangkit beban. Saat demo, bandingkan [konsistensi transaksi](#milestone-18), [waktu pemulihan setelah lonjakan](#milestone-19), dan [kestabilan selama 15 menit](#milestone-20). Respons yang benar tetap dapat melewati batas waktu yang ditargetkan.

## Milestone 17

**Uji beban dan volume data.** Pertanyaan untuk demo adalah apakah waktu respons berubah saat lebih banyak pengguna membaca forum, dan apakah dampaknya sama ketika data bertambah. Bandingkan kolom dalam satu laporan untuk melihat pengaruh beban, lalu bandingkan baris yang sama pada jumlah VU yang sama di tiga laporan untuk melihat pengaruh volume.

### Lingkungan dan cara mengukur

[Nginx](tests/Performance/nginx.conf) membagi permintaan ke empat proses PHP FastCGI di loopback pada port 9181–9184. Runner memeriksa empat PID yang dikembalikan Laravel terhadap PID yang diluncurkan sebelum menjalankan k6. Server HTTP tetap di port 8792 dan instans MySQL khusus uji di port 33816. Pengujian ulang PERF-01–03 memakai data asli Milestone 16, satu VU, dan tiga putaran 30 detik per skenario.

| [Baseline empat worker](reports/performance/baseline-workers.html) | p95 putaran 1 | p95 putaran 2 | p95 putaran 3 | Ambang |
|---|---:|---:|---:|---:|
| PERF-01 · Login dan dashboard | **1.901 ms** | 1.240 ms | 1.161 ms | < 1.500 ms |
| PERF-02 · Explore | 394 ms | 397 ms | 466 ms | < 1.000 ms |
| PERF-03 · Detail postingan | 255 ms | 260 ms | 252 ms | < 1.000 ms |

Ketiga smoke test dan seluruh 281 pemeriksaan HTTP serta isi lulus. Delapan dari sembilan pengukuran baseline memenuhi ambang. PERF-01 putaran pertama melampaui ambang meski autentikasi berhasil. Waktu itu mencakup tiga permintaan. Satu putaran yang lebih lambat belum cukup untuk menyimpulkan penyebabnya.

[Seeder volume](tests/Performance/volume.php) menggunakan basis data baru untuk setiap ukuran. Jumlah topik dan postingan bertambah bersama sehingga masing-masing topik tetap berisi 20 postingan. Ukuran diskusi pendek dan panjang juga tetap. Pengujian ini mengukur dampak gabungan pertumbuhan data, bukan dampak satu tabel saja.

| Data | Pengguna | Topik | Postingan | Komentar | Suara |
|---|---:|---:|---:|---:|---:|
| [Kecil](reports/performance/load-small.html) | 20 | 10 | 200 | 500 | 1.000 |
| [Sedang](reports/performance/load-medium.html) | 100 | 50 | 1.000 | 3.000 | 5.000 |
| [Besar](reports/performance/load-large.html) | 500 | 100 | 2.000 | 10.000 | 20.000 |

[Skrip k6](tests/Performance/load.js) menjalankan delapan variasi dari lima skenario dalam satu campuran aktivitas baca. Setiap pengguna virtual (VU) memulai dari posisi berbeda dalam urutan yang sama dan menunggu satu detik setelah setiap permintaan. Setiap tahap memakai akun dan sesi tersendiri per VU. Login dilakukan saat persiapan, di luar metrik latensi dan jumlah permintaan baca yang dilaporkan.

| ID | Operasi | Pemeriksaan isi |
|---|---|---|
| PERF-04 | Home | Semua 20 postingan berasal dari topik yang diikuti akun tersebut. |
| PERF-05 | Popular | Semua topik pada halaman pertama sesuai genre pilihan akun. |
| PERF-06 | Explore | Halaman acak berisi 20 tautan berbeda. Opsi Date menampilkan 20 judul terbaru dalam urutan yang benar. |
| PERF-07 | Pencarian | Kata kunci yang cocok menghasilkan 20 judul relevan. Pencarian tanpa kecocokan tetap menampilkan wadah daftar kosong. |
| PERF-08 | Detail diskusi | Isi postingan sesuai target dan jumlah komentar yang tampil tepat 2 atau 40. |

Setelah smoke untuk delapan variasi, [runner beban](tests/Performance/load.ps1) menjalankan 1 VU selama 30 detik, 5 VU selama 45 detik, kemudian 10 VU selama 45 detik. Tiap variasi harus memiliki sampel, seluruh cek isi harus lulus, tingkat respons selain HTTP 200 harus di bawah 1%, dan p95 harus di bawah 1.000 ms. Satu variasi yang melewati batas membuat skenario terkait gagal pada kondisi tersebut. Sampel kecil menghasilkan p95 yang sensitif terhadap satu permintaan lambat.

### Hasil uji beban dan volume

Setelah statistik diperbarui, **1.529 permintaan baca** menghasilkan 0% kegagalan HTTP dan semua cek isi lulus. Seluruh 72 kombinasi memenuhi ambang (8 variasi × 3 tahap beban × 3 ukuran data). Angka ini tidak mencakup login dan smoke. Tabel berikut menampilkan p95 dalam milidetik pada 10 VU, dibulatkan ke milidetik terdekat.

| Variasi | Kecil | Sedang | Besar |
|---|---:|---:|---:|
| PERF-04 · Home | 566 | 704 | 537 |
| PERF-05 · Popular | 488 | 616 | 733 |
| PERF-06 · Explore acak | 469 | 511 | 689 |
| PERF-06 · Explore berdasarkan tanggal | 541 | 558 | 589 |
| PERF-07 · Pencarian dengan hasil | 468 | 629 | 638 |
| PERF-07 · Pencarian kosong | 329 | 339 | 552 |
| PERF-08 · 2 komentar | 410 | 581 | 488 |
| PERF-08 · 40 komentar | 736 | 859 | 843 |

Untuk demo, bandingkan dua baris terakhir. Pada 10 VU, diskusi 40 komentar memiliki p95 lebih tinggi pada ketiga ukuran data. Nilai tertinggi adalah 859 ms pada data sedang. Tahap 1 VU hanya menghasilkan 2–3 sampel per variasi. Tiap kombinasi diuji dalam satu tahap sehingga hasil ini belum menetapkan kapasitas maksimum atau penyebab perlambatan.

### Pengaruh persiapan data

Pada eksekusi pertama setelah memasukkan data, **lima dari delapan permintaan smoke data besar mencapai batas waktu 12 detik**. Popular, Explore acak, kedua variasi pencarian, dan diskusi pendek tidak selesai tepat waktu. Runner menghentikan pengujian sebelum menambah beban. Pada data sedang, p95 Popular dan Explore acak pada 1 VU mencapai 2.303 ms dan 2.050 ms. [Catatan eksekusi awal](MILESTONES.md#catatan-milestone-17) menyimpan tautan ke bukti awal.

Untuk perbandingan berikutnya, runner menjalankan `ANALYZE TABLE` sesudah memasukkan data ke tujuh tabel MySQL uji pada **semua ukuran**. Perintah ini memperbarui statistik yang dipakai MySQL untuk memilih rencana eksekusi. Kode aplikasi, indeks, kueri Laravel, batas waktu 12 detik, dan ambang p95 tetap sama. Pada pengulangan data besar, seluruh permintaan smoke selesai dalam 221–453 ms. Perbedaan ini layak ditelusuri lebih lanjut karena kondisi cache dan beban mesin juga dapat berubah antareksekusi.

### Menjalankan Milestone 17

Gunakan persiapan Milestone 16 dan pastikan `php-cgi.exe` tersedia di direktori PHP CLI. Lokasi bawaan Nginx adalah `C:/laragon/bin/nginx/nginx-1.22.0/nginx.exe` dan dapat diganti dengan parameter `-Nginx`. Jalankan perintah berikut satu per satu karena semua memakai port yang sama.

```powershell
# Ulangi smoke dan baseline PERF-01–03 pada empat worker
./tests/Performance/run.ps1 -MultiWorker
# Uji cepat seluruh variasi baru
./tests/Performance/run.ps1 -Volume small -RefreshStats -SmokeOnly
# Jalankan setiap ukuran secara terpisah
./tests/Performance/run.ps1 -Volume small -RefreshStats
./tests/Performance/run.ps1 -Volume medium -RefreshStats
./tests/Performance/run.ps1 -Volume large -RefreshStats
# Ganti ketiga ID dengan nilai Run dari masing-masing eksekusi lengkap
node tests/Performance/compare.cjs ID_KECIL ID_SEDANG ID_BESAR
```

[Pembuat laporan](tests/Performance/load-report.cjs) menyimpan hasil tiap tahap di direktori eksekusi. Jika hanya ambang latensi yang terlewati, runner menyelesaikan tahap lain dan membuat laporan sebelum mengembalikan status gagal. Jika isi respons salah, hentikan evaluasi performa dan periksa JSON tahap tersebut. Hilangkan `-RefreshStats` untuk mengulang kondisi awal dengan pengaturan statistik bawaan. [Tabel perbandingan](reports/performance/comparison.html) memerlukan tiga eksekusi lengkap dengan metode persiapan yang sama.

## Milestone 18

**Transaksi dan konsistensi MySQL.** Buka [laporan transaksi](reports/performance/transactions.html) dan [skenario k6](tests/Performance/transactions.js) berdampingan. Tabel pertama menunjukkan waktu respons. Tabel kedua membandingkan baris aktual dengan baris yang diharapkan. Klik judul kolom untuk melihat bukti JSON.

Setiap tahap memakai 1, 5, atau 10 pengguna virtual (VU) dan empat worker PHP. Tiap VU menjalankan tiga putaran berisi sembilan permintaan per putaran. Setiap pasangan pengirim dan penerima memiliki akun dan sesi Laravel terpisah. Login serta pengambilan token CSRF dilakukan saat persiapan. Antarputaran ada jeda satu detik. Pada setiap putaran, pengguna dalam tahap yang sama memberi suara dan berkomentar pada postingan yang sama.

| Skenario | Tindakan | Bukti yang diperiksa |
|---|---|---|
| PERF-09 · Vote | Beri upvote lalu ubah menjadi downvote. | Respons JSON menunjukkan perubahan. Setiap pasangan pengguna dan postingan hanya menyimpan satu downvote. |
| PERF-10 · Follow | Ikuti, tinggalkan, lalu ikuti kembali topik selama tiga putaran. | Status JSON berturut-turut benar, salah, benar. Setiap pengguna memiliki satu relasi akhir. |
| PERF-11 · Komentar | Tulis komentar dengan penanda tahap, pengguna, dan putaran. | Pengalihan menuju komentar baru. Penulis, postingan, isi, dan status komentar utama sesuai. |
| PERF-12 · Pesan | Kirim pesan dan buka percakapan dari sesi penerima. | Pesan baru muncul dan ditandai dibaca. Pesan kontrol dari pengirim lain tetap belum dibaca. |
| PERF-13 · Notifikasi | Buka daftar, pilih notifikasi upvote, lalu periksa daftar lagi. | Tujuan pengalihan sesuai postingan. Notifikasi yang dibuka hilang dan penanda baca berubah hanya untuk target yang diharapkan. |

[Seeder](tests/Performance/transactions-seed.php) memisahkan akun dan target setiap tahap di satu basis data baru. [Pemeriksa MySQL](tests/Performance/verify.php) membandingkan seluruh kombinasi nilai kolom yang relevan beserta frekuensinya sebelum tes dan setelah setiap tahap. Angka pada laporan bersifat kumulatif. Baris kurang, berlebih, ganda, atau salah sasaran menyebabkan pemeriksaan gagal walaupun jumlah totalnya sama.

### Hasil transaksi dan konsistensi

Kelima skenario lulus pada ketiga tahap. Dari 432 permintaan terukur (27, 135, dan 270), seluruh pemeriksaan respons lulus dan tidak ada kesalahan HTTP. Tabel menunjukkan p95 dalam milidetik untuk setiap kelompok permintaan. Jika ada dua angka, urutannya mengikuti nama operasi.

| ID | Operasi | 1 VU | 5 VU | 10 VU |
|---|---|---:|---:|---:|
| PERF-09 | Beri dan ubah suara | 204 | 410 | 583 |
| PERF-10 | Ikuti atau tinggalkan topik | 209 | 320 | 567 |
| PERF-11 | Tambah komentar | 228 | 345 | 580 |
| PERF-12 | Kirim / baca pesan | 212 / 217 | 370 / 340 | 583 / 602 |
| PERF-13 | Daftar / tandai dibaca | 228 / 229 | 328 / 272 | 621 / 622 |

**Demo konsistensi.** Buka [bukti MySQL tahap terakhir](reports/performance/6660a516b2854d78a99a550dbfc78a62/db-10.json). Ada 16 pasangan akun dari tiga tahap (1 + 5 + 10). Setiap pasangan menyelesaikan tiga putaran, sehingga ada 48 downvote, 16 relasi follow, dan 48 komentar. Dari 64 pesan, 48 pesan transaksi telah dibaca dan 16 pesan kontrol tetap belum dibaca. Hal yang sama berlaku untuk 64 upvote pemicu notifikasi. Semua 20 pemeriksaan basis data lulus, yaitu lima kelompok pada empat titik pemeriksaan. Sampel per kelompok hanya 3–6 permintaan pada 1 VU sehingga p95 tahap itu bersifat indikatif.

### Menjalankan transaksi

Gunakan lingkungan empat worker Milestone 17. Jalankan dari direktori utama di PowerShell.

```powershell
# Demo singkat seluruh skenario pada 1 VU
./tests/Performance/run.ps1 -Transactions -SmokeOnly
# Eksekusi lengkap pada 1, 5, dan 10 VU
./tests/Performance/run.ps1 -Transactions
```

[Runner transaksi](tests/Performance/transactions.ps1) memeriksa p95 per kelompok permintaan, dengan target di bawah 1.500 ms untuk tulis dan 1.000 ms untuk baca. Membuka tautan notifikasi mengubah status baca sehingga masuk kelompok tulis. Tingkat kesalahan HTTP harus di bawah 1%, seluruh pemeriksaan respons harus lulus, dan isi MySQL harus cocok. Pengukuran ini tidak menentukan kapasitas maksimum atau perilaku dua permintaan bersamaan dari akun yang sama.

## Milestone 19

**Beban campuran, stress, lonjakan, dan pemulihan.** Buka [laporan kapasitas](reports/performance/capacity.html) bersama [jadwal beban](tests/Performance/capacity.json). Untuk demo, bandingkan p95 baca dan tulis dengan laju permintaan sukses. Respons HTTP yang benar masih bisa melewati batas waktu yang ditetapkan untuk praktikum.

| ID | Profil | Pertanyaan yang diuji |
|---|---|---|
| PERF-14 | 5 VU selama 45 detik | Apakah seluruh jenis aktivitas berjalan dengan benar pada beban normal? |
| PERF-15 | 10, 20, 30, 40, lalu 50 VU masing-masing 20 detik | Pada tingkat berapa ambang waktu pertama kali terlewati? |
| PERF-16 | 5 VU selama 20 detik untuk menurunkan beban, lalu langsung 50 VU selama 20 detik | Apakah aplikasi tetap memenuhi ambang ketika beban naik sepuluh kali lipat? |
| PERF-17 | Kembali ke 5 VU selama 60 detik | Apakah waktu respons dan laju sukses kembali mendekati tahap normal? |

### Cara membaca pengukuran

[Skrip k6](tests/Performance/capacity.js) menjalankan satu rangkaian berkelanjutan pada data sedang dengan empat worker PHP. Setelah statistik MySQL diperbarui, smoke memeriksa 20 tindakan. Sesi untuk 50 akun disiapkan sebelum waktu pengukuran. Tiap pengguna menunggu satu detik setelah setiap tindakan. Jumlah permintaan per detik bergantung pada waktu respons.

Setiap blok 20 tindakan terdiri atas tujuh kunjungan Home atau Explore, lima pembacaan postingan, dua pencarian, dua vote, satu komentar, satu pesan, satu pembukaan notifikasi, dan satu kunjungan topik. Ini adalah campuran simulasi. Perubahan data selama pengukuran dipertahankan di basis data uji yang sama, termasuk saat pemulihan.

- **Latensi dan ketepatan.** Target p95 baca di bawah 1.000 ms, p95 tulis di bawah 1.500 ms, kesalahan HTTP di bawah 1%, serta semua cek respons harus lulus. Pengalihan setelah komentar dan pesan diperiksa tanpa mengikuti pengalihan. Waktu login dan smoke tidak dihitung.
- **Laju sukses.** Permintaan dikelompokkan berdasarkan waktu mulai. Jumlah respons valid pada kelompok itu dibagi durasi tahap. Permintaan yang masih berlangsung saat beban turun diberi waktu penyelesaian sampai 15 detik.
- **Pemulihan.** Setiap jendela 15 detik harus memenuhi kriteria dasar, p95 gabungan maksimal 125% dari PERF-14, dan laju sukses minimal 80% dari PERF-14. Waktu konfirmasi diukur sampai akhir dua jendela berturut-turut yang lulus dan tetap stabil sampai akhir. Tahap transisi awal dapat gagal meskipun sistem akhirnya pulih.
- **Sumber daya.** [Runner](tests/Performance/capacity.ps1) mengambil sampel sekitar sekali per detik untuk proses Nginx, empat PHP FastCGI dan MySQL. CPU adalah rerata persentase terhadap seluruh prosesor logis. Memori adalah puncak jumlah working set dalam MiB, yang dapat menghitung halaman bersama lebih dari sekali. Proses k6 dikecualikan dari angka ini, tetapi berjalan pada mesin yang sama.

### Hasil pengukuran kapasitas

**Dua skenario lulus dan dua gagal.** Semua 1.779 cek respons lulus. Tidak ada kesalahan HTTP dalam 1.879 permintaan, termasuk 100 permintaan persiapan sesi. Kegagalan terjadi karena waktu respons melampaui target.

| Tahap | VU | Permintaan | p95 baca / tulis (ms) | Sukses/detik | CPU | Memori (MiB) | Hasil tahap |
|---|---:|---:|---:|---:|---:|---:|---|
| PERF-14 Campuran | 5 | 175 | 443 / 247 | 3,89 | 7,57% | 221 | Lulus |
| PERF-15 Stress | 10 | 154 | 523 / 491 | 7,70 | 15,54% | 221 | Lulus |
| Stress | 20 | 230 | 2.841 / 759 | 11,50 | 25,68% | 222 | Gagal |
| Stress | 30 | 231 | 5.395 / 1.304 | 11,55 | 26,93% | 222 | Gagal |
| Stress | 40 | 242 | 9.893 / 1.503 | 12,10 | 26,81% | 216 | Gagal |
| Stress | 50 | 214 | 11.845 / 2.351 | 10,70 | 26,72% | 207 | Gagal |
| Transisi | 5 | 53 | 2.051 / 299 | 2,65 | 9,28% | 197 | Gagal |
| PERF-16 Lonjakan | 50 | 258 | 4.868 / 3.653 | 12,90 | 27,33% | 194 | Gagal |
| PERF-17 Pemulihan | 5 | 222 | 422 / 283 | 3,70 | 8,53% | 193 | Lulus |

**PERF-15 gagal** karena tahap 20 VU sudah melewati ambang baca. Tahap 10 VU masih lulus. Beban 11–19 VU belum diuji, sehingga kapasitas maksimum belum diketahui. Transisi 5 VU sebelum lonjakan juga masih lambat. Hasil PERF-16 mencerminkan urutan beban ini.

**PERF-17 lulus setelah 45 detik.** Pada 15 detik pertama, p95 baca masih 1.299 ms. Pada detik 15–30 dan 30–45, p95 gabungan turun menjadi 425 dan 409 ms dengan laju 4,00 dan 3,67 respons valid per detik. Keduanya memenuhi kriteria pemulihan. Jendela terakhir tetap stabil pada 384 ms dan 4,00 respons valid per detik.

### Menjalankan uji kapasitas

Gunakan prasyarat Milestone 17 dan PowerShell dari direktori utama. Batas pengaman adalah 50 VU, waktu tunggu HTTP 12 detik, dan penghentian jika CPU server melebihi 90% atau jumlah working set melebihi 4 GiB selama 10 sampel berturut-turut. k6 juga memeriksa ambang penghentian pada tingkat kegagalan cek kumulatif 5% setelah jeda evaluasi 15 detik.

```powershell
# Cek campuran aktivitas sebelum menaikkan beban
./tests/Performance/run.ps1 -Capacity -SmokeOnly
# Smoke dan empat skenario dalam satu rangkaian
./tests/Performance/run.ps1 -Capacity
```

[Pembuat laporan](tests/Performance/capacity-report.cjs) mengolah sampel k6 dan catatan sumber daya menjadi HTML serta JSON di `reports/performance/<id>/`. Jika batas penilaian terlewati, perintah lengkap mengembalikan status gagal setelah laporan dibuat. Periksa hasil tiap tahap untuk membedakan kegagalan ambang dari kegagalan menjalankan tes.

## Milestone 20

**PERF-18 · Uji ketahanan.** Buka [laporan akhir](reports/performance/final.html) dan pilih rincian per menit. Tujuannya adalah memeriksa apakah waktu respons dan laju permintaan sukses tetap stabil saat pengguna terus membaca dan menulis data.

### Rancangan dan kriteria kelulusan

[Jadwal k6](tests/Performance/endurance.json) memakai campuran sembilan tindakan dari [PERF-14](#milestone-19). Lima pengguna virtual aktif mempertahankan sesi selama 16 menit 30 detik. Dua pengukuran acuan masing-masing 45 detik mengapit uji ketahanan 15 menit. Data yang ditulis tetap tersedia hingga pengukuran akhir. Acuan ini mengulang beban campuran 5 VU, sedangkan baseline PERF-01–03 mengukur alur terpisah pada 1 VU.

1. Pada setiap acuan dan setiap interval lima menit, kelima pengguna harus aktif dan kesembilan tindakan harus terwakili. Semua cek respons harus lulus, kesalahan HTTP di bawah 1%, p95 baca di bawah 1.000 ms dan p95 tulis di bawah 1.500 ms. Target dasar juga berlaku untuk keseluruhan 15 menit.
2. Bandingkan lima menit terakhir dengan lima menit pertama, lalu acuan akhir dengan acuan awal. Mengikuti toleransi pemulihan Milestone 19, p95 gabungan boleh naik maksimal 25% dan laju sukses boleh turun maksimal 20% pada kedua perbandingan.
3. Gunakan sampel CPU, memori dan grafik per menit untuk menelusuri perubahan singkat. Angka per menit tidak menentukan kelulusan. Batas pengaman Milestone 19 tetap berlaku.

### Hasil PERF-18

**Lulus.** Selama 15 menit, seluruh 3.337 permintaan menghasilkan respons valid. p95 baca mencapai 507 ms dan p95 tulis 360 ms. Dengan kedua acuan, ada 3.673 cek yang lulus. k6 mencatat nol kegagalan HTTP dari 3.773 permintaan termasuk 100 permintaan persiapan sesi. Smoke terpisah lulus 20 dari 20 cek.

| Interval | Permintaan | p95 baca / tulis (ms) | p95 gabungan (ms) | Sukses/detik | CPU rata-rata | Memori puncak (MiB) |
|---|---:|---:|---:|---:|---:|---:|
| Acuan awal | 170 | 535 / 316 | 523 | 3,78 | 8,70% | 221 |
| Menit 1–5 | 1.100 | 553 / 394 | 533 | 3,67 | 8,61% | 221 |
| Menit 6–10 | 1.122 | 485 / 349 | 475 | 3,74 | 8,11% | 194 |
| Menit 11–15 | 1.115 | 482 / 356 | 475 | 3,72 | 8,16% | 194 |
| Acuan akhir | 166 | 537 / 399 | 527 | 3,69 | 8,20% | 193 |

Dari lima menit pertama ke lima menit terakhir, p95 gabungan turun 10,74% dan laju sukses naik 1,36%. Dari acuan awal ke acuan akhir, p95 naik 0,89% dan laju sukses turun 2,35%. Kedua perbandingan memenuhi target berdasarkan nilai sebelum pembulatan. [Hasil lengkap](reports/performance/b29d7937b3684ca29f396ffef7b6b8bd/index.html) menunjukkan beban stabil pada 5 VU di mesin lokal. Durasi ini belum cukup untuk menyimpulkan bahwa aplikasi bebas dari kebocoran memori atau stabil selama berjam-jam.

### Menjalankan uji ketahanan

Gunakan prasyarat Milestone 17. Dari PowerShell 7.4 atau lebih baru, jalankan perintah berikut. Pengujian penuh sudah mencakup smoke.

```powershell
./tests/Performance/run.ps1 -Endurance
```

Tambahkan `-SmokeOnly` jika hanya ingin memeriksa 20 tindakan awal. Runner menyiapkan lingkungan terisolasi, memperbarui statistik tabel, dan memeriksa empat worker. Login dan smoke dikecualikan dari pengukuran. Setelah pengukuran lengkap, runner menghasilkan laporan sebelum mengembalikan kode gagal jika ambang terlewati.

[JSON gabungan](reports/performance/final.json) dan [HTML](reports/performance/final.html) memuat hasil PERF-18, laporan Milestone 21 dan 22 yang tersedia secara lokal, serta [ringkasan historis PERF-01–17](tests/Performance/performance-history.json). Hanya PERF-18 yang dijalankan oleh perintah di atas. Tautan laporan lama ditampilkan jika berkas tersedia secara lokal. Untuk membuat ulang laporan dari data tersimpan, ganti `ID_EKSEKUSI` dengan nama direktori hasil.

```powershell
node tests/Performance/endurance-report.cjs reports/performance/ID_EKSEKUSI
```

## Milestone 22

**Bab 7 · Scaling Performance Testing dan Distributed Execution.** Apakah penguji masih mampu menghasilkan beban saat waktu respons meningkat? Untuk demo, buka [laporan akhir](reports/performance/final.html) atau [rincian PERF-22–25](reports/performance/scaling.html). Bandingkan jumlah proses k6 pada total VU yang sama.

### Koordinator, pembangkit beban dan server

```text
PowerShell ── jadwal mulai dan pembagian akun
    ├── k6 worker-0 ──┐
    └── k6 worker-1 ──┴── HTTP → Nginx → 4 worker PHP → MySQL
         ↓ sampel dari setiap proses k6
       Node.js → laporan HTML dan JSON
```

Dalam contoh Locust di kelas, master mengatur worker dan mengumpulkan statistik. Di sini [PowerShell](tests/Performance/scaling.ps1) meluncurkan satu atau dua proses k6 tanpa antarmuka grafis. Semua permintaan beban berasal dari k6. [Node.js](tests/Performance/scaling-report.cjs) menggabungkan data setelah pengujian selesai. Empat worker PHP menangani permintaan di sisi aplikasi. Seluruh proses berjalan di satu komputer sehingga eksperimen ini memperagakan distribusi lokal. Pengujian lintas mesin dan dasbor master langsung belum dicakup.

| Kasus | Profil | Proses k6 | Pembagian akun aktif |
|---|---|---:|---|
| PERF-22 | Beban 10 VU | 1 | member0–9 |
| PERF-23 | Beban 10 VU | 2 | member0–4 dan member5–9 |
| PERF-24 | Stress 50 VU | 1 | member0–49 |
| PERF-25 | Stress 50 VU | 2 | member0–24 dan member25–49 |

Setiap kasus memakai empat worker PHP, data sedang dan sembilan tindakan PERF-14 dengan jeda satu detik. Proses kedua memulai urutan tindakan dari posisi berbeda untuk mengurangi pengulangan tindakan bersamaan. Setelah login, proses menunggu jadwal yang sama. Setiap konfigurasi berjalan 40 detik dengan tambahan waktu penyelesaian hingga 15 detik. Pengujian berurutan memakai satu basis data terisolasi. Perubahan data dan cache dapat memengaruhi tahap berikutnya.

- **Koordinasi** lulus jika setiap proses memakai seluruh jatah VU sesuai rentang akun, waktu mulai setiap proses berjarak maksimal satu detik dari jadwal dan selisih antarproses maksimal 500 ms. Ini adalah toleransi praktikum.
- **Kinerja** memakai ambang Milestone 19. p95 baca harus di bawah 1.000 ms dan tulis di bawah 1.500 ms. Kegagalan HTTP harus di bawah 1%, seluruh cek respons harus lulus dan sembilan tindakan harus terwakili. Kasus hanya lulus jika koordinasi dan kinerja memenuhi target.
- **Agregasi** menggunakan sampel mentah semua proses untuk menghitung p95. RPS dihitung dari seluruh permintaan yang dimulai selama 40 detik dibagi 40, termasuk permintaan yang selesai pada masa tenggang. Login dan smoke dikecualikan. Saat sistem lambat, bandingkan angka ini dengan latensi dan kegagalan HTTP.
- **Sumber daya** diambil sekitar sekali per detik selama beban aktif. CPU setiap proses k6 dan kelompok server dinormalisasi terhadap semua prosesor logis. Memori memakai jumlah working set. Koordinator menghentikan pengujian jika CPU gabungan melebihi 90% atau memori gabungan melebihi 4 GiB selama sepuluh sampel berurutan.

### Hasil distribusi lokal

**Dua kasus lulus dan dua gagal.** Semua 1.428 cek respons lulus tanpa kesalahan HTTP. Koordinasi berhasil pada keempat konfigurasi. Selisih waktu mulai kedua proses k6 sebesar 1 ms pada PERF-23 dan 15 ms pada PERF-25.

| Kasus | Proses × VU | Permintaan | RPS | p95 baca / tulis (ms) | p95 gabungan (ms) | CPU k6 total / server | Hasil |
|---|---|---:|---:|---:|---:|---:|---|
| PERF-22 | 1 × 10 | 291 | 7,275 | 620 / 489 | 608 | 0,27% / 18,49% | Lulus |
| PERF-23 | 2 × 5 | 281 | 7,025 | 746 / 458 | 735 | 0,22% / 19,45% | Lulus |
| PERF-24 | 1 × 50 | 415 | 10,375 | 7.637 / 4.688 | 7.567 | 0,39% / 27,74% | Gagal |
| PERF-25 | 2 × 25 | 441 | 11,025 | 5.209 / 5.433 | 5.242 | 0,16% / 27,41% | Gagal |

**Interpretasi untuk demo.** Pada 10 VU, RPS turun 3,44% dan p95 gabungan naik 20,90% saat memakai dua proses. Pada 50 VU, RPS naik 6,27% dan p95 gabungan turun 30,72%, tetapi p95 tulis justru meningkat. Kedua konfigurasi 50 VU melampaui ambang baca dan tulis.

CPU rata-rata seluruh proses k6 kurang dari 0,40% dari kapasitas 12 prosesor logis pada setiap kasus. Sampel ini tidak menunjukkan saturasi CPU penguji. Satu pengukuran per konfigurasi pada satu komputer belum cukup untuk menentukan penyebab perlambatan atau menyimpulkan bahwa dua proses selalu lebih cepat. Untuk mengisolasi pengaruh mesin penguji, ulangi setiap pasangan beberapa kali dengan urutan bergantian, kondisi awal data yang sama dan mesin pembangkit beban terpisah.

### Menjalankan uji distribusi

Gunakan prasyarat Milestone 17. Tambahkan `-SmokeOnly` untuk memeriksa 20 tindakan awal saja. Eksekusi penuh menjalankan empat kasus sebelum menilai ambang. Jika ada kegagalan ambang, laporan tetap dibuat dan runner mengembalikan kode keluar 1.

```powershell
./tests/Performance/run.ps1 -Scaling
```

Untuk membuat ulang laporan tanpa mengirim permintaan, ganti `ID_EKSEKUSI` dengan nama direktori hasil. [JSON distribusi](reports/performance/scaling.json) memuat rincian per proses. [JSON akhir](reports/performance/final.json) menggabungkannya dengan ringkasan historis dan hasil lokal Milestone 20–21 yang tersedia.

```powershell
node tests/Performance/scaling-report.cjs reports/performance/ID_EKSEKUSI
```

## Milestone 23

### Bab 9 — DevOps Fundamentals dan linting

DevOps menghubungkan pengembangan dan pengoperasian aplikasi melalui tanggung jawab bersama, otomatisasi dan umpan balik. Di WHY?, satu perintah menjalankan pemeriksaan yang sama untuk seluruh tim. Dependensi yang dikunci membantu mengulang pemeriksaan. Laporan memperlihatkan lokasi dan aturan yang perlu ditinjau sebelum perubahan digabungkan.

**Linting** memeriksa kode secara statis. Pemeriksaan sintaks PHP mendeteksi kesalahan penulisan yang menghalangi proses parsing. Pint menilai gaya kode. ESLint mencari pelanggaran aturan JavaScript dan TypeScript. Kompiler TypeScript memeriksa tipe, sedangkan Composer memvalidasi konfigurasi dependensi. Temuan ini dicatat terpisah dari 278 kasus STQA dan enam defect fungsional.

Milestone 23 memperkenalkan pemeriksaan lokal. [Milestone 24](#milestone-24) menjalankan perintah yang sama di GitHub Actions dan menyimpan HTML serta JSON sebagai artifact.

### Menjalankan lint

Dari direktori utama, gunakan Git, PHP CLI dengan Composer dan Node.js seperti lingkungan uji Node 22.18.0. Untuk ESLint 10 pada Node 22 gunakan minimal 22.13. Jalankan tiga perintah instalasi hanya jika dependensi belum tersedia atau lockfile berubah. Chromium, server web dan database tidak diperlukan untuk lint.

```powershell
composer install
npm --prefix tests/UI ci
npm --prefix tests/CI ci --ignore-scripts

npm --prefix tests/CI run lint
$LASTEXITCODE
```

[Runner](tests/CI/lint.cjs) mengambil berkas yang tercatat di Git dan berkas baru yang tidak diabaikan. Ia memeriksa PHP termasuk `artisan`, mengecualikan template Blade, dan memeriksa JavaScript serta TypeScript termasuk konfigurasi dan skrip pengujian. [Konfigurasi ESLint](tests/CI/eslint.config.cjs) membedakan lingkungan browser, Node.js, k6 dan TypeScript. Pint memakai `--test`, ESLint memakai `fix: false`, dan TypeScript memakai `--noEmit`. Semua temuan dibiarkan pada kode asal.

### Hasil lint dan demo

Buka [laporan HTML](reports/lint/index.html) untuk demo dan [ringkasan JSON](reports/lint/summary.json) untuk pemrosesan otomatis. Eksekusi berikutnya mengganti kedua laporan lokal.

| Pemeriksaan | Hasil | Interpretasi |
|---|---|---|
| PHP syntax | PASS | Seluruh 179 berkas lolos `php -l`. |
| Laravel Pint | FAIL | 108 dari 179 berkas melanggar aturan format. Rinciannya 46 di `app/`, 31 di `database/`, 2 di `routes/` dan 29 di `tests/`. |
| Composer | PASS | `composer validate --strict` menerima konfigurasi dan lockfile. |
| ESLint JavaScript | FAIL | Dari 24 berkas, satu pesan `no-unused-vars` untuk `byStart` di [little-report.cjs](tests/Performance/little-report.cjs) baris 64. |
| ESLint TypeScript | FAIL | Dari 17 berkas, satu pesan `@typescript-eslint/no-unused-vars` untuk `page` di [discovery.spec.ts](tests/UI/specs/discovery.spec.ts) baris 60. |
| TypeScript | PASS | Kompilasi dengan [tsconfig Playwright](tests/UI/tsconfig.json) tidak menemukan kesalahan tipe. |
| actionlint | SKIP pada Milestone 23 | Saat itu belum ada workflow. Pada Milestone 24 pemeriksaan YAML sudah berjalan. |

**Contoh penjelasan saat demo.** Tunjukkan hasil PHP syntax dan Pint berdampingan. Berkas PHP dapat dibaca dengan benar meskipun formatnya melanggar aturan. Lalu tunjukkan parameter `page` di tes Playwright. Tipe parameter valid, tetapi ESLint menemukan bahwa parameter tersebut tidak digunakan. Temuan itu sendiri belum membuktikan kesalahan perilaku aplikasi.

**Kode keluar** 0 berarti semua pemeriksaan yang dijalankan lulus, 1 berarti ada temuan, dan 2 menunjukkan masalah eksekusi alat atau konfigurasi runner. Eksekusi ini menghasilkan **1** dengan tiga PASS, tiga FAIL dan satu SKIP. Pemeriksaan berikutnya tetap berjalan meskipun pemeriksaan sebelumnya menemukan masalah. Periksa bagian ERROR jika alat tidak tersedia.

## Milestone 24

### Bab 9 — GitHub Actions

[Workflow STQA Lint](.github/workflows/lint.yml) menjalankan satu job di Ubuntu 24.04. Tujuannya agar anggota tim mendapatkan laporan yang terkait dengan commit yang diperiksa, tanpa mengubah kode aplikasi.

| Aktivitas | Apakah workflow dipicu? |
|---|---|
| Push ke `stqa-1` | Ya |
| Pull request dibuka, dibuka kembali atau diperbarui dengan tujuan `stqa-1` | Ya, GitHub memeriksa hasil penggabungan sementara jika dapat dibuat |
| Push ke `master` atau branch lain | Tidak melalui event push. Perubahan pada PR aktif menuju `stqa-1` dapat memicu event PR. |
| Pull request menuju `master` | Tidak melalui event PR |

Filter memakai nama persis `stqa-1`. Tab Actions tetap berada di tingkat repository. Workflow ini tidak memiliki pemicu manual atau terjadwal. Izin token dibatasi pada pembacaan isi repository. Checkout tidak menyimpan kredensial Git.

### Alur demo GitHub Actions

1. Buka YAML dan tunjukkan `on`, `jobs`, `runs-on` serta `steps`. Runner memasang PHP 8.4, Composer 2, Node.js 22.18.0, Go 1.25 dan actionlint 1.7.9. Cache npm mengikuti lockfile UI dan CI. Instalasi tidak menjalankan skrip aplikasi.
2. Di [Actions repository](https://github.com/ChristopherJ123/Proyek_WFD_Kelompok_8/actions), pilih **STQA CI** lalu job lint dan cocokkan branch serta commit. Buka job **Pemeriksaan kualitas kode**. Langkah lint menjalankan `npm --prefix tests/CI run lint` tanpa auto-fix.
3. Periksa hasil langkah lint dan unggah secara terpisah. Kondisi `always()` membuat langkah unggah tetap dijadwalkan setelah lint gagal. Jika instalasi gagal dan lint dilewati, laporan tidak tersedia. Temuan lint tetap membuat job merah.
4. Pada halaman ringkasan eksekusi, unduh artifact `lint-<SHA>-<percobaan>`. Ekstrak ZIP, buka `index.html` untuk rincian dan `summary.json` untuk data terstruktur. Masa simpan yang diminta 14 hari. File laporan lokal tetap diabaikan Git.

### Verifikasi lokal

Jika actionlint belum tersedia di PATH, gunakan Go untuk memasangnya di direktori alat lokal. Jalankan dari direktori utama setelah [persiapan lint](#menjalankan-lint).

```powershell
$previousGoBin = $env:GOBIN
try {
    $env:GOBIN = Join-Path (Resolve-Path tests/CI).Path 'tools'
    go install github.com/rhysd/actionlint/cmd/actionlint@v1.7.9
} finally {
    $env:GOBIN = $previousGoBin
}
npm --prefix tests/CI run lint
```

**Hasil lokal** sebanyak empat PASS dan tiga FAIL. actionlint lulus untuk satu workflow. Pint masih melaporkan 108 berkas dan ESLint menemukan satu pesan JavaScript serta satu TypeScript. Kode keluar 1 sesuai dengan temuan tersebut. Jika muncul ERROR atau laporan tidak terbentuk, periksa log instalasi dan alat sebelum menyimpulkan penyebab kegagalan. Pengulangan lint tidak menambah jumlah kasus STQA.

## Milestone 25

### Bab 10 — Continuous Integration

Continuous Integration (CI) memeriksa perubahan secara otomatis agar tim mendapat umpan balik saat mengintegrasikan kode. [STQA CI](.github/workflows/ci.yml) berjalan untuk push ke `stqa-1` dan pull request yang menargetkan `stqa-1`. [STQA Lint](.github/workflows/lint.yml) dipanggil sebagai workflow yang dapat digunakan ulang sejak Milestone 26. Deployment QA sementara dibahas di [Milestone 28](#milestone-28).

**Cara kerja.** GitHub Actions membuat lima job melalui matrix dengan `fail-fast: false`. Setiap job menggunakan runner Ubuntu 24.04 terpisah dan izin baca isi repository. Kegagalan satu kelompok tidak membatalkan kelompok lain. PHP 8.4 dan Composer menyiapkan Laravel. Node.js 22.18.0 digunakan untuk Playwright dan Vite. Pest dan Behat memakai SQLite di memori. Playwright menjalankan Chromium dengan satu worker dan database SQLite khusus di direktori runtime uji.

| Job | Cakupan dan acuan sebelum CI | Bukti di artifact |
|---|---|---|
| `pest-coverage` | 63 tes unit service, 62 lulus. DEF-002 gagal. Xdebug mengukur 97/97 baris pada delapan service. | `junit.xml`, `clover.xml`, `html/index.html` |
| `pest-regression` | 42 tes isolasi dan 24 tes HTTP. Dari 66 tes, 64 lulus. DEF-001 dan DEF-002 gagal pada tes HTTP. | `junit.xml` |
| `behat` | 37 skenario, 35 lulus. Dua skenario gagal pada DEF-001 dan DEF-002. | `index.html`, `results.json`, `execution.txt`, direktori `junit/` |
| `playwright` | 81 tes, 77 lulus. Cari UI-NAV-08, UI-POST-03, UI-DM-08 dan UI-NOTIF-07. | HTML, JUnit, JSON dan bukti kegagalan di `test-results/` |
| `frontend` | Vite menjalankan `npm run build`. Job memeriksa keberadaan hasil build CSS dan JavaScript yang dirujuk manifest. | `manifest.json` dan aset hasil build |

Tes unit service hanya dijalankan dalam job cakupan. Kedua job Pest mencakup 129 tes unik. Build frontend dihitung sebagai pemeriksaan terpisah. Pengulangan melalui CI tidak menambah total 247 tes fungsional dan 25 skenario kinerja. k6 tetap dijalankan pada lingkungan performa tersendiri.

Pada eksekusi pertama, build Vite gagal dan Playwright belum menjalankan tes. Lockfile yang dibuat di Windows tidak memuat tiga paket biner Linux. Job frontend dan Playwright memasang paket Linux untuk Rollup, esbuild dan Lightning CSS sesuai versi pustaka induk setelah `npm ci`. Opsi `--no-save` mempertahankan konfigurasi dependensi proyek.

### Demo pipeline

1. Buka [daftar eksekusi STQA CI](https://github.com/ChristopherJ123/Proyek_WFD_Kelompok_8/actions/workflows/ci.yml). Pilih commit di `stqa-1`, lalu tunjukkan lima job dan statusnya.
2. Buka ringkasan hasil setiap job tes. [Pembaca JUnit](tests/CI/summarize.py) menghitung kasus, kegagalan, dan tes yang dilewati dari XML aktual. Untuk `pest-coverage`, jumlah baris yang tercakup berasal dari Clover. Bandingkan dengan acuan pada tabel sebelum menyimpulkan penyebab kegagalan.
3. Di bagian **Artifacts**, unduh ZIP bernama `<job>-<SHA>-<percobaan>`. Ekstrak sebelum membuka HTML. Kondisi `always()` menjalankan langkah ringkasan dan unggah setelah tes gagal. Masa simpan yang diminta 14 hari. Jika instalasi atau runner gagal sebelum menghasilkan berkas, periksa langkah pertama yang gagal.
4. Tunjukkan contoh DEF-002 pada laporan unit, HTTP dan Behat. Satu masalah dapat terlihat pada tiga tingkat pengujian. Hasil merah tetap dipertahankan. Lihat evaluasi otomatis di [Milestone 26](#milestone-26). Periksa nama kasus, dataset dan assertion terhadap [tabel temuan](#temuan).

Untuk reproduksi lokal, gunakan [isolasi SQLite](#isolasi-basis-data-untuk-pest-dan-behat) dan [perintah pengujian](#perintah-pengujian). Untuk memeriksa build, jalankan `npm ci` lalu `npm run build` dari direktori utama. Workflow menggunakan pemicu GitHub. Perintah lokal tidak mengunggah artifact ke GitHub.

## Milestone 26

### Quality Gates dan Defect Baseline

**Apakah ada regresi baru?** dan **apakah aplikasi siap dirilis?** adalah dua pertanyaan berbeda. [STQA CI](.github/workflows/ci.yml) tetap meneruskan status gagal dari setiap runner. Job **Evaluasi regresi** membandingkan laporan dengan [baseline](tests/CI/baseline.json). Job **Kesiapan rilis** memblokir rilis jika pengujian, lint, build atau evaluasi tidak lulus. Tidak ada deployment pada tahap ini.

| Kondisi | Evaluasi regresi | Dampak |
|---|---|---|
| Seluruh 247 kasus tersedia dan hasilnya cocok dengan acuan | PASS jika lint, cakupan dan build juga sesuai | Sembilan kegagalan tetap tercatat sebagai FAIL. Rilis diblokir. |
| Kasus yang biasanya lulus gagal, pesan assertion berubah, tes hilang, duplikat, dilewati atau error | FAIL | Periksa bukti tiap suite dan masalah di ringkasan. |
| Defect kini lulus, kasus baru lulus atau pelanggaran lint hilang | REVIEW | Tinjau perubahan sebelum memperbarui baseline. Job tetap merah sampai ditinjau. |
| Pelanggaran lint baru, laporan wajib hilang, cakupan turun atau aset build tidak tersedia | FAIL | Periksa langkah penyebabnya. Kesalahan lingkungan juga dapat menghalangi evaluasi. |

**Acuan fungsional.** Identitas kasus mencakup suite, kelas atau berkas, nama tes dan dataset bila tersedia. [Evaluator](tests/CI/gate.py) memeriksa potongan pesan assertion untuk sembilan kegagalan dari enam defect. Misalnya, DEF-002 pada HTTP harus menunjukkan dua baris laporan saat ekspektasinya satu. Nama tes yang sama dengan jenis kegagalan berbeda tetap memerlukan investigasi. Ringkasan memisahkan masalah baru dan perubahan yang perlu ditinjau. Masalah baru mendapat prioritas jika keduanya muncul.

**Acuan lint dan build.** Pint dibandingkan per berkas dan aturan. ESLint juga membandingkan isi pesan. Jumlah kemunculan diperhitungkan. Pada Windows audit lokal mencatat 108 berkas Pint. Salinan Git memakai LF untuk `ModerationNotificationTest.php`, sehingga pelanggaran `line_ending` di salinan CRLF lokal tidak masuk acuan Ubuntu. Acuan awal mencakup 107 berkas Pint dan dua pesan ESLint. Clover harus melaporkan minimal delapan berkas dan 97 baris service dengan cakupan 100%. Gate memeriksa manifest dan hasil build JS serta CSS.

### Demo hasil gabungan

1. Pilih satu [eksekusi STQA CI](https://github.com/ChristopherJ123/Proyek_WFD_Kelompok_8/actions/workflows/ci.yml). Lint kini berjalan melalui `workflow_call` dalam eksekusi yang sama. Filter push dan tujuan PR tetap persis `stqa-1`.
2. Bandingkan status job tes, lint dan frontend dengan **Evaluasi regresi**. Buka **Summary** untuk melihat hasil per suite, ID defect dan temuan baru. Unduh artifact `gates-<SHA>-<percobaan>` untuk membaca `summary.md` atau mengolah `summary.json`. Laporan tiap alat tetap tersedia terpisah.
3. Tunjukkan **Kesiapan rilis**. Walaupun evaluasi regresi lulus, satu job tes atau lint yang gagal tetap memblokir rilis. Untuk mengulang, jalankan ulang **semua job** agar bukti berasal dari SHA dan nomor percobaan yang sama.

Uji aturan secara lokal dengan `python tests/CI/test_gate.py`. Sembilan tes ini memakai laporan sementara dan tidak menambah jumlah tes aplikasi. Untuk memutar ulang evaluasi, ekstrak enam artifact masukan ke direktori masing-masing sesuai nama artifact di dalam `evidence/`, lalu jalankan `python tests/CI/gate.py evidence "-<SHA>-<percobaan>"`. Hasil lokal tersimpan di `reports/ci/`.

**Pemeliharaan baseline.** Tinjau bukti sebelum mengubah acuan. Catat alasan dan ID defect pada perubahan yang disetujui. Jangan memperbarui acuan otomatis dari hasil terbaru. Perubahan nama tes atau format pesan dari alat pengujian juga perlu diperiksa.

## Milestone 27

### Bab 10 — Continuous Delivery

Continuous Delivery menyiapkan paket yang dapat ditinjau dan dipromosikan melalui persetujuan manusia. Di WHY?, targetnya adalah **kandidat khusus QA**. Tim dapat memeriksa aplikasi dengan defect yang sudah dikenal sambil mempertahankan semua hasil tes merah. Persetujuan QA tidak mengizinkan rilis produksi dan tidak menjalankan server publik.

| Tahap pada [STQA CI](.github/workflows/ci.yml) | Syarat dan hasil |
|---|---|
| Evaluasi regresi | Gunakan hasil dari commit dan percobaan yang sama. FAIL, REVIEW, atau bukti wajib yang hilang menghentikan pembuatan kandidat. |
| Paket dan validasi QA | Hanya untuk push ke `stqa-1`. Job memakai aset Vite yang telah diuji dan dependensi produksi dari `composer.lock`. Pull request tetap menjalankan CI tanpa promosi QA. |
| Persetujuan manual QA | Environment `stqa-qa` menunggu keputusan reviewer. Setelah disetujui, job menghitung ulang SHA-256 dan memeriksanya terhadap nilai dari job pengemasan sebelum menyalin paket menjadi `qa-approved`. |
| Kesiapan rilis | Gate produksi berjalan terpisah. Tes atau lint yang gagal tetap memblokir rilis meskipun kandidat QA disetujui. |

**Isi dan validasi.** [Pembuat paket](tests/CI/candidate.py) mengambil sumber dari commit Git, termasuk kode aplikasi, konfigurasi, migrasi, tampilan, rute dan berkas publik. Composer memasang dependensi tanpa paket pengembangan di direktori sementara. ZIP menyertakan direktori runtime kosong. Berkas lingkungan, log, database lokal, unggahan pengguna, cache konfigurasi, laporan dan tes proyek dikecualikan. Paket memerlukan konfigurasi environment, kunci aplikasi dan database tersendiri sebelum digunakan.

Validasi memeriksa integritas ZIP, berkas wajib, versi dependensi produksi, manifest Vite serta aset yang dirujuk. Runner mengekstrak paket ke direktori baru lalu menjalankan `php artisan --version`. Ini memeriksa apakah Laravel dapat dimuat. Pemeriksaan HTTP setelah deployment dijalankan di Milestone 28. Jalankan `python tests/CI/test_candidate.py` untuk menguji lima aturan paket tanpa memasang aplikasi.

### Demo persetujuan manual

1. Buka [Actions · STQA CI](https://github.com/ChristopherJ123/Proyek_WFD_Kelompok_8/actions/workflows/ci.yml), pilih push terbaru dari `stqa-1` dan cocokkan SHA. Tunjukkan perbedaan antara **Evaluasi regresi**, **Kesiapan rilis** dan **Paket dan validasi QA**.
2. Unduh artifact `qa-candidate-<SHA>-<percobaan>`. Ekstrak ZIP luar dari GitHub. Baca `validation.json` untuk melihat identitas commit, status validasi, temuan lint, daftar kegagalan yang dikenal dan status produksi. Paket aplikasi bernama `why-qa-<SHA>.zip`.
3. Di direktori hasil ekstraksi, jalankan perintah berikut. Bandingkan hash ZIP aplikasi dengan ringkasan job pengemasan di GitHub dan berkas `SHA256SUMS`.

```powershell
Get-Content validation.json
Get-FileHash -Algorithm SHA256 -Path .\why-qa-*.zip
Get-Content SHA256SUMS
```

4. Reviewer `ChristopherJ123` membuka **Review deployments**, memilih `stqa-qa`, lalu memilih **Approve and deploy** untuk promosi QA atau **Reject** untuk menolak. Nama tombol mengikuti GitHub. Job hanya memverifikasi dan mengunggah ulang paket yang sama. Sebelum disetujui, artifact `qa-approved` belum tersedia.
5. Setelah persetujuan dan verifikasi berhasil, cocokkan checksum pada `qa-approved-<SHA>-<percobaan>` dengan kandidat awal. Kedua artifact meminta retensi 30 hari. Untuk memperbarui kandidat setelah perubahan, jalankan ulang seluruh pipeline agar nomor percobaan bukti konsisten.

Aturan reviewer disimpan di [pengaturan environment GitHub](https://github.com/ChristopherJ123/Proyek_WFD_Kelompok_8/settings/environments), di luar Git. Environment ini hanya menerima branch `stqa-1`. Reviewer dapat menyetujui eksekusi yang dipicunya sendiri untuk demo. Admin tidak dapat melewati aturan. Saat memindahkan repository, siapkan kembali aturan ini sebelum mengaktifkan promosi QA.

## Milestone 28

### Bab 10 — Deployment otomatis ke lingkungan QA sementara

Milestone 27 menghasilkan paket yang ditinjau manusia. Setelah persetujuan, langkah deployment QA berjalan otomatis. Proyek ini mendemonstrasikan mekanisme Continuous Deployment pada lingkungan sementara. Publikasi ke produksi tetap diblokir. Tidak ada URL aplikasi publik atau server yang terus berjalan setelah pengujian.

**Paket yang diuji.** [Persetujuan Milestone 27](https://github.com/ChristopherJ123/Proyek_WFD_Kelompok_8/actions/runs/52464981468) menghasilkan [artifact qa-approved](https://github.com/ChristopherJ123/Proyek_WFD_Kelompok_8/actions/runs/52464981468/artifacts/18120363771) untuk commit aplikasi `4895458`. Commit workflow bisa lebih baru. [Identitas paket](tests/CI/approved.json) menyimpan SHA lengkap, nomor eksekusi, percobaan dan checksum ZIP aplikasi.

### Dua cara memicu deployment

1. **Paket yang sudah disetujui.** Push ke `stqa-1` yang mengubah `approved.json`, `deploy.py` atau `deploy-qa.yml` memicu [STQA Temporary QA](https://github.com/ChristopherJ123/Proyek_WFD_Kelompok_8/actions/workflows/deploy-qa.yml). Workflow memeriksa sumber eksekusi di GitHub dan mengambil paket yang dirujuk. Jalur ini memungkinkan demo menggunakan persetujuan yang sudah ada.
2. **Paket baru.** [STQA CI](.github/workflows/ci.yml) memanggil [workflow deployment](.github/workflows/deploy-qa.yml) setelah job persetujuan berhasil pada push ke `stqa-1`. Jalur ini memakai SHA, checksum dan artifact dari eksekusi baru. Pull request tidak menjalankan deployment. Persetujuan sebelumnya tidak berlaku untuk kandidat baru.

Runner mengunduh `qa-approved` tanpa menjalankan Composer atau membangun ulang aset Vite. [Skrip deployment](tests/CI/deploy.py) memeriksa metadata, SHA-256, daftar berkas dan jumlah berkas sebelum mengekstrak ZIP. Skrip membuat kunci sementara, memigrasikan SQLite baru, menambahkan satu postingan uji dan membuka server PHP pada port lokal yang tersedia. Setelah tes, proses PHP dihentikan dan direktori sementara dihapus, termasuk saat assertion gagal.

### Enam pemeriksaan setelah deployment

| ID | Bukti kelulusan | Hasil lokal pada paket 4895458 |
|---|---|---|
| DEP-01 | Proses PHP menerima koneksi di loopback dan Artisan memuat Laravel 12.15.0 | PASS |
| DEP-02 | GET `/up` menghasilkan HTTP 200 dengan teks `Application up` | PASS |
| DEP-03 | GET `/login` menghasilkan HTTP 200 dan formulir POST berisi token CSRF, akun dan kata sandi | PASS |
| DEP-04 | GET `/explore` menghasilkan HTTP 200 dan judul unik postingan uji muncul dalam daftar | PASS |
| DEP-05 | CSS dan JavaScript dirujuk halaman login, dapat diunduh dan isinya cocok dengan berkas paket | PASS |
| DEP-06 | Koneksi Laravel menunjuk SQLite sementara dan kueri mengembalikan judul postingan yang tepat | PASS |

**Cara membaca hasil.** Buka Summary di GitHub atau unduh artifact `deployment-smoke-<run>-<percobaan>` dengan retensi 14 hari. Periksa `summary.md` dan `summary.json`. Kelulusan memerlukan enam PASS dan pembersihan berhasil. Jika pemeriksaan awal paket gagal, kasus yang belum dijalankan berstatus SKIP dan job gagal. Jika unduhan gagal, periksa ketersediaan artifact sebelum menganalisis aplikasi. Enam PASS tidak membuktikan enam defect lama sudah diperbaiki.

### Reproduksi lokal tanpa build

Siapkan Python 3.10 atau lebih baru dan PHP CLI 8.4 dengan PDO SQLite. Unduh ZIP luar `qa-approved` dari GitHub. Contoh PowerShell dari direktori utama ini memakai salinan yang telah diverifikasi saat Milestone 27. Sesuaikan lokasi unduhan bila perlu.

```powershell
$zip = Get-Item 'reports/delivery/verify-52464981468/qa-approved-4895458a3f9974394eab226ea4952e94866177e7-1.zip'
$inputDir = Join-Path 'reports/delivery' ([guid]::NewGuid().ToString('N'))
Expand-Archive -LiteralPath $zip.FullName -DestinationPath $inputDir
python tests/CI/deploy.py $inputDir tests/CI/approved.json
Get-Content reports/deployment/summary.md -Encoding UTF8
```

ZIP aplikasi di dalam unduhan harus tetap utuh untuk verifikasi. [Laporan lokal](reports/deployment/summary.md) dan [JSON](reports/deployment/summary.json) dihasilkan ulang setiap eksekusi. Jika artifact GitHub kedaluwarsa, gunakan salinan terverifikasi untuk demo lokal atau tunjuk paket lain yang sudah disetujui dengan metadata lengkap.

## Temuan

Semua temuan masih terbuka. Tes tetap memeriksa perilaku yang diharapkan. Satu defect dapat menyebabkan beberapa tes gagal karena setiap tes mengamati tahap yang berbeda.

| ID | Cara reproduksi dan hasil yang diharapkan | Hasil aktual | Tes gagal |
|---|---|---|---|
| DEF-001 | Admin yang juga moderator memblokir pengguna. Identitas admin harus tersimpan. | Permintaan berhasil, tetapi `admin_id` dan `moderator_id` sama-sama kosong. | [HTTP](tests/Feature/Characterization/ModerationNotificationTest.php) dan [BDD](tests/BDD/features/topic_ban.feature) · 2 |
| DEF-002 | Laporkan komentar 10, lalu kirim lagi dengan ID 9 di URL dan 10 di isi permintaan. Sistem seharusnya menolak permintaan kedua dan menyimpan satu laporan. | Service menerima target yang berbeda. HTTP mengembalikan 200 dan dua laporan tersimpan. | [Unit](tests/Unit/Services/ReportServiceTest.php), [HTTP](tests/Feature/Characterization/ReportAnswerAdminTest.php), dan [BDD](tests/BDD/features/reporting.feature) · 3 |
| DEF-003 | Di Explore, pilih Best → Popular → Date, lalu Next. Urutan Date seharusnya bertahan dan hanya Browser basics tersisa. | Halaman kedua menampilkan Best. Parameter pengurutan hilang sehingga [controller](app/Http/Controllers/ExplorePageController.php) memilih urutan acak. Tes berhenti saat memeriksa label. | [UI-NAV-08](tests/UI/specs/discovery.spec.ts) · 1 |
| DEF-004 | Isi judul dan kosongkan isi postingan. Mengikuti petunjuk [Body Text (Optional)](resources/views/register-post.blade.php), pengguna seharusnya bisa menerbitkan tulisan tanpa isi. | Formulir menampilkan pesan bahwa deskripsi wajib diisi. [PostController](app/Http/Controllers/PostController.php) mewajibkan deskripsi. Ketidaksesuaian ini perlu diklarifikasi sebelum menentukan apakah label atau aturan validasi yang harus diubah. | [UI-POST-03](tests/UI/specs/posts.spec.ts) · 1 |
| DEF-005 | Dari Direct Messages, pilih writer di daftar percakapan akun inbox. Riwayat dengan writer seharusnya terbuka. | [Daftar kontak](resources/views/direct-message-menu.blade.php) membuat URL dengan ID numerik. [Model User](app/Models/User.php) mencari berdasarkan username. Tautan menghasilkan HTTP 404 pada data uji. | [UI-DM-08](tests/UI/specs/messaging.spec.ts) · 1 |
| DEF-006 | Setelah Bob memilih jawaban milik artist, notifikasi untuk artist seharusnya menyebut Bob sebagai pemilih jawaban. | [Tampilan notifikasi](resources/views/notifications.blade.php) menampilkan nama penulis komentar, sehingga artist terlihat memilih jawabannya sendiri. | [UI-NOTIF-07](tests/UI/specs/messaging.spec.ts) · 1 |

## Persiapan

Gunakan PowerShell dari direktori utama proyek. Lingkungan yang pernah dipakai mencakup PHP CLI 8.4.2, Composer, Node.js 22.18.0, npm, PDO SQLite, dan GD untuk gambar uji. Xdebug diperlukan untuk mengukur cakupan kode.

```powershell
composer install
if (!(Test-Path .env)) {
    Copy-Item .env.example .env
    php artisan key:generate
}
php --ri gd
npm ci
npm --prefix tests/UI ci
Push-Location tests/UI
npx playwright install chromium --only-shell
Pop-Location
```

Untuk demo dengan jendela browser, jalankan `npx playwright install chromium` di dalam `tests/UI` dan tambahkan `--headed` pada opsi Playwright. Pastikan port `8791` tersedia. Playwright membangun aset Vite dan menyalakan server sendiri.

### Isolasi basis data untuk Pest dan Behat

**Jalankan blok ini di sesi PowerShell baru sebelum menjalankan tes HTTP.** `RefreshDatabase` dapat membangun ulang tabel pada koneksi aktif. Blok ini memilih SQLite di memori dan menghindari konfigurasi Laravel yang tersimpan. Hentikan proses jika koneksi masih mengarah ke basis data pengembangan.

```powershell
$env:APP_ENV = 'testing'
$env:APP_CONFIG_CACHE = 'bootstrap/cache/milestone-test-config.php'
if (Test-Path $env:APP_CONFIG_CACHE) { throw 'Pilih jalur cache konfigurasi uji yang belum digunakan.' }
$env:DB_CONNECTION = 'sqlite'
$env:DB_DATABASE = ':memory:'
$env:DB_URL = ''
$phpOptions = @()
if (-not (php -m | Select-String '^pdo_sqlite$')) {
    $phpOptions = @('-d', 'extension=pdo_sqlite')
}
New-Item -ItemType Directory -Force reports/combined | Out-Null
```

## Perintah pengujian

### Pest dan Xdebug

Gunakan sesi PowerShell yang telah disiapkan di atas. Jalankan perintah sesuai kebutuhan. Perintah terakhir menggabungkan 129 tes regresi, termasuk 24 tes HTTP dengan 22 hasil lulus.

```powershell
# Bab 2
php vendor/bin/pest tests/Unit/Services
.\tests\coverage-services.ps1

# Bab 3
php @phpOptions vendor/bin/pest tests/Feature/TestDoubles tests/Unit/TestDoubles tests/Feature/Patching --compact

# Regresi lengkap
php @phpOptions vendor/bin/pest tests/Feature/TestDoubles tests/Unit/TestDoubles tests/Feature/Characterization tests/Unit/Services tests/Feature/Patching --compact --order-by=random --random-order-seed=505 --log-junit reports/combined/regression.xml
```

[Skrip cakupan](tests/coverage-services.ps1) menggunakan Xdebug dari PHP CLI atau `vendor/xdebug-local/xdebug.dll`. Periksa `php --ini` dan `php --ri xdebug` jika ekstensi tidak ditemukan. Buka [HTML](reports/combined/html/index.html) untuk melihat baris yang dijalankan dan [JUnit](reports/combined/junit.xml) untuk melihat hasil unit. DEF-002 menyebabkan skrip mengembalikan kode keluar 1 setelah laporan ditulis.

### Behat

```powershell
# Satu fitur untuk demo
php @phpOptions vendor/bin/behat --config tests/BDD/behat.php --strict --suite voting --format pretty

# Dua skenario yang memperlihatkan defect
php @phpOptions vendor/bin/behat --config tests/BDD/behat.php --strict --tags '@defect' --format pretty

# Seluruh skenario beserta laporan
php tests/BDD/report.php
```

Buka [laporan HTML](reports/bdd/index.html) atau [arsip ZIP](reports/bdd/WHY-BDD.zip) untuk membagikan hasil. Tutup sesi PowerShell khusus pengujian PHP setelah selesai agar pengaturan lingkungan tidak terbawa.

### Playwright

Jalankan dari direktori utama di terminal baru. Perintah terakhir membuat ulang laporan seluruh tes browser karena setiap eksekusi mengganti hasil sebelumnya.

```powershell
npm --prefix tests/UI run typecheck
npm --prefix tests/UI test -- --grep UI-NAV-08
# Milestone 12 saja
npm --prefix tests/UI test -- topics.spec.ts posts.spec.ts
# Milestone 13 saja
npm --prefix tests/UI test -- interactions.spec.ts
# Contoh demo pemindahan tanda jawaban
npm --prefix tests/UI test -- --grep UI-ANSWER-03
# Milestone 14 saja
npm --prefix tests/UI test -- moderation.spec.ts
# Demo pembatasan komentar per topik
npm --prefix tests/UI test -- --grep UI-MOD-03
# Milestone 15 saja
npm --prefix tests/UI test -- messaging.spec.ts
# Demo status baca pesan
npm --prefix tests/UI test -- --grep UI-DM-05
# Semua tes browser
npm --prefix tests/UI test
```

Lihat [HTML](reports/playwright/html/index.html), [JUnit](reports/playwright/junit.xml), atau [JSON](reports/playwright/results.json). Bukti kegagalan di `reports/playwright/test-results/` mencakup video, tangkapan layar, dan rekaman langkah. Periksa data akun yang terlihat sebelum membagikannya.

**Jika tautan laporan tidak terbuka**, buat ulang laporan di komputer demo. Git mengabaikan hasil lokal. Jika perintah mengembalikan kode keluar 1, cocokkan nama tes yang gagal dengan tabel temuan. Selidiki kegagalan lain secara terpisah.
