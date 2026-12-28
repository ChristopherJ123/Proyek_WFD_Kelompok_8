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
| 16 | Performance Testing | [Grafana k6](tests/Performance/scenario.js), lingkungan Laravel dan MySQL terisolasi, tiga skenario smoke dan baseline |
| 17 | Performance Testing | [Uji beban dan volume](tests/Performance/load.js) untuk Home, Popular, Explore, pencarian, dan detail diskusi. Lima skenario unik dengan delapan variasi. |
| 18 | Performance Testing | [Transaksi serentak](tests/Performance/transactions.js) dan [verifikasi MySQL](tests/Performance/verify.php) untuk PERF-09–13 |
| 19 | Performance Testing | [Beban campuran, stress, lonjakan, dan pemulihan](tests/Performance/capacity.js) untuk PERF-14–17 |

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

## Rencana Milestone 20

Gunakan 5 VU sebagai beban awal uji ketahanan agar hasilnya dapat dibandingkan dengan PERF-14.

Profil beban dan ambang berikut masih berupa usulan. Playwright tetap memeriksa antarmuka di browser, sedangkan [Grafana k6](https://grafana.com/docs/k6/latest/using-k6/scenarios/executors/) mengukur permintaan HTTP.

| Milestone | Jenis pengujian | Skenario dan hasil yang dicari |
|---|---|---|
| 20 | Ketahanan dan laporan | PERF-18 jalankan beban stabil selama 15–30 menit. Bandingkan awal dan akhir, ulangi pengukuran acuan, lalu ekspor [laporan HTML](https://grafana.com/docs/k6/latest/results-output/web-dashboard/) dan ringkasan JSON. |

### Ketentuan yang diusulkan

- Pisahkan skrip di `tests/Performance/`, hasil di `reports/performance/`, serta server dan basis data MySQL khusus pengujian. Gunakan beberapa worker PHP untuk uji serentak. [Server bawaan PHP pada Windows](https://www.php.net/manual/en/features.commandline.webserver.php) hanya cocok untuk pemeriksaan awal satu pengguna.
- Pertahankan 21 postingan Playwright. Buat data performa terpisah yang dapat diulang, misalnya 200 dan 2.000 postingan. Pulihkan kondisi awal sebelum setiap pengulangan, termasuk pesan dan notifikasi yang belum dibaca.
- Mulai dengan 1 VU, lalu 5 dan 10 VU dengan jeda antartindakan. Kalibrasikan beban berikutnya berdasarkan hasil, kapasitas mesin dan batas yang disepakati. Catat spesifikasi, jumlah worker, volume data, konfigurasi cache, dan versi aplikasi. Matikan debug dan Xdebug pada server uji.
- Untuk beban normal, usulkan p95 per operasi baca di bawah 1 detik, operasi tulis di bawah 1,5 detik, dan kegagalan HTTP tak terduga di bawah 1%. [Ambang k6](https://grafana.com/docs/k6/latest/using-k6/thresholds/) perlu dikalibrasi sebelum penilaian. Verifikasi hasil bisnis secara terpisah. Jangan hitung halaman login sebagai dashboard yang berhasil.
- Pisahkan waktu autentikasi dari beban rutin. Gunakan akun dan sesi terisolasi, token CSRF yang sesuai, serta pemeriksaan tujuan pengalihan. Catat defect fungsional secara terpisah dari penurunan performa. Hentikan peningkatan beban jika muncul kesalahan berkelanjutan atau sumber daya mendekati batas aman.
