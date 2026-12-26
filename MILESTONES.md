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

## Pekerjaan berikutnya

Pengujian performa masih diperlukan. Nomor milestone, alat, alur pengguna, profil beban, dan kriteria kelulusan belum disepakati. Tambahkan kebutuhan baru di sini setelah dikonfirmasi.
