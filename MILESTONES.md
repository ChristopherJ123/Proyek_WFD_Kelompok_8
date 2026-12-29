# Catatan kerja STQA — WHY?

Gunakan [STQA.md](STQA.md) untuk demo, perintah eksekusi, dan daftar defect. Berkas ini menyimpan urutan pekerjaan dan keputusan yang perlu dipertahankan saat melanjutkan proyek.

## Riwayat implementasi

| Milestone | Materi | Hasil implementasi |
|---|---|---|
| 1 | Bab 2 | VoteService, TopicFollowService, ConversationService dan 22 tes unit |
| 2 | Bab 2 | TopicBanService, NotificationService dan 24 tes unit |
| 3 | Bab 2 | ReportService, AnswerService, AdminService dan 17 tes unit |
| 4 | Bab 3 | Factory, storage fake, repository dalam memori dan 22 tes |
| 5 | Bab 3 | Patching autentikasi dan service container, 8 tes |
| 6 | Bab 3 | Dummy, stub, spy, mock dan 12 tes |
| 7 | Bab 4 | Lingkungan Behat dan 10 skenario voting |
| 8 | Bab 4 | Tujuh fitur tambahan dan 27 skenario |
| 9 | Bab 4 | Laporan eksekusi 37 skenario yang sudah ada |
| 10 | Bab 11 | Playwright, Page Object Model dan 10 tes autentikasi |
| 11 | Bab 11 | 8 tes navigasi dan pencarian, 2 tes profil |
| 12 | Bab 11 | 10 tes pengelolaan topik, 6 tes postingan |
| 13 | Bab 11 | [15 tes interaksi](tests/UI/specs/interactions.spec.ts) untuk komentar, voting, keanggotaan topik dan jawaban diterima |
| 14 | Bab 11 | [15 tes pelaporan dan pengelolaan akses](tests/UI/specs/moderation.spec.ts) untuk laporan, moderasi topik, dan peran admin |
| 15 | Bab 11 | [15 tes komunikasi](tests/UI/specs/messaging.spec.ts) untuk pesan langsung dan notifikasi |
| 16 | Bab 6 | [Grafana k6](tests/Performance/scenario.js), lingkungan Laravel dan MySQL terisolasi, tiga skenario smoke dan baseline |
| 17 | Bab 6 dan 7 | [Uji beban dan volume](tests/Performance/load.js) untuk Home, Popular, Explore, pencarian, dan detail diskusi. Lima skenario unik dengan delapan variasi. |
| 18 | Bab 7 | [Transaksi serentak](tests/Performance/transactions.js) dan [verifikasi MySQL](tests/Performance/verify.php) untuk PERF-09–13 |
| 19 | Bab 7 | [Beban campuran, stress, lonjakan, dan pemulihan](tests/Performance/capacity.js) untuk PERF-14–17 |
| 20 | Bab 7 | [Uji ketahanan PERF-18](tests/Performance/endurance.json) dan [laporan PERF-01–18](reports/performance/b29d7937b3684ca29f396ffef7b6b8bd/index.html) |
| 21 | Bab 6 | [Little’s Law PERF-19–21](tests/Performance/little.json), konsep Locust dan k6, parameter serta metrik |
| 22 | Bab 7 | [Distribusi lokal PERF-22–25](tests/Performance/scaling.json) dan [laporan akhir 25 skenario](reports/performance/final.html) |
| 23 | Bab 9 | [DevOps Fundamentals dan linting lokal](STQA.md#milestone-23) dengan [laporan HTML](reports/lint/index.html) dan [JSON](reports/lint/summary.json) |
| 24 | Bab 9 | [GitHub Actions](.github/workflows/lint.yml) untuk lint otomatis pada `stqa-1` dan unggahan artifact |
| 25 | Bab 10 | [Continuous Integration](.github/workflows/ci.yml) untuk Pest, cakupan Xdebug, Behat, Playwright dan build Vite |
| 26 | Bab 10 | [Quality gates](STQA.md#milestone-26), [baseline defect dan lint](tests/CI/baseline.json) serta laporan gabungan |
| 27 | Bab 10 | [Continuous Delivery](STQA.md#milestone-27) dengan kandidat QA, validasi ZIP dan persetujuan manual |
| 28 | Bab 10 | [Deployment QA sementara](.github/workflows/deploy-qa.yml) dan [enam smoke test](tests/CI/deploy.py) |

Milestone 1–3 juga mencakup 24 tes karakterisasi HTTP. Audit 117 kasus mengubah ekspektasi yang sebelumnya mengikuti defect. Milestone 6 menambah 12 kasus sehingga total Pest menjadi 129. Bab 11 (Modern Browser Automation) melanjutkan Bab 5 (Web UI Automation). Hitung kasus Playwright satu kali.

## Catatan Milestone 14

Eksekusi gabungan Chromium mencakup 66 kasus. Sebanyak 64 lulus dan dua gagal pada UI-NAV-08 (DEF-003) dan UI-POST-03 (DEF-004). [Laporan Playwright](reports/playwright/html/index.html) diperbarui setiap kali tes dijalankan.

- Ketiga kelompok masing-masing berisi lima kasus. Seluruh 15 kasus lulus saat dijalankan terpisah di Chromium. Lihat [panduan demo](STQA.md#demo-milestone-14) untuk contoh dan perintah.
- [Data uji moderasi](tests/UI/support/moderation.php) dibuat setelah data penelusuran. Gunakan postingan Reading list di Books dan pertahankan akun terpisah untuk pelapor, moderator, pengguna yang diblokir, serta perubahan peran admin.
- DEF-001 dan DEF-002 tetap terbuka. UI tidak menunjukkan identitas pemberi sanksi yang tersimpan dan tidak mengirim ID komentar yang bertentangan. Gunakan Pest dan Behat untuk memeriksa kedua kondisi tersebut.

## Catatan Milestone 15

Hasil gabungan Chromium mencakup 81 tes. Sebanyak 77 lulus dan 4 gagal pada DEF-003 hingga DEF-006. Lihat [laporan eksekusi](reports/playwright/html/index.html) untuk bukti setiap kasus.

- [Panduan demo](STQA.md#demo-milestone-15) mencakup status baca, tautan riwayat percakapan, dan identitas pemilih jawaban.
- Dari 15 kasus, 13 lulus dan 2 gagal. UI-DM-08 menemukan tautan riwayat yang menghasilkan 404 (DEF-005). UI-NOTIF-07 menunjukkan bahwa notifikasi menyebut penulis komentar sebagai pemilih jawaban (DEF-006). Pertahankan ekspektasi kedua kasus ini.
- [Fixture komunikasi](tests/UI/support/messaging.php) menyiapkan akun dan percakapan dengan waktu berbeda. Akun `quiet` harus tetap tanpa pesan dan notifikasi. Gunakan `listener` untuk membuka pesan dari notifikasi agar status baca percakapan lain tidak berubah.
- Pertahankan dua contoh jawaban yang terpisah. UI-NOTIF-05 membuka notifikasi yang sudah disiapkan pada Art lesson 5. UI-NOTIF-07 menjalankan tindakan pemilihan jawaban sebagai Bob pada Art lesson 6 sebelum memeriksa notifikasi sebagai `artist`.

## Ketentuan proyek

- Pertahankan perilaku aplikasi asal. Refaktorisasi untuk memisahkan logika diperbolehkan jika perilakunya tetap sama. Catat defect tanpa memperbaikinya atau melonggarkan ekspektasi.
- Gunakan bahasa Indonesia untuk panduan demo. Perbarui jumlah kasus, hasil aktual, dan temuan di STQA.md setelah eksekusi.
- Gunakan basis data pengujian terisolasi. Playwright berbagi SQLite dalam satu eksekusi. Jaga 21 postingan awal untuk uji pagination dan pisahkan data yang berubah antarkasus.
- Setelah menjalankan tes terpilih, jalankan ulang seluruh suite terkait agar laporan lokal mencakup semua kasus. Periksa nama kasus gagal, hasil yang dilewati, dan perubahan berkas sebelum menutup milestone.

## Catatan Milestone 16

Eksekusi `c745269ec67b4cde8e32ae1a03f7c137` lulus untuk ketiga skenario. Smoke satu kali dan tiga putaran baseline masing-masing 30 detik per skenario menghasilkan 285 permintaan HTTP, 285 pemeriksaan lulus, dan nol kegagalan HTTP. Nilai p95 tertinggi per skenario adalah 1.391,5 ms untuk login beserta dashboard, 375,8 ms untuk Explore, dan 266,4 ms untuk detail postingan. Hasil ini hanya berlaku pada satu VU.

- [Panduan demo dan perintah](STQA.md#milestone-16) menjelaskan persiapan di Windows. [Runner](tests/Performance/run.ps1) memakai MySQL lokal terpisah di port 33816 dan server Laravel di port 8792. Setiap eksekusi memakai direktori dan kredensial baru. Tidak perlu menjalankan layanan MySQL untuk pengembangan.
- PERF-01 mengukur alur login ke dashboard, PERF-02 mengukur Explore untuk tamu, dan PERF-03 mengukur detail postingan beserta komentar untuk tamu. Ketiganya dihitung satu kali per skenario meski diulang dalam smoke dan baseline.
- Pertahankan [data kecil](tests/Performance/seed.php) untuk perbandingan berikutnya. Simpan ID eksekusi, jumlah operasi, waktu p95 tiap putaran, dan tingkat kegagalan bersama [laporan lokal](reports/performance/index.html).
- Pertahankan hasil satu proses ini sebagai pembanding historis. Pengukuran ulang di Milestone 17 memakai empat worker.

## Catatan Milestone 17

Delapan variasi pada 1, 5, dan 10 VU di tiga ukuran data menghasilkan 72 kombinasi. Seluruhnya lulus setelah statistik tabel diperbarui. Total 1.529 permintaan baca terukur, nol kegagalan HTTP dan nol cek isi gagal. p95 tertinggi 859 ms terjadi pada diskusi 40 komentar, data sedang, 10 VU. Lima skenario ini membawa jumlah keseluruhan ke 255 tes dan skenario unik.

| Data dengan statistik diperbarui | ID eksekusi | Permintaan baca |
|---|---|---:|
| Kecil | `d755307cb390472985cee9c42d21a008` | 516 |
| Sedang | `962efe1a107545db8aa9336dcd538577` | 512 |
| Besar | `00e40df598fd4bb7bec33d36b45f1fbd` | 501 |

- [Panduan demo](STQA.md#milestone-17) dan [perbandingan p95](reports/performance/comparison.html) memisahkan hasil pengukuran ulang PERF-01–03 dari pengujian baru PERF-04–08.
- Baseline empat worker memakai eksekusi `153e96eac77843cb943599b33f2a7917`. Satu dari sembilan pengukuran gagal pada ambang waktu login putaran pertama. Pertahankan ambang awal supaya hasil tetap dapat dibandingkan.
- Pada percobaan awal tanpa pembaruan statistik manual, data [kecil](reports/performance/76f933e5a99d43a980eb3c904458ad4b/index.html) lulus. Pada data [sedang](reports/performance/95728e0ff656454db89354f423468670/index.html), p95 Popular dan Explore acak melewati 1 detik pada 1 VU. [Smoke data besar](reports/performance/9833636032574a59b20a77a90adda113/smoke.json) berhenti sebelum uji beban karena lima permintaan mencapai batas waktu 12 detik.
- Untuk perbandingan utama, jalankan `-RefreshStats` pada ketiga ukuran. Opsi ini menjalankan `ANALYZE TABLE` pada tujuh tabel setelah transaksi seeding selesai. Simpan `statistics.tsv`, `workers.json`, serta JSON tiap tahap. [Skrip perbandingan](tests/Performance/compare.cjs) menolak campuran eksekusi dengan dan tanpa pembaruan statistik.

## Catatan Milestone 18

Eksekusi `6660a516b2854d78a99a550dbfc78a62` menggunakan empat worker PHP. Lima skenario lulus pada 1, 5, dan 10 VU. Seluruh 432 pemeriksaan respons dan 20 pemeriksaan konsistensi MySQL lulus. p95 tertinggi 622 ms terjadi saat menandai notifikasi dibaca pada 10 VU. Proyek kini memiliki 247 tes fungsional dan 13 skenario k6, total 260 kasus unik.

- [Panduan demo](STQA.md#milestone-18) menjelaskan perintah dan hasil. [Laporan HTML](reports/performance/transactions.html) memuat p95 dan jumlah baris kumulatif. [Ringkasan JSON](reports/performance/6660a516b2854d78a99a550dbfc78a62/summary.json) memuat pemeriksaan per tahap.
- Pertahankan [fixture transaksi](tests/Performance/transactions-seed.php) terpisah dari dataset volume. Satu VU menggunakan dua sesi. Tiap tahap memiliki pasangan akun dan target sendiri. Tiga putaran menghasilkan urutan ikuti, tinggalkan, lalu ikuti kembali.
- Permintaan vote dan follow harus memakai header AJAX sesuai middleware Laravel. Gunakan token CSRF sesi terkait. Jangan masukkan waktu persiapan login ke metrik transaksi.
- Pengujian konsistensi ini memakai pengguna berbeda pada target bersama. Hasilnya belum mencakup dua tindakan serentak dari akun yang sama.

## Catatan Milestone 19

- [Panduan demo](STQA.md#milestone-19) memuat jadwal, ambang penilaian, batas pengaman, dan cara menjalankan ulang. [Laporan kapasitas](reports/performance/capacity.html) merinci p95, laju sukses, kesalahan, CPU, serta memori per tahap.
- Jalankan keempat skenario dalam satu proses k6 dan satu instans MySQL uji agar pemulihan diamati langsung setelah lonjakan. Opsi `-Capacity` memilih dataset sedang, memperbarui statistik MySQL, dan menyiapkan akun berbeda hingga 50 VU. Skenario terdahulu tetap memakai konfigurasi masing-masing.
- Bandingkan tahap menggunakan `summary.json` keluaran [pembuat laporan](tests/Performance/capacity-report.cjs). Metrik bawaan di `k6.json` juga mencakup permintaan persiapan. Simpan `events.jsonl`, `resources.json`, dan `workers.json` bersama hasil setiap eksekusi.
- PERF-14–17 memeriksa hasil permintaan dan kinerja. Gunakan pemeriksaan MySQL khusus Milestone 18 untuk konsistensi baris transaksi.

- Eksekusi `e6fda1784dae4474a519d2fd65445da0` menghasilkan [laporan kapasitas](reports/performance/capacity.html) dan [rincian tiap tahap](STQA.md#milestone-19). Semua 1.779 cek lulus tanpa kesalahan HTTP. Total kini 264 kasus dan skenario unik, termasuk 17 skenario k6.
- PERF-14 dan PERF-17 lulus. PERF-15 gagal pertama kali pada 20 VU dengan p95 baca 2.841 ms. PERF-16 gagal pada 50 VU dengan p95 baca 4.868 ms dan tulis 3.653 ms. Pemulihan terkonfirmasi 45 detik setelah kembali ke 5 VU.

## Catatan Milestone 20

**PERF-18 lulus.** Eksekusi `b29d7937b3684ca29f396ffef7b6b8bd` menghasilkan [3.337 respons valid selama 15 menit](reports/performance/b29d7937b3684ca29f396ffef7b6b8bd/summary.json) dengan p95 baca 507 ms dan tulis 360 ms. Seluruh 3.673 cek termasuk kedua acuan lulus. Dari lima menit pertama ke lima menit terakhir, p95 gabungan turun 10,74% dan laju sukses naik 1,36%. Pada acuan akhir, p95 naik 0,89% dan laju sukses turun 2,35% dibanding acuan awal. Total kini 265 kasus unik, terdiri dari 247 tes fungsional dan 18 skenario k6.

**Bab 6 — Performance Testing Fundamentals** mencakup smoke dan baseline PERF-01–03 pada Milestone 16 serta pengulangan baseline di Milestone 17. **Bab 7 — Advanced Performance Testing** mencakup PERF-04–18 pada Milestone 17–20. Pengukuran ulang tidak menambah jumlah skenario unik.

- PERF-18 menggunakan [jadwal ketahanan](tests/Performance/endurance.json) dan beban campuran PERF-14. Pertahankan 5 VU, jeda satu detik, empat worker PHP, dan data sedang dengan statistik MySQL yang diperbarui. Dua acuan 45 detik mengapit tiga interval lima menit tanpa reset data.
- [Panduan demo](STQA.md#milestone-20) menjelaskan ambang dan cara menjalankan ulang. [Laporan akhir](reports/performance/final.html) dan [JSON gabungan](reports/performance/final.json) menggabungkan hasil PERF-18 dengan [ringkasan historis](tests/Performance/performance-history.json). Perbarui ringkasan beserta ID eksekusi jika pengukuran historis diganti.
- Simpan direktori tiap eksekusi untuk reproduksi. [Pengolah metrik](tests/Performance/mixed-metrics.cjs) dipakai bersama Milestone 19. [Pembuat laporan](tests/Performance/endurance-report.cjs) menolak data yang tidak lengkap dan mengembalikan kode keluar 1 jika ambang gagal.

## Catatan Milestone 21

**PERF-19, PERF-20 dan PERF-21 lulus.** [Eksekusi 687a9139baec4cf6b064ef5bb3d60654](reports/performance/687a9139baec4cf6b064ef5bb3d60654/index.html) mencatat 47, 221 dan 449 respons selesai pada jendela 1, 5 dan 10 VU. Deviasi L terbesar 0,90% dan deviasi estimasi VU terbesar 1,43%, keduanya pada 5 VU. Seluruh 902 cek termasuk pemanasan dan penutup lulus tanpa kegagalan HTTP.

[Bab 6](STQA.md#milestone-21) kini mencakup enam skenario unik, yaitu PERF-01–03 dan PERF-19–21. Bersama 15 skenario Bab 7 dan 247 tes fungsional, totalnya 268 kasus unik. Materi pengantar memetakan konsep Locust ke k6, membedakan parameter dan metrik, serta menjelaskan Little’s Law dan waktu respons interaktif.

- Jalankan `./tests/Performance/run.ps1 -LittleLaw`. Runner memakai lingkungan uji terisolasi Milestone 19 dan satu proses k6. Tahap 1, 5 dan 10 VU masing-masing memiliki 60 detik pengukuran setelah pemanasan 10 detik dan sebelum penutup 5 detik.
- [Skrip k6](tests/Performance/capacity.js) mencatat awal dan akhir setiap panggilan hanya dalam mode Little’s Law. [Pembuat laporan](tests/Performance/little-report.cjs) menghitung rata-rata panggilan aktif dari interval ini, membandingkannya dengan XW, lalu membandingkan X(W + 1) dengan target VU. Batas deviasi 5% merupakan pilihan praktikum untuk jendela pendek.
- Simpan `events.jsonl`, `workers.json` dan `resources.json` untuk reproduksi. [Laporan HTML](reports/performance/little.html) dan [JSON](reports/performance/little.json) melengkapi laporan historis PERF-01–18. Milestone 22 menambahkan distribusi beban lokal.

## Catatan Milestone 22

**Bab 7 — Advanced Performance Testing.** [Eksekusi bf19afae482b468fb059a6b43a26ace1](reports/performance/bf19afae482b468fb059a6b43a26ace1/index.html) menghasilkan dua kasus lulus dan dua gagal. Semua 1.428 respons valid. Proyek kini memiliki 247 tes fungsional, 6 skenario k6 Bab 6 dan 19 skenario k6 Bab 7, total 272 kasus unik.

- PERF-22 dan PERF-23 lulus pada 10 VU. PERF-24 dan PERF-25 gagal pada 50 VU karena p95 baca dan tulis. p95 gabungan turun dari 7.567 ms menjadi 5.242 ms saat memakai dua proses pada 50 VU. CPU k6 rata-rata di bawah 0,40% kapasitas mesin. Lokasi hambatan belum dapat dipastikan.
- [Koordinator](tests/Performance/scaling.ps1) membagi akun, menunggu jadwal bersama dan memantau sumber daya. Selisih waktu mulai kedua proses sebesar 1 ms dan 15 ms. Ini demonstrasi multiproses lokal dengan satu mesin dan empat worker PHP. Pengujian lintas mesin belum dilakukan.
- Jalankan `./tests/Performance/run.ps1 -Scaling`. Lihat [panduan demo](STQA.md#milestone-22) untuk ambang, batas interpretasi dan cara membuat ulang laporan. Kode keluar 1 pada eksekusi ini mencerminkan kegagalan ambang.
- Pertahankan `workers.json` serta `resources.json`, `worker-*.jsonl` dan `worker-*.json` setiap kasus. [Pembuat laporan](tests/Performance/final-report.cjs) menggabungkan hasil historis dan hasil lokal dalam [HTML](reports/performance/final.html) dan [JSON](reports/performance/final.json). Milestone 22 hanya menjalankan PERF-22–25.

## Catatan Milestone 23

**Bab 9 — DevOps Fundamentals.** [Runner lokal](tests/CI/lint.cjs) menjalankan lint tanpa perbaikan otomatis. Dependensi ESLint dipisahkan di [tests/CI](tests/CI/package.json). Pasang dengan `npm --prefix tests/CI ci --ignore-scripts` setelah menyiapkan dependensi Composer dan UI. Jalankan `npm --prefix tests/CI run lint` dari direktori utama.

- Pemeriksaan sintaks 179 berkas PHP, Composer dan pemeriksaan tipe UI lulus. Pint serta kedua pemeriksaan ESLint gagal. Kode keluar 1 menandai temuan yang perlu ditinjau.
- Audit awal Pint hanya mencakup `app/` dan `tests/` dengan 75 berkas bermasalah. Cakupan yang diperluas menemukan 31 berkas tambahan di `database/` dan 2 di `routes/`, sehingga totalnya 108. Gunakan cakupan yang sama saat membandingkan hasil berikutnya.
- ESLint memeriksa 24 berkas JavaScript dan 17 TypeScript. Dua pesan terkait variabel yang tidak dipakai, yaitu `byStart` dan `page`. Pertahankan rincian berkas dan aturan untuk penilaian regresi. Jumlah kasus STQA tetap 272.
- Git mengabaikan `reports/lint/`. Simpan salinan [ringkasan](reports/lint/summary.json) jika diperlukan sebelum menjalankan ulang. Pemeriksaan YAML masih SKIP pada Milestone 23.

## Catatan Milestone 24

- [STQA Lint](.github/workflows/lint.yml) memeriksa push ke `stqa-1` dan pull request dengan tujuan `stqa-1`. Nama branch ditulis eksplisit tanpa wildcard. Tidak ada perubahan default branch, aturan proteksi atau deployment.
- [Panduan demo](STQA.md#milestone-24) menjelaskan runner Ubuntu, dependensi, cara memeriksa log dan mengunduh laporan. Langkah unggah menyimpan `index.html` dan `summary.json` selama 14 hari setelah lint dijalankan, termasuk ketika ada temuan. Status gagal tidak disembunyikan.
- Verifikasi lokal menghasilkan empat PASS dan tiga FAIL. actionlint 1.7.9 memvalidasi satu workflow. Pint tetap menemukan 108 berkas dan kedua kelompok ESLint masing-masing menghasilkan satu pesan. Tidak ada perbaikan otomatis. Jumlah pengujian tetap 272.

## Catatan Milestone 25

- [STQA CI](https://github.com/ChristopherJ123/Proyek_WFD_Kelompok_8/actions/workflows/ci.yml) berjalan pada push ke `stqa-1` dan PR menuju branch tersebut. Workflow lint Milestone 24 tetap terpisah. Lihat [panduan demo](STQA.md#milestone-25).
- Lima job independen memisahkan 63 unit service dengan Xdebug, 66 tes Pest lainnya, 37 skenario Behat, 81 tes Chromium dan build frontend. Acuan sebelum CI adalah 238 lulus dan 9 gagal pada 6 defect. Build dan cakupan tidak dihitung sebagai kasus tambahan.
- [Ringkasan](tests/CI/summarize.py) mengambil hasil aktual dari JUnit dan Clover. Laporan dan aset diunggah selama 14 hari, termasuk bukti tes yang gagal. Cocokkan hasil dengan commit dan nomor percobaan. Kegagalan alat, kasus hilang atau perubahan assertion perlu ditinjau tersendiri.
- Status gagal tetap diteruskan ke GitHub Actions. Milestone 26 menambahkan evaluasi otomatis terhadap daftar defect. Milestone 25 tidak mengubah aplikasi, assertion, atau konfigurasi deployment.
- Pada [eksekusi pertama](https://github.com/ChristopherJ123/Proyek_WFD_Kelompok_8/actions/runs/52299784084), Vite gagal dan Playwright belum menghasilkan kasus uji. Runner Ubuntu memerlukan paket biner Linux yang tidak tercantum di lockfile Windows. Pemasangan tambahan dibatasi pada kedua job tersebut. Bedakan masalah persiapan ini dari kegagalan assertion.

## Catatan Milestone 26

- [Baseline](tests/CI/baseline.json) mengacu pada commit `f1f260e` dan [eksekusi Milestone 25](https://github.com/ChristopherJ123/Proyek_WFD_Kelompok_8/actions/runs/52300423393). Inventaris berisi 247 kasus dan sembilan kegagalan untuk DEF-001–006. Acuan lint memakai berkas Git dengan LF, termasuk 107 berkas Pint dan dua pesan ESLint.
- [STQA CI](.github/workflows/ci.yml) memanggil workflow lint untuk menggabungkan enam artifact masukan dalam satu eksekusi. [Evaluator](tests/CI/gate.py) menerbitkan Markdown dan JSON. Hasil regresi dipisahkan dari kesiapan rilis. Kegagalan asli tetap merah. Lihat [panduan demo](STQA.md#milestone-26).
- Sembilan [tes kebijakan](tests/CI/test_gate.py) memeriksa kegagalan yang dikenal, perubahan assertion, perbaikan yang perlu ditinjau, kasus hilang atau duplikat, kegagalan baru, skip, error, aset hilang, penurunan cakupan dan perubahan lint. Jumlah kasus aplikasi tetap 272.

## Catatan Milestone 27

- [Workflow](.github/workflows/ci.yml) menggunakan gate regresi dan artifact frontend dari SHA serta percobaan yang sama. Hanya push ke `stqa-1` dengan regresi PASS dapat menghasilkan kandidat. Semua status gagal asli tetap terlihat dan gate produksi tetap terpisah.
- [Pengemasan](tests/CI/candidate.py) memasang dependensi produksi ke direktori sementara. [Lima tes kebijakan](tests/CI/test_candidate.py) dan uji ekstraksi lokal lulus dengan 75 paket Composer. Pengujian infrastruktur tidak menambah jumlah 272 kasus aplikasi.
- Environment GitHub `stqa-qa` dibatasi pada branch `stqa-1` dengan reviewer `ChristopherJ123`. Persetujuan mandiri diperbolehkan untuk demo dan bypass admin dinonaktifkan. Pengaturan ini perlu dibuat ulang bila pindah repository.
- [Panduan persetujuan](STQA.md#demo-persetujuan-manual) menjelaskan artifact kandidat, pemeriksaan SHA-256 dan keputusan manual. Gunakan hanya paket `qa-approved` yang sudah lolos verifikasi untuk tahap deployment QA berikutnya. Tidak ada deployment produksi pada Milestone 27.

## Catatan Milestone 28

- [Artifact 18120363771](https://github.com/ChristopherJ123/Proyek_WFD_Kelompok_8/actions/runs/52464981468/artifacts/18120363771) berasal dari persetujuan commit aplikasi `4895458` pada `stqa-1`. [Identitas paket](tests/CI/approved.json) dipakai untuk menjalankan ulang pengujian tanpa build. Periksa SHA aplikasi pada laporan karena SHA workflow dapat berbeda.
- [STQA Temporary QA](https://github.com/ChristopherJ123/Proyek_WFD_Kelompok_8/actions/workflows/deploy-qa.yml) dapat menguji paket lama yang disetujui. Untuk paket baru, STQA CI memanggil workflow yang sama setelah persetujuan QA berhasil. Status produksi tetap terpisah.
- Hasil lokal DEP-01–06 lulus seluruhnya. Paket Laravel 12.15.0 berhasil dijalankan pada loopback dengan SQLite sementara. Hasil lokal ada di [Markdown](reports/deployment/summary.md) dan [JSON](reports/deployment/summary.json). Simpan artifact laporan GitHub sebelum kedaluwarsa jika dibutuhkan saat presentasi.
- Proyek kini memiliki 278 kasus unik, terdiri dari 247 tes fungsional, 25 skenario k6 dan 6 pemeriksaan deployment. Pengujian ulang paket yang sama tidak menambah jumlah kasus. Lihat [panduan teknis](STQA.md#milestone-28) dan [naskah demo](DEMO.md#bab-9-dan-10).
