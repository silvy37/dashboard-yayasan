# Dashboard Yayasan Al-Muhtarom Pandantoyo-Temayang

Portal terpadu PAUD, RA, dan MI (PRD v1.2 FINAL): situs publik & berita, PPDB online + kanban, data murid & impor dengan pemetaan kolom,
kartu siswa ber-QR, absensi QR dengan suara nama murid (mode offline), jadwal (manual, otomatis, AI Gemini), e-learning & ujian anti-contek (MI),
nilai & rapor per jenjang, persuratan ber-QR dengan tanda tangan PIN, notifikasi WhatsApp (Fonnte) dengan saklar on/off & batas harian, CRM kontak, laporan.

- **Frontend (repo ini):** HTML/CSS/JavaScript vanilla, statis, di GitHub Pages. `js/config.js` hanya berisi URL `/exec`.
- **Backend:** Google Apps Script sebagai REST API JSON (berkas `.gs` terpisah, tidak ada di repo ini).
- **Database:** Google Sheets · **Berkas:** Google Drive · **Cache:** CacheService.

| Halaman | Fungsi |
|---|---|
| `index.html` | Situs publik (beranda, profil, berita, galeri, PPDB, daftar, cek status, kontak) |
| `masuk.html` | Login (tidak ditautkan di menu; ikon gembok kecil di footer) |
| `app.html` | Dashboard SPA semua peran |
| `ujian.html` | Layar ujian murid (layar penuh) |
| `verifikasi.html` | Cek keaslian dokumen lewat kode QR |

Instalasi lengkap: **[PANDUAN-INSTALASI.md](PANDUAN-INSTALASI.md)**.
