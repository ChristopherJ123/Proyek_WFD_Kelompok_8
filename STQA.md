# Panduan demo STQA — Forum WHY?

WHY? adalah forum diskusi berbasis Laravel 12. Pengguna bisa mengikuti topik, memberi suara, mengirim pesan, dan melaporkan konten. Milestone 1–16 menguji aturan bisnis, integrasi, pengalaman pengguna di browser, dan kinerja HTTP dengan satu pengguna virtual.

[Alur demo](#alur-demo) · [Peta modul](#peta-modul) · [Kinerja HTTP](#milestone-16) · [Temuan](#temuan) · [Persiapan](#persiapan) · [Perintah pengujian](#perintah-pengujian) · [Catatan milestone](MILESTONES.md)

| Alat | Cakupan | Total | Lulus | Gagal | Bukti |
|---|---|---:|---:|---:|---|
| Pest | Unit, isolasi, dan regresi HTTP | 129 | 126 | 3 | [Hasil regresi](reports/combined/regression.xml) |
| Behat | Integrasi dengan BDD | 37 | 35 | 2 | [Laporan BDD](reports/bdd/index.html) |
| Playwright | Antarmuka web di Chromium | 81 | 77 | 4 | [Laporan browser](reports/playwright/html/index.html) |
| Grafana k6 | Smoke dan baseline, satu hitungan per skenario unik | 3 | 3 | 0 | [Laporan kinerja](reports/performance/index.html) |
| **Total** | **Milestone 1–16** | **250** | **241** | **9** | **6 defect** |

Angka di atas merangkum eksekusi terakhir yang dicatat untuk masing-masing alat. Setiap baris dataset atau contoh skenario dihitung satu kali. Tes bawaan Laravel tidak disertakan. **Sembilan pengujian gagal karena enam defect** yang muncul di beberapa tingkat pengujian. Lihat [rincian temuan](#temuan) untuk menelusuri hubungan tersebut.

## Alur demo

Saran durasi sekitar 7 menit. Selesaikan [persiapan](#persiapan) sebelum presentasi dan buka laporan lokal di tiga tab. Jika waktu terbatas, jalankan satu contoh secara langsung dan gunakan laporan untuk contoh lainnya.

| Waktu | Yang ditampilkan | Poin yang dijelaskan |
|---|---|---|
| 1 menit | [VoteServiceTest](tests/Unit/Services/VoteServiceTest.php) dan [VoteService](app/Services/VoteService.php) | Apa yang terjadi jika pengguna menekan upvote dua kali? Tunjukkan ekspektasi pemanggilan `delete()`. |
| 1 menit | [Fake repository](tests/Doubles/Fakes/InMemoryTopicBanRepository.php) dan [tesnya](tests/Unit/TestDoubles/InMemoryRepositoryTest.php) | Tunjukkan bagaimana pemblokiran pertama memengaruhi percobaan kedua tanpa menyentuh basis data. |
| 2 menit | [Skenario voting](tests/BDD/features/voting.feature) dan [langkah PHP](tests/BDD/VotingContext.php) | Ikuti satu contoh dari kondisi awal, permintaan HTTP, sampai pemeriksaan hasil di basis data. |
| 2 menit | [Laporan Playwright](reports/playwright/html/index.html), cari `UI-NAV-08` | Putar rekaman atau buka tangkapan layar. Tunjukkan perubahan pilihan Date menjadi Best di halaman kedua. |
| 1 menit | [Laporan cakupan](reports/combined/html/index.html) dan DEF-002 | Jelaskan bagaimana seluruh baris service bisa dijalankan walaupun hasil suatu keputusan masih salah. |

Untuk contoh langsung, jalankan dari direktori utama proyek setelah instalasi.

```powershell
php vendor/bin/pest tests/Unit/Services/VoteServiceTest.php
```

## Peta modul

| Materi | Milestone | Lokasi tes | Jumlah |
|---|---|---|---:|
| Bab 2 · Unit Testing | 1–3 | [Unit/Services](tests/Unit/Services/) | 63 |
| Bab 3 · Test Doubles dan Isolasi | 4–6 | [Unit/TestDoubles](tests/Unit/TestDoubles/), [Feature/TestDoubles](tests/Feature/TestDoubles/), [Feature/Patching](tests/Feature/Patching/) | 42 |
| Bab 4 · Integrasi dengan BDD | 7–9 | [BDD/features](tests/BDD/features/) | 37 |
| Bab 11 · Modern Browser Automation | 10–15 | [UI/specs](tests/UI/specs/) | 81 |
| Performance Testing · Grafana k6 | 16 | [Skenario HTTP](tests/Performance/scenario.js) | 3 |
| Pendukung refaktorisasi · Regresi HTTP | 1–3 | [Feature/Characterization](tests/Feature/Characterization/) | 24 |

### Cara membaca direktori

```text
tests/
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
