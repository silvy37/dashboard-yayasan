# Panduan Instalasi — Dashboard Yayasan Al-Muhtarom

Panduan ini untuk orang awam. Ikuti **berurutan**. Perkiraan waktu: 45–60 menit.

Aplikasi terdiri dari dua bagian:

| Bagian | Isi | Tempat |
|---|---|---|
| **Backend** | 19 berkas `.gs` + `appsscript.json` (folder `backend/`) | Google Apps Script (editor di browser) |
| **Frontend** | Folder `dashboard-yayasan/` (berkas ZIP ini) | GitHub Pages (gratis) |

> **Aturan emas keamanan:** token, API key, dan kata sandi **tidak pernah** ditulis di berkas mana pun. Semuanya diisi lewat dashboard dan disimpan di *Script Properties*. Satu-satunya nilai yang Anda tulis di frontend adalah URL `/exec` (bukan rahasia).

---

## Bagian 1 — Backend (Google Apps Script)

1. Masuk ke akun Google **yayasan** (akun ini akan menjadi pemilik database & Super Admin pertama).
2. Buka **https://script.google.com** → **Proyek baru**. Beri nama: `Backend Dashboard Al-Muhtarom`.
3. Klik ikon roda gigi **Setelan proyek** → centang **Tampilkan file manifes "appsscript.json"**.
4. Kembali ke **Editor**. Buat berkas skrip satu per satu (tombol **+** → **Skrip**) **dengan urutan dan nama persis berikut**, lalu salin isi masing-masing dari folder `backend/`:

   ```
   00_Config      01_Core        02_Router      03_Setup
   10_Auth        20_Publik      21_PPDB        22_Akademik
   23_Impor       30_Absensi     31_Notif       32_Jadwal
   33_AI          40_Elearning   41_Nilai       50_Dokumen
   60_Laporan     70_Pemicu      80_DataDummy
   ```
   Hapus isi berkas bawaan `Code.gs` (atau hapus berkasnya). Ganti isi `appsscript.json` dengan isi berkas `appsscript.json` dari folder `backend/`.
5. Klik **Simpan** (ikon disket).
6. Di bilah atas pilih fungsi **`setupAppEnvironment`** → **Jalankan** → **Tinjau izin** → pilih akun yayasan → **Lanjutan** → **Buka (tidak aman)** → **Izinkan**. (Peringatan ini normal untuk skrip milik sendiri.)
7. Buka **Log eksekusi**. **Catat sekarang** di tempat aman:
   - **Username & password AKSES DARURAT** (hanya tampil sekali).
   - URL spreadsheet database.
8. **Deploy** → **Deployment baru** → ikon roda gigi → **Aplikasi web**:
   - *Jalankan sebagai*: **Saya**
   - *Yang memiliki akses*: **Siapa saja**
   - Klik **Deploy** → salin **URL aplikasi web** (berakhiran `/exec`).

> Setup aman dijalankan ulang: tidak menimpa data maupun rahasia yang sudah ada. Setup membuat spreadsheet, folder Drive, 4 pemicu waktu, template surat bawaan, dan mendaftarkan akun Anda sebagai **Super Admin**.

---

## Bagian 2 — Login Google untuk pegawai (OAuth Client ID)

1. Buka **https://console.cloud.google.com** → buat proyek baru `Al-Muhtarom`.
2. **APIs & Services → OAuth consent screen** → *External* → isi nama aplikasi & email → simpan. Tambahkan email pegawai sebagai *Test users* (atau *Publish app*).
3. **APIs & Services → Credentials → Create credentials → OAuth client ID** → *Web application*.
   - **Authorized JavaScript origins**: `https://USERNAME.github.io` (alamat GitHub Pages Anda, tanpa garis miring di akhir).
4. Salin **Client ID** (format `123…apps.googleusercontent.com`). Client ID akan diisi lewat dashboard di Bagian 4.

---

## Bagian 3 — Frontend ke GitHub Pages (lewat terminal)

> **Jangan** memakai tombol *Upload files* di situs GitHub — struktur folder `css/` dan `js/` akan rusak.

1. Ekstrak ZIP. Buka berkas **`js/config.js`**, ganti `GANTI_DENGAN_ID_DEPLOYMENT` sehingga menjadi URL `/exec` Anda, simpan.
2. Pasang Git: https://git-scm.com/download/win (pengaturan bawaan).
3. Buat akun & repository di https://github.com → **New repository** → nama `dashboard-yayasan` → **Public** → *jangan* centang README.
4. Buka **PowerShell**, masuk ke folder hasil ekstrak (yang berisi `index.html`):
   ```powershell
   cd "C:\Users\NamaAnda\Downloads\dashboard-yayasan"
   ```
   Pastikan `index.html` terlihat:
   ```powershell
   dir
   ```
5. Jalankan satu per satu:
   ```powershell
   git config --global user.name "Nama Anda"
   ```
   ```powershell
   git config --global user.email "email-github@contoh.com"
   ```
   ```powershell
   git init
   ```
   ```powershell
   git add .
   ```
   ```powershell
   git commit -m "Rilis pertama"
   ```
   ```powershell
   git branch -M main
   ```
   ```powershell
   git remote add origin https://github.com/USERNAME/dashboard-yayasan.git
   ```
   ```powershell
   git push -u origin main
   ```
   Saat diminta *password*, tempel **Personal Access Token** (bukan sandi GitHub): https://github.com/settings/tokens → *Generate new token (classic)* → centang **repo** → salin `ghp_…`. Mengetik/menempel token memang tidak menampilkan karakter — itu normal.
6. Di repository: **Settings → Pages** → *Deploy from a branch* → **main** / **(root)** → **Save** → centang **Enforce HTTPS** (wajib untuk kamera absensi).
7. Tunggu 1–2 menit hingga muncul `Your site is live at https://USERNAME.github.io/dashboard-yayasan/`.

**Pembaruan berikutnya:** `git add .` → `git commit -m "perubahan"` → `git push`. Bila tampilan belum berubah tekan **Ctrl + Shift + R**.

---

## Bagian 4 — Login pertama & konfigurasi

1. Buka `https://USERNAME.github.io/dashboard-yayasan/masuk.html?darurat=1` → masuk dengan **akses darurat** (Bagian 1 langkah 7).
2. **Pengaturan → Kunci Layanan** → tempel **Google OAuth Client ID** → Simpan.
3. **Pengaturan → Umum** → isi **APP_URL** = `https://USERNAME.github.io/dashboard-yayasan/` (dipakai di tautan WhatsApp & QR dokumen) → Simpan.
4. **Keluar**, lalu masuk lewat `masuk.html` tab **Pegawai → Masuk dengan Google** memakai akun yayasan (sudah terdaftar sebagai Super Admin).
5. Segera **Pengaturan → Kunci Layanan → Reset kredensial akses darurat**, simpan sandi baru di tempat aman.
6. **Pengaturan → Jenjang & Kop**: isi nama resmi, alamat, logo, kepala, format NIS & nomor surat, jam masuk (batas terlambat). E-learning bawaan hanya **MI**; akun murid otomatis bawaan hanya **MI**.
7. **Pengguna & Hak → Tambah pegawai**: daftarkan email Google guru, wali kelas, Admin TU.

---

## Bagian 4b — Data dummy untuk uji coba (opsional, hapus sebelum data asli)

Untuk mencoba semua menu sebelum data sekolah diisi:

1. **Pengaturan → Data Dummy** (khusus Super Admin) → **Buat data dummy**. Atau dari editor Apps Script: jalankan `buatDataDummy`.
2. Dibuat ±150 murid (PAUD 20 · RA 30 · MI 100), 25 guru, 10 kelas, mapel & penugasan, orang tua + akun portal, jadwal tersusun, absensi 10 hari sekolah, nilai MI, 15 pendaftar PPDB, materi & 1 kuis aktif.
3. Catat **satu sandi bersama** untuk semua akun murid & wali dummy (tampil sekali, juga di log editor). Contoh NIS murid & nomor WA wali ditampilkan.
4. Aman: NIS dummy berawalan `99`, nomor PPDB `PPDB-DMY-…`, nomor WA `08990000…` dan email `*.test` **tidak pernah dikirimi WhatsApp/email**, penghitung NIS & nomor pendaftaran asli tidak bergeser.
5. Sebelum mengisi data asli: **Pengaturan → Data Dummy → Hapus semua data dummy** → ketik `HAPUS`. Atau dari editor: jalankan `hapusDataDummy`. Ikut terhapus: absensi, nilai, progres, hasil ujian, antrean, dan kontak CRM yang terbentuk dari data dummy. Data asli dan log audit tidak tersentuh.

> Guru dummy memakai email `…@guru-dummy.test` sehingga tidak bisa login Google. Untuk mencoba tampilan guru/wali kelas, beri akun Google Anda sendiri peran Guru/Wali Kelas lalu atur penugasannya.

---

## Bagian 5 — Data awal (impor)

Menu **Impor Data**, urutan: **Kelas → Mapel → Guru → Murid**.
- Unggah CSV dari Excel (*Save As → CSV UTF-8*) atau tempel tautan Google Sheets lama (hanya dibaca).
- Periksa **Tabel Pemetaan Kolom** → **Uji Pindai (Dry-run)** → **Jalankan Impor Nyata**. Aman diulang (tidak membuat data ganda).
- Lalu **Kelas & Mapel → Penugasan Guru**: tentukan guru pengampu tiap mapel/kelas (dipakai jadwal, e-learning, nilai).

---

## Bagian 6a — Notifikasi EMAIL (kanal utama, langsung aktif)

Email dikirim dari akun Google yang men-deploy backend (tanpa biaya, tanpa token).
1. **Notifikasi** → pastikan saklar **Email Google** ON. Bila belum semua kejadian memakai email, tekan **Aktifkan email untuk semua kejadian**.
2. Isi **Batas email / hari** sesuai akun: Gmail gratis ±100/hari; **Google Workspace for Education** (gratis untuk sekolah/yayasan terdaftar) ±1.500/hari. Pesan ke alamat yang sama digabung jadi satu email agar hemat kuota.
3. Email orang tua diambil dari formulir PPDB ("Email orang tua"), impor data (kolom *Email Wali*), atau Data Murid. Guru menerima pengingat jadwal ke email Google-nya.
4. Uji: **Kirim pesan uji** → kanal *Email* → **Proses antrean sekarang**.

## Bagian 6 — WhatsApp (Fonnte) — opsional, bisa ON/OFF

Selama token belum diisi, saklar WA **mati** dan pesan hanya tertahan di antrean (kedaluwarsa 24 jam).
1. Siapkan **nomor/SIM khusus sekolah** (bukan nomor pribadi).
2. Daftar di **fonnte.com** → tambah perangkat → pindai QR dengan WhatsApp nomor sekolah → salin **token**.
3. **Pengaturan → Kunci Layanan** → tempel token Fonnte → Simpan.
4. **Notifikasi WA** → nyalakan saklar **Kanal WhatsApp**. Atur **Batas pesan/hari** (bawaan 150 — cukup untuk ±100 pesan harian), batch 10, jeda 3–8 detik.
5. Tekan **Kirim pesan uji** → **Proses antrean sekarang** untuk memastikan.

Saklar bisa dimatikan kapan saja (mis. saat libur). Tiap kejadian (absensi, PPDB, nilai, rapor, pengingat guru) dapat dimatikan sendiri di tab **Templat per Kejadian**.

---

## Bagian 6b — Kartu siswa, tombol Masuk, dan Cek PPDB

- **Kartu Siswa → Desain Kartu**: atur per jenjang warna header/garis/latar/teks, judul & label, data yang tampil (logo, foto, NISN, TTL, kelas, tahun ajaran), posisi QR, dan sisi belakang (ketentuan, masa berlaku, nama kepala). Pratinjau langsung; centang **Sisi belakang** sebelum mencetak bolak-balik.
- Situs publik memiliki tombol **Masuk** di kanan atas (dan di menu ponsel).
- Halaman login punya tab **Cek PPDB** untuk orang tua yang sudah mendaftar tetapi belum punya akun (`masuk.html?tab=ppdb`).

## Bagian 7 — AI penyusun jadwal (opsional)

1. Ambil API key gratis di **aistudio.google.com/apikey**.
2. **Pengaturan → Penyedia AI** → kartu *Google Gemini* → tempel kunci → **Simpan** → pilih model → otomatis diuji (✓).
3. **Jadwal → Usulan AI**. Hasil AI selalu divalidasi server (bentrok guru/ruang/batas jam). Bila AI gagal, gunakan **Susun Otomatis** atau input manual.

Yang dikirim ke AI hanya nama guru, mapel, kelas, jam, ruang, aturan — **tanpa data murid**.

---

## Bagian 8 — Dokumen & tanda tangan

1. **Dokumen → Pejabat Penanda Tangan**: tambah kepala madrasah/RA/PAUD (email Google + PIN awal 6 digit). Pejabat dapat mengganti PIN sendiri.
2. Template bawaan (Surat Keterangan Aktif, Surat Umum) dibuat setup di folder Drive *Template Dokumen*. Ubah tampilannya langsung di Google Docs, lalu **Pindai ulang**.
3. **Buat Dokumen** → isi form → **Ajukan TTD** → pejabat menyetujui dengan PIN → PDF ber-QR terbit otomatis. Keaslian dicek di `verifikasi.html`.

---

## Pembaruan backend

Setelah mengubah berkas `.gs`: **Deploy → Kelola deployment → ✏ Edit → Versi: Versi baru → Deploy**. URL `/exec` tetap sama (tidak perlu mengubah `config.js`).

## Pemicu waktu (dibuat otomatis oleh setup)

| Pemicu | Jadwal | Tugas |
|---|---|---|
| `pemrosesGabungan` | tiap 1 menit | antrean WA/email, terbit dokumen, kumpul ujian otomatis, AI jadwal (keluar seketika bila tak ada pekerjaan) |
| `pembersihHarian` | 01.00 WIB | bersihkan antrean & log lama |
| `pengingatJadwalGuru` | 06.00 WIB (bisa diubah) | WA jadwal mengajar ke guru |
| `cadanganMingguan` | Minggu 02.00 | salinan spreadsheet ke folder Cadangan |

## Fungsi darurat di editor Apps Script

| Fungsi | Kegunaan |
|---|---|
| `resetAksesDarurat` | Membuat sandi darurat baru (tampil di log) |
| `rotasiSecretSesi` | Mengeluarkan SEMUA pengguna (bila curiga kebocoran) |
| `pasangPemicu` | Memasang ulang 4 pemicu |
| `buatDataDummy` / `hapusDataDummy` | Membuat / menghapus bersih data dummy uji coba (±150 murid, 25 guru) |
| `isiDataContoh` | Data contoh kecil (8 murid) yang permanen — untuk uji coba sebaiknya pakai `buatDataDummy` karena bisa dihapus bersih |

## Uji lokal tanpa Google (opsional, untuk pengembang)

Folder `uji-lokal/` (tidak ikut di-deploy) menjalankan backend `.gs` langsung di browser memakai emulator:
```powershell
powershell -ExecutionPolicy Bypass -File ".\uji-lokal\server.ps1"
```
Buka `http://localhost:8787/dashboard-yayasan/`. Akun demo: `admin@contoh.sch.id`, `tu@contoh.sch.id`, `imron@contoh.sch.id` (login Google disimulasikan); murid & wali ditampilkan di halaman login. DocumentApp (render PDF surat) dan pengiriman WA asli hanya berjalan di Google Apps Script.

## Pemecahan masalah

| Gejala | Solusi |
|---|---|
| Halaman menampilkan "Konfigurasi belum lengkap" | `js/config.js` belum berisi URL `/exec` yang benar |
| Tampilan polos tanpa warna | Struktur folder rusak (upload lewat web). Ulangi dari terminal |
| Login Google: "Email belum terdaftar" | Tambahkan email di **Pengguna & Hak** |
| Login Google gagal / tombol tidak muncul | Client ID salah, atau *Authorized JavaScript origins* belum berisi alamat GitHub Pages |
| Kamera absensi tidak menyala | Pastikan **Enforce HTTPS** aktif & izin kamera diberikan; alternatif ketik/pindai token dengan pemindai USB |
| Suara nama tidak terdengar | Tekan **Mulai pindai & aktifkan suara** sekali; perangkat tanpa suara Bahasa Indonesia otomatis memakai nada |
| Perubahan backend tidak berlaku | Deploy versi baru (lihat *Pembaruan backend*) |
| `Password authentication is not supported` saat push | Pakai Personal Access Token sebagai password |
