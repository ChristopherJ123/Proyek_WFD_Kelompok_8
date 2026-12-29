# Naskah demo STQA · Forum WHY?

**Durasi sekitar 30 menit** dengan laporan lengkap yang sudah disiapkan. Teks dalam blok kutipan dapat langsung diucapkan. Arahan **Buka**, **Jalankan**, dan **Tunjukkan** adalah catatan untuk presenter. Angka dalam naskah berasal dari eksekusi yang tercatat di [STQA.md](STQA.md). Jika hasil baru berbeda, sebutkan angka di layar dan pisahkan dari hasil sebelumnya.

## Pembagian tiga presenter

| Presenter | Menit | Urutan demo | Bukti utama |
|---|---|---|---|
| [1 · Pengujian fungsional](#presenter-1) | 0–10 | Pembukaan 1 menit, Bab 2, 3 dan 4 masing-masing 3 menit | Voting, isolasi repository, dua defect BDD |
| [2 · Kinerja](#presenter-2) | 10–20 | Bab 6 selama 4 menit, Bab 7 selama 6 menit | Smoke k6, Little’s Law, profil beban, dua proses k6 |
| [3 · Browser dan CI/CD](#presenter-3) | 20–30 | Bab 11 selama 4 menit, Bab 9 selama 1 menit, Bab 10 selama 4 menit, penutup 1 menit | Playwright, quality gates, persetujuan QA, enam smoke test |

Waktu transisi sudah termasuk dalam jatah setiap presenter. Gunakan satu layar bersama. Saat latihan, pilih bagian kode yang akan disorot dan siapkan perintah di terminal tanpa menjalankannya. Bagian **Cadangan** dapat dilewati saat demo utama.

## Sebelum dosen hadir

1. Ikuti [persiapan proyek](STQA.md#persiapan), [instalasi k6](STQA.md#menjalankan-k6-di-windows) dan [persiapan Nginx serta PHP FastCGI](STQA.md#menjalankan-milestone-17). Buka dua terminal PowerShell 7.4 atau lebih baru di direktori utama.
2. **Terminal A untuk Pest dan Behat.** Jalankan [blok isolasi SQLite](STQA.md#isolasi-basis-data-untuk-pest-dan-behat) sekali di terminal ini. Blok tersebut menyiapkan `$phpOptions` dan database `:memory:`. Tes HTTP dapat membangun ulang tabel. Hentikan jika koneksi masih memakai database pengembangan.
3. **Terminal B untuk k6 dan Playwright.** Gunakan sesi baru tanpa variabel pengujian PHP dari Terminal A. Jalankan satu perintah pada satu waktu. Pastikan port lokal yang diperlukan runner tersedia.
4. Siapkan tab [cakupan Xdebug](reports/combined/html/index.html), [Behat](reports/bdd/index.html), [Little’s Law](reports/performance/little.html), [laporan akhir k6](reports/performance/final.html), [distribusi beban](reports/performance/scaling.html) dan [Playwright](reports/playwright/html/index.html). Jika laporan lokal belum ada, gunakan [perintah persiapan laporan](#menyiapkan-laporan). Simpan salinan bukti Playwright sebelum menjalankan pilihan tes karena hasil sebelumnya akan diganti.

**Jika waktu terbatas**, jalankan voting dan dua skenario Behat bertanda defect. Gunakan laporan yang sudah terbuka untuk menunjukkan cakupan, grafik k6 dan rekaman browser.

## Presenter 1

**Menit 0–10 · Milestone 1–9 · Terminal A**

### Pembukaan

**Menit 0–1**

**Buka** [ringkasan STQA](STQA.md). Tunjuk tabel Pest, Behat dan Playwright.

> Selamat pagi, Bapak dan Ibu. Kami akan mendemonstrasikan pengujian WHY?, forum diskusi berbasis Laravel dari proyek Web Framework Development sebelumnya. Pengguna dapat memberi suara, melaporkan komentar, dan memilih jawaban.
>
> Saya mempertahankan perilaku aplikasi selama pengujian. Ketika hasil aktual berbeda dari yang diharapkan, saya biarkan tesnya gagal supaya temuannya bisa ditelusuri.
>
> Dari 247 tes fungsional, 238 lulus dan 9 gagal. Di akhir demo, rekan saya akan menjelaskan mengapa sembilan kegagalan itu berasal dari enam defect. Tim kami juga menjalankan 25 skenario kinerja dan enam pemeriksaan setelah deployment. Kita mulai dari tindakan sederhana. Apa yang seharusnya terjadi ketika pengguna menekan upvote dua kali?

### Bab 2

**Menit 1–4**

**Unit Testing · Terminal A.** Buka [VoteServiceTest.php](tests/Unit/Services/VoteServiceTest.php) dan [VoteService.php](app/Services/VoteService.php) berdampingan. Cari `remove upvote`, lalu gulir ke `delete`, `updateOrCreate` dan `toggle`.

> Kalau tombol yang sama ditekan dua kali, suara sebelumnya harus dihapus. Di dataset ini, dua nilai true mewakili suara lama dan pilihan baru. Kalau arah suaranya berbeda, suara harus diperbarui.
>
> Saya memakai pola Arrange, Act, Assert. Pada tahap Arrange, saya siapkan pengguna, postingan dan relasi suara sebagai fixture. Pada tahap Act, saya panggil toggle. Pada tahap Assert, saya periksa hasil penghitungan suara. Mockery juga memeriksa apakah delete dipanggil tepat satu kali pada kasus tadi.

**Jalankan** contoh lulus, kemudian semua unit test service.

```powershell
php @phpOptions vendor/bin/pest tests/Unit/Services/VoteServiceTest.php
php @phpOptions vendor/bin/pest tests/Unit/Services
```

**Tunjukkan** 10 tes voting yang lulus. Pada hasil kedua, cari `DEF-002`. Buka [ReportServiceTest.php](tests/Unit/Services/ReportServiceTest.php) dan [ReportService.php](app/Services/ReportService.php). Pilih dataset `route comment not yet reported`.

> Dari 63 tes unit, 62 lulus. Di sini URL menunjuk komentar 9, sementara isi permintaan menunjuk komentar 10. Karena targetnya berbeda, saya mengharapkan reportComment mengembalikan false dan tidak membuat laporan. Pada variasi ini service justru mengembalikan true. Ini bukti pertama DEF-002. Nanti kita lihat akibatnya di database.

**Buka** [cakupan service](reports/combined/html/index.html), lalu pilih `ReportService`.

> Ada 97 dari 97 baris yang dapat dieksekusi pada delapan service sudah dijalankan. Mengapa masih ada tes yang gagal? Cakupan menjawab apakah suatu baris pernah dijalankan. Assertion menjawab apakah hasilnya sesuai harapan. Angka 100% ini hanya berlaku untuk baris service yang diukur. Pengukuran ini juga belum mencakup semua jalur keputusan.

### Bab 3

**Menit 4–7**

**Test Doubles and Isolation · Terminal A.** Buka [fake repository](tests/Doubles/Fakes/InMemoryTopicBanRepository.php) dan [InMemoryRepositoryTest.php](tests/Unit/TestDoubles/InMemoryRepositoryTest.php). Cari `refuses a second ban`.

> Sekarang saya ingin menguji pemblokiran ganda. Di kiri ada implementasi pengganti yang menyimpan status di memori. Di kanan ada tes yang dijalankan Pest. Pemblokiran pertama mengubah status. Saat pengguna yang sama diblokir lagi pada topik yang sama, saya mengharapkan hasil duplicate. Ketika data dihapus, hanya satu catatan yang boleh terhapus.

**Jalankan** seluruh kelompok Bab 3.

```powershell
php @phpOptions vendor/bin/pest tests/Feature/TestDoubles tests/Unit/TestDoubles tests/Feature/Patching --compact
```

**Tunjukkan** 42 tes lulus. Pilih dua contoh berikut untuk dibuka langsung. Sisanya bisa digunakan saat tanya jawab.

| File dan penanda kode | Narasi singkat |
|---|---|
| [UserFactory](tests/Factories/UserFactory.php) dan [FactoryTest](tests/Feature/TestDoubles/FactoryTest.php) · `make()`, `create()` | “Factory membantu saya menyiapkan data yang konsisten. Make membentuk objek utama di memori, sedangkan create menyimpan objeknya. Relasi yang dibuat factory bisa tetap mengakses database.” |
| [StorageFakeTest](tests/Feature/TestDoubles/StorageFakeTest.php) · `Storage::fake` | “Saya mengarahkan unggahan ke penyimpanan uji agar bisa memeriksa berkas tanpa mengubah unggahan pengguna.” |
| [FacadePatchingTest](tests/Feature/Patching/FacadePatchingTest.php) dan [ContainerPatchingTest](tests/Feature/Patching/ContainerPatchingTest.php) · `Auth::swap`, `$this->instance` | “Saya mengendalikan autentikasi atau mengganti dependensi yang diterima controller. Ketika repository mengatakan pengguna sudah diblokir, HTTP 400 justru sesuai harapan. Sistem harus menolak duplikasi.” |
| [Dummy](tests/Unit/TestDoubles/Advanced/DummyTest.php) dan [Stub](tests/Unit/TestDoubles/Advanced/StubTest.php) | “Dummy mengisi parameter komentar yang tidak perlu dibaca saat izin ditolak. Stub memberi jawaban yang saya tentukan, misalnya akun tidak ditemukan.” |
| [MockExceptionTest](tests/Unit/TestDoubles/Advanced/MockExceptionTest.php) · `andThrow` | “Sebelum service dipanggil, saya atur mock agar create dipanggil sekali lalu melempar exception. Tes memastikan kegagalan penyimpanan diteruskan.” |

**Buka** [SpyTest.php](tests/Unit/TestDoubles/Advanced/SpyTest.php). Sorot `isModerator` dan `shouldHaveReceived`.

> Spy memeriksa interaksi setelah operasi selesai. Pada contoh ini admin bukan moderator. Spy memastikan service mengirim admin_id bernilai 4 ke repository. Apakah itu membuktikan identitas admin selalu tersimpan? Belum. Di Bab 4 saya akan menguji kondisi saat admin juga moderator, sampai ke isi tabel.

### Bab 4

**Menit 7–10**

**Integration Testing dengan BDD · Terminal A.** Buka [konfigurasi Behat](tests/BDD/behat.php) dan [LaravelEnvironment.php](tests/BDD/LaravelEnvironment.php), lalu sejajarkan [voting.feature](tests/BDD/features/voting.feature) dengan [VotingContext.php](tests/BDD/VotingContext.php). Langkah bersama ada di [FeatureContext.php](tests/BDD/FeatureContext.php).

> Behat membaca skenario Gherkin dan menjalankan langkah PHP yang cocok. Lingkungan ini menyiapkan Laravel dan SQLite untuk mengisolasi data. Kita bisa menguji permintaan HTTP melalui Laravel tanpa membuka browser.
>
> Kita kembali ke contoh upvote tadi. Di tabel Examples, saya pilih baris upvote, upvote, nol, nol, none. Given menyiapkan pengguna yang sudah memberi suara. When mengirim upvote lagi. Then memeriksa jumlah suara dan memastikan suara lama sudah hilang dari database.

```powershell
php @phpOptions vendor/bin/behat --config tests/BDD/behat.php --strict --suite voting --format pretty
```

**Tunjukkan** 10 skenario voting yang lulus. Jalankan dua perintah berikut **secara terpisah**. Keduanya memang memilih kasus yang sebelumnya gagal.

```powershell
php @phpOptions vendor/bin/pest tests/Feature/Characterization --filter 'DEF-001|DEF-002'
php @phpOptions vendor/bin/behat --config tests/BDD/behat.php --strict --tags '@defect' --format pretty
```

**DEF-001.** Buka [skenario blokir](tests/BDD/features/topic_ban.feature), [TopicContext](tests/BDD/TopicContext.php) dan [tes HTTP](tests/Feature/Characterization/ModerationNotificationTest.php). Tunjuk langkah setelah pemeriksaan status 200.

> Admin ini juga menjadi moderator. Permintaan pemblokiran berhasil dan mendapat HTTP 200. Namun, saat saya periksa baris pemblokiran, admin_id dan moderator_id sama-sama kosong. Jadi sistem menjalankan pemblokiran tetapi kehilangan identitas pemberi sanksi. Inilah perbedaan dengan kondisi spy tadi.

**DEF-002.** Buka [skenario pelaporan](tests/BDD/features/reporting.feature), [ReportContext](tests/BDD/ReportContext.php) dan [tes HTTP](tests/Feature/Characterization/ReportAnswerAdminTest.php). Cari `assertDatabaseCount`.

> Komentar 10 sudah dilaporkan. Saya kirim lagi dengan ID 9 di URL dan 10 di isi permintaan. Seharusnya permintaan ditolak dan jumlah laporan tetap satu. Di sini tersimpan dua laporan. Tadi di Bab 2 kita melihat keputusan service yang salah. Sekarang kita melihat dampaknya pada data.

**Buka** [laporan lengkap BDD](reports/bdd/index.html).

> Dua skenario merah tadi sengaja dipilih dengan tag defect. Dari seluruh 37 skenario Behat, 35 lulus. Dua kegagalan itu juga muncul pada tes HTTP Pest. Saya kelompokkan berdasarkan masalah yang sama supaya jumlah defect tidak dihitung berulang.

### Transisi dari presenter 1 ke presenter 2

**Saat menit ke-10**, biarkan hasil Behat terlihat sampai narasi selesai. Presenter 2 kemudian beralih ke Terminal B.

> Kita tadi melihat bahwa respons HTTP 200 saja belum menjamin data yang tersimpan sudah benar. Sekarang ada pertanyaan lain. Kalau banyak pengguna mengakses forum bersamaan, apakah mereka masih mendapat respons dalam waktu yang wajar? Rekan saya akan menunjukkan cara kami mengukurnya.

## Presenter 2

**Menit 10–20 · Milestone 16–22 · Terminal B**

> Saya akan mulai dengan beban kecil untuk memeriksa apakah skenarionya berjalan. Setelah itu, kita akan melihat apa yang terjadi ketika jumlah pengguna bertambah. Kami menggunakan Grafana k6 untuk mengatur beban dan mengukur respons aplikasi.

### Bab 6

**Menit 10–14**

**Performance Testing Fundamentals · Terminal B.** Mulai smoke saat beralih ke bab ini. Sambil menunggu runner menyiapkan server, buka [scenario.js](tests/Performance/scenario.js) dan [capacity.js](tests/Performance/capacity.js). Cari `thresholds`, `setup()`, `mix` dan `sleep(1)`.

```powershell
./tests/Performance/run.ps1 -LittleLaw -SmokeOnly
```

> Tadi kita memeriksa apakah aplikasi memberi hasil yang benar. Sekarang saya ingin tahu seberapa cepat hasil itu diterima ketika banyak pengguna beraktivitas.
>
> Di kelas kita mempelajari Locust. Saya memakai Grafana k6. Pengguna virtual atau VU menjalankan peran pengguna HTTP. Daftar mix mengatur frekuensi tindakan seperti membaca postingan dan memberi suara. Sleep satu detik menjadi waktu tunggu pengguna sebelum tindakan berikutnya.
>
> Jumlah VU, durasi dan jeda adalah parameter yang saya tentukan. Waktu respons, throughput dan tingkat kegagalan adalah metrik yang saya amati. Smoke memeriksa apakah alur siap diuji. Baseline memberi acuan untuk membandingkan kinerja berikutnya.

**Tunjukkan** `checks_succeeded` dan `http_req_failed` setelah smoke selesai. Hasil tercatat 20/20 cek lulus. Untuk perhitungan berikut, buka [jadwal lengkap](tests/Performance/little.json), [little-report.cjs](tests/Performance/little-report.cjs) dan [laporan Little’s Law](reports/performance/little.html).

> Perintah tadi hanya menjalankan smoke. Angka berikut berasal dari pengujian penuh pada 1, 5 dan 10 VU. Setiap tahap berlangsung 75 detik. Saya ambil 60 detik di tengah setelah pemanasan 10 detik dan sebelum penutup 5 detik. Mari kita lihat PERF-21. Kalau ada 10 VU, apakah selalu ada 10 permintaan aktif?

**Menit 12–14 · Sorot baris PERF-21.** Tunjukkan `completed`, `mean`, `activeMs` dan `users` di kode. Tulis perhitungan berikut satu baris setiap kali berbicara.

| Perhitungan | Narasi |
|---|---|
| X = 449 ÷ 60 ≈ 7,483 permintaan/detik | “Dalam satu menit, 449 permintaan selesai. Jadi throughput rata-ratanya sekitar 7,48 permintaan per detik.” |
| W = 340,91 ms ≈ 0,34091 detik | “Saya samakan satuannya menjadi detik. Little’s Law menggunakan waktu respons rata-rata. p95 menjawab pertanyaan berbeda, yaitu berapa lama sekitar 95% permintaan selesai.” |
| L = X × W ≈ 2,55 | “Perkiraannya sekitar 2,55 permintaan aktif. Dari interval waktu mulai dan selesai, saya juga mengukur rata-rata aktual sekitar 2,53. Selisih relatifnya 0,67%.” |
| N ≈ X × (W + Z) = 7,483 × (0,34091 + 1) ≈ 10,03 | “Untuk memperkirakan jumlah pengguna, saya masukkan jeda satu detik melalui rumus waktu respons interaktif. Hasilnya mendekati 10 VU.” |

> Jadi, 10 pengguna bisa aktif dalam pengujian meskipun rata-rata hanya sekitar dua setengah permintaan sedang berlangsung. Sebagian pengguna sedang menunggu sebelum bertindak lagi. Ketiga kasus memenuhi toleransi praktikum 5% untuk kedua deviasi.

**Jika ditanya tentang pembulatan**, laporan menghitung deviasi dari angka penuh. L terukur menghitung bagian waktu panggilan yang beririsan dengan jendela pengamatan, sedangkan X dan W memakai respons yang selesai di dalam jendela itu.

### Bab 7

**Menit 14–20**

**Advanced Performance Testing · Terminal B.** Buka [laporan akhir 25 skenario](reports/performance/final.html). Gunakan bukti yang sudah direkam agar tidak perlu menunggu uji ketahanan selama presentasi.

#### Profil beban dan alur pengguna · 14–17

**Tunjukkan** [load.js](tests/Performance/load.js), [transactions.js](tests/Performance/transactions.js) dan [perbandingan volume](reports/performance/comparison.html). Pada transaksi, cari `Send message` dan `Open conversation`.

> Pada load testing, saya mengubah jumlah pengguna. Pada volume testing, saya mengubah ukuran data. Sesudah statistik tabel MySQL diperbarui, 72 kombinasi memenuhi target. Hasil awal sebelum pembaruan juga saya simpan karena persiapan data memengaruhi pengukuran.
>
> Contoh alur kompleks ada di sini. Akun pertama mengirim pesan, kemudian akun penerima membuka percakapan. Saya memeriksa isi pesan dari sisi penerima. Pada rangkaian transaksi, 432 pemeriksaan respons dan 20 pemeriksaan konsistensi MySQL lulus.

**Buka** [jadwal kapasitas](tests/Performance/capacity.json) dan [grafik kapasitas](reports/performance/capacity.html). Lalu cari “Ketahanan pada beban campuran” di laporan akhir.

> Pada stress testing, beban naik bertahap sampai 50 VU. Tahap 10 VU masih lulus. Pada 20 VU, p95 baca sudah melewati satu detik. Karena 11 sampai 19 VU belum diuji, saya belum bisa menyebut batas kapasitas yang tepat.
>
> Pada spike testing, beban melonjak dari 5 ke 50 VU. Setelah kembali ke 5 VU, pemulihan terkonfirmasi pada detik ke-45. Untuk soak testing, saya mempertahankan 5 VU selama 15 menit. p95 gabungan turun dari 533 menjadi 475 milidetik antara lima menit pertama dan terakhir. Hasilnya stabil selama pengamatan tersebut.

#### Distributed Execution · 17–20

**Buka** [konfigurasi empat kasus](tests/Performance/scaling.json), [koordinator PowerShell](tests/Performance/scaling.ps1) dan [skrip k6](tests/Performance/capacity.js). Cari `Start-Process`, `OFFSET`, `COUNT` dan `START_MS`.

> Saat aplikasi melambat, bagaimana saya tahu apakah alat pengujinya sendiri kewalahan? Saya membandingkan satu dan dua proses k6 pada beban total yang sama.
>
> Di materi Locust ada master dan worker. Dalam proyek ini, PowerShell mengatur akun dan waktu mulai. Proses k6 menghasilkan permintaan. Empat worker PHP di sisi aplikasi menerima permintaan tersebut. Jadi ada dua kelompok worker dengan tugas berbeda. Setelah selesai, Node.js menggabungkan statistik dari setiap proses.

**Buka** [scaling-report.cjs](tests/Performance/scaling-report.cjs) pada `points.push` dan `p95(points)`. Di [laporan distribusi](reports/performance/scaling.html), tunjukkan tabel hasil, lalu tabel sumber daya.

| Kasus | Proses × VU | RPS | p95 gabungan | Hasil |
|---|---:|---:|---:|---|
| PERF-22 | 1 × 10 | 7,275 | 608 ms | Lulus |
| PERF-23 | 2 × 5 | 7,025 | 735 ms | Lulus |
| PERF-24 | 1 × 50 | 10,375 | 7.567 ms | Gagal |
| PERF-25 | 2 × 25 | 11,025 | 5.242 ms | Gagal |

> Untuk PERF-25, dua proses mulai dengan selisih 15 milidetik. Proses pertama memulai 225 permintaan dan proses kedua 216. Totalnya 441 dalam 40 detik, atau 11,025 RPS. Saya gabungkan seluruh sampel waktu respons terlebih dahulu, lalu hitung p95 dari kumpulan itu.
>
> Pada 10 VU, kedua konfigurasi lulus. Pada 50 VU, p95 gabungan turun dari sekitar 7,57 ke 5,24 detik ketika beban dibagi. Meskipun demikian, p95 baca masih 5,21 detik dan tulis 5,43 detik. Targetnya masing-masing di bawah satu dan satu setengah detik. Jadi koordinasi berhasil, tetapi kedua tes 50 VU gagal karena terlalu lambat.
>
> Semua 1.428 respons valid. Rata-rata penggunaan CPU k6 di setiap kasus kurang dari 0,40% kapasitas 12 prosesor logis. Sampel ini tidak menunjukkan CPU penguji jenuh. Namun, semua proses berbagi satu komputer dan setiap konfigurasi baru dijalankan sekali. Untuk memastikan penyebab perlambatan, saya perlu mengulang eksperimen dengan mesin penguji terpisah.

**Jika dosen meminta eksekusi penuh**, jalankan `./tests/Performance/run.ps1 -Scaling`. Tunjukkan ID eksekusi dan baris `PERF-25 / 2 x 25 VU` saat tahap tersebut dimulai. Tunggu sampai laporan baru terbentuk sebelum membandingkan angka. [Rincian koordinasi dan ambang](STQA.md#milestone-22).

### Transisi dari presenter 2 ke presenter 3

**Saat menit ke-20**, tunjukkan p95 PERF-25 untuk terakhir kali. Serahkan Terminal B setelah proses k6 selesai.

> Dengan dua proses k6, p95 pada 50 pengguna masih sekitar 5,24 detik. Angka itu menunjukkan waktu tunggu, tetapi apa yang dilihat pengguna setelah mengeklik tombol? Rekan saya akan memperlihatkannya lewat browser, lalu menunjukkan bagaimana tim memeriksa setiap perubahan di GitHub.

## Presenter 3

**Menit 20–30 · Milestone 10–15 dan 23–28 · Terminal B dan GitHub Actions**

> Saya akan mengikuti langkah pengguna saat memilih jawaban. Setelah melihat satu alur yang berhasil, kita akan membuka rekaman saat pilihan urutan postingan berubah sendiri.

### Bab 11

**Menit 20–24**

**Modern Browser Automation · Terminal B.** Pastikan k6 sudah berhenti. Buka [konfigurasi Playwright](tests/UI/playwright.config.ts), [interactions.spec.ts](tests/UI/specs/interactions.spec.ts) pada `UI-ANSWER-03` dan [discussion.ts](tests/UI/pages/discussion.ts) pada `accept()`.

> Sekarang saya berpindah ke sudut pandang pengguna. Playwright menjalankan Chromium. Di file spesifikasi saya memilih komentar kedua sebagai jawaban. Detail klik dan pencarian elemen ada di Page Object. Setelah halaman dimuat ulang, tes memastikan hanya ada satu tanda jawaban dan tanda itu berada pada komentar kedua.

**Jalankan satu kasus dengan browser terlihat** setelah menyimpan salinan laporan lengkap beserta folder pendukungnya. Jika waktu terbatas, langsung gunakan rekaman.

```powershell
npm --prefix tests/UI test -- --headed --grep "UI-ANSWER-03"
```

**Menit 22–24.** Buka salinan laporan lengkap untuk melihat defect. Laporan dari perintah di atas hanya memuat satu kasus.

**Tunjukkan** salinan [laporan browser lengkap](reports/playwright/html/index.html). Cari `UI-NAV-08`, buka trace atau video, lalu berhenti tepat setelah klik **Next**. Tunjukkan tiga kegagalan lain melalui tangkapan layar.

| File dan kasus | Narasi saat menunjukkan bukti |
|---|---|
| [discovery.spec.ts](tests/UI/specs/discovery.spec.ts) · UI-NAV-08 | “Ini DEF-003. Di halaman pertama saya pilih Date. Setelah Next, label kembali ke Best. Tes berhenti pada pemeriksaan label, jadi pemeriksaan isi halaman kedua belum dijalankan.” |
| [posts.spec.ts](tests/UI/specs/posts.spec.ts) · UI-POST-03 | “Ini DEF-004. Formulir menyebut isi postingan opsional, tetapi ketika saya hanya mengisi judul, validasi mewajibkan deskripsi. Saya mencatat ketidaksesuaian ini. Perlu klarifikasi apakah label atau aturan validasinya yang harus berubah.” |
| [messaging.spec.ts](tests/UI/specs/messaging.spec.ts) · UI-DM-08 | “Ini DEF-005. Akun inbox memilih percakapan dengan writer. Seharusnya riwayat terbuka. Tautan menggunakan ID angka, sedangkan pencarian memakai username. Pada data uji, hasilnya HTTP 404.” |
| [messaging.spec.ts](tests/UI/specs/messaging.spec.ts) · UI-NOTIF-07 | “Ini DEF-006. Bob memilih jawaban milik artist. Notifikasi semestinya menyebut Bob sebagai pemilih. Yang muncul justru artist, sehingga seolah-olah ia memilih jawabannya sendiri.” |

> Jika saya memilih lima kasus tadi, hasil yang tercatat adalah satu lulus dan empat gagal. Pada eksekusi lengkap, 77 dari 81 tes browser lulus. Empat kegagalannya sama.

> Tadi kita menemukan masalah dengan menjalankan tes di browser. Bagaimana supaya tim mengetahui jika perubahan berikutnya menimbulkan masalah baru? Mari lihat pemeriksaan otomatis yang berjalan saat kode dikirim ke GitHub.

### Bab 9 dan 10

**Menit 24–29**

**Menit 24–25 · DevOps.** Buka [workflow lint](.github/workflows/lint.yml) dan [hasil lint lokal](reports/lint/index.html). Sorot langkah yang menjalankan `npm --prefix tests/CI run lint`.

> Bagaimana tim mendapatkan umpan balik yang sama setiap kali mengirim perubahan? Kami menjalankan pemeriksaan yang sama di komputer pengembang dan GitHub Actions. PHP bisa lolos pemeriksaan sintaks tetapi gagal pada aturan format Pint. Saya mempertahankan temuannya agar kondisi proyek lama tetap bisa diaudit.

**Menit 25–26 · Continuous Integration.** Tunjukkan [workflow CI](.github/workflows/ci.yml), [baseline](tests/CI/baseline.json) dan [hasil gate](https://github.com/ChristopherJ123/Proyek_WFD_Kelompok_8/actions/runs/52462295179). Cari `fail-fast: false` dan **Evaluasi regresi**.

> Job tes berjalan paralel. Ketika Pest menemukan defect, Playwright tetap berjalan dan laporan masing-masing diunggah. Di sini 238 tes lulus dan sembilan gagal. Kesembilan kegagalan sesuai dengan nama kasus dan pesan assertion yang sudah dicatat. Karena itu evaluasi regresi lulus, tetapi gate produksi tetap memblokir rilis.

**Menit 26–27 · Continuous Delivery.** Buka [eksekusi yang disetujui](https://github.com/ChristopherJ123/Proyek_WFD_Kelompok_8/actions/runs/52464981468). Tunjuk **Paket dan validasi QA**, **Persetujuan manual QA**, lalu artifact `qa-approved`.

> Paket untuk QA boleh ditinjau dengan defect yang diketahui. Reviewer menyetujui kandidat untuk pengujian di environment stqa-qa. Setelah itu checksum diverifikasi ulang agar ZIP yang dipromosikan sama dengan yang diperiksa. Persetujuan ini hanya berlaku untuk kandidat tersebut.

**Menit 27–29 · Deployment dan smoke test.** Buka [STQA Temporary QA](https://github.com/ChristopherJ123/Proyek_WFD_Kelompok_8/actions/runs/52467272769), [identitas paket](tests/CI/approved.json) dan [deploy.py](tests/CI/deploy.py). Tunjuk `unpack`, `smoke` dan `finally`. Gunakan Summary di GitHub atau [laporan lokal](reports/deployment/summary.md).

> Versi yang saya jalankan adalah commit aplikasi 4895458. Commit skrip deployment bisa berbeda. Saya mengambil ZIP yang sudah disetujui, memeriksa identitas dan SHA-256, lalu menjalankannya tanpa build ulang. Aplikasi memakai server lokal dan database SQLite sementara di runner.
>
> DEP-01 dan DEP-02 memeriksa apakah Laravel aktif dan endpoint kesehatan merespons. DEP-03 mencari formulir login serta token CSRF. Pada DEP-04, saya mencari judul postingan yang baru dibuat di halaman Explore. DEP-05 membandingkan isi CSS dan JavaScript lewat HTTP dengan berkas dalam paket. DEP-06 membaca postingan tadi melalui koneksi database Laravel.
>
> Keenam pemeriksaan lulus pada paket ini. Setelah tes, server dihentikan dan direktori sementara dihapus. Ini contoh deployment otomatis ke lingkungan QA setelah persetujuan. Kami tidak merilis aplikasi ke produksi.

**Jika diminta menjalankan ulang**, gunakan [perintah lokal](STQA.md#reproduksi-lokal-tanpa-build) atau pilih **Re-run all jobs** pada eksekusi **STQA Temporary QA** yang memakai paket tersebut selama artifact masih tersedia. Tidak perlu menyetujui kandidat lain untuk mendemonstrasikan paket ini.

### Penutup

**Menit 29–30**

> Dalam 28 milestone, kami menjalankan 278 kasus yang terdiri dari 247 tes fungsional, 25 skenario kinerja dan 6 pemeriksaan setelah deployment. Saat membaca hasilnya, kita perlu membedakan jumlah tes yang gagal dari jumlah masalah yang ditemukan.


**Kembali ke** [tabel temuan](STQA.md#temuan). Tunjuk kolom terakhir sambil menghitung.

> DEF-001 muncul dua kali, di tes HTTP dan BDD. DEF-002 muncul tiga kali, di unit, HTTP dan BDD. Empat masalah browser masing-masing muncul sekali. Jadi dua ditambah tiga ditambah empat menghasilkan sembilan tes gagal, yang mewakili enam defect unik.
>
> Dari sisi kinerja, hasil yang paling penting adalah aplikasi bisa memberikan respons yang benar tetapi terlalu lambat untuk pengguna. Itulah alasan saya memeriksa kebenaran hasil dan waktu respons secara terpisah. Seluruh temuan tetap terbuka agar bisa direproduksi. Terima kasih, kami siap menunjukkan kembali bagian kode atau bukti yang ingin ditinjau.

## Menyiapkan laporan

**Cadangan presenter 3.** Untuk mereproduksi satu alur yang lulus dan empat defect browser, simpan laporan lengkap terlebih dahulu lalu jalankan perintah berikut di Terminal B. Perintah kedua menjalankan lint secara terpisah tanpa perbaikan otomatis. Saat presentasi, gunakan hasil GitHub Actions yang sudah tersedia.

```powershell
npm --prefix tests/UI test -- --grep "UI-ANSWER-03|UI-NAV-08|UI-POST-03|UI-DM-08|UI-NOTIF-07"
npm --prefix tests/CI run lint
```


Gunakan bagian ini saat latihan atau jika dosen meminta pengujian lengkap. Jalankan **satu perintah pada satu waktu**. Perintah yang mengungkap defect atau pelanggaran ambang dapat mengembalikan kode keluar 1. Periksa nama kasus dan isi laporan terbaru sebelum menyimpulkan penyebabnya.

**Terminal A** setelah isolasi SQLite. Skrip cakupan membutuhkan Xdebug. [Panduan regresi Pest dan Behat](STQA.md#perintah-pengujian).

```powershell
./tests/coverage-services.ps1
php @phpOptions vendor/bin/pest tests/Feature/TestDoubles tests/Unit/TestDoubles tests/Feature/Characterization tests/Unit/Services tests/Feature/Patching --compact --log-junit reports/combined/regression.xml
php tests/BDD/report.php
```

**Terminal B** untuk laporan k6 dan Playwright. Tiga tahap Little’s Law masing-masing berlangsung 75 detik. Empat kasus distribusi masing-masing berlangsung 40 detik di luar persiapan dan sinkronisasi. Uji ketahanan memerlukan tambahan waktu untuk dua pengukuran acuan. Jalankan hanya bagian yang diperlukan.

```powershell
# Bab 6
./tests/Performance/run.ps1 -LittleLaw

# Bab 7
./tests/Performance/run.ps1 -Capacity
./tests/Performance/run.ps1 -Endurance
./tests/Performance/run.ps1 -Scaling

# Bab 11, buat kembali laporan lengkap setelah demo terpilih
npm --prefix tests/UI test
```

Untuk membuat ulang laporan pendukung, ikuti [baseline](STQA.md#menjalankan-k6-di-windows), [beban dan volume](STQA.md#menjalankan-milestone-17) serta [transaksi](STQA.md#menjalankan-transaksi). Jika pengujian terhenti sebelum menghasilkan laporan, periksa konfigurasi dan log eksekusi. Jangan menyajikan laporan lama sebagai hasil perintah yang baru dijalankan.
