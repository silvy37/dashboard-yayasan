/* publik.js — Situs publik (tanpa login, data ter-cache lewat GET): beranda, profil jenjang, berita, galeri,
   info PPDB, formulir pendaftaran multi-langkah (tanpa unggah berkas), cek status, kontak. */
(function () {
  'use strict';
  const { ic, esc, fmt, toast } = UI, $ = UI.$;
  const H = $('#halaman');
  let B = null;
  const LINK = [['', 'Beranda'], ['profil', 'Profil'], ['galeri', 'Kegiatan'], ['berita', 'Berita'], ['ppdb', 'PPDB'], ['kontak', 'Kontak']];
  $('#navLogo').innerHTML = ic('grad');
  $('#menuPub').innerHTML = ic('menu');
  $('#navLinks').innerHTML = LINK.map(l => '<a href="#/' + l[0] + '" data-l="' + l[0] + '">' + l[1] + '</a>').join('');
  $('#tombolMasuk').innerHTML = ic('user', 'sm') + '<span class="akun-pub-tx">Masuk</span>';
  $('#menuPub').onclick = () => { const m = $('.pub-mobile'); if (m) { m.remove(); return; } document.body.insertAdjacentHTML('beforeend', '<nav class="pub-mobile">' + LINK.map(l => '<a href="#/' + l[0] + '">' + l[1] + '</a>').join('') + '<a class="btn btn-accent mt-16" href="#/daftar">Daftar Sekarang</a><a class="btn btn-primary mt-8" href="masuk.html">' + ic('user', 'sm') + ' Masuk Akun</a><a class="btn btn-outline mt-8" href="masuk.html?tab=ppdb">' + ic('search', 'sm') + ' Cek Status PPDB</a></nav>'); };

  if (!API.konfigValid()) { H.innerHTML = '<div class="container section"><div class="card"><h2>Konfigurasi belum lengkap</h2><p class="muted mt-8">Isi URL Web App Apps Script di <span class="mono">js/config.js</span>.</p></div></div>'; return; }

  const waLink = (no, pesan) => no ? 'https://wa.me/62' + String(no).replace(/\D/g, '').replace(/^0|^62/, '') + (pesan ? '?text=' + encodeURIComponent(pesan) : '') : '';
  const set = k => (B && B.set && B.set[k]) || '';
  const gambarFoot = () => {
    $('#foot').innerHTML = '<div class="container"><div class="grid g-4"><div><h4>Tentang Yayasan</h4><p style="opacity:.85;font-size:15px">' + esc(set('NAMA_YAYASAN')) + ' berkomitmen ' + esc(set('SLOGAN').toLowerCase() || 'mencetak generasi berakhlak mulia') + '.</p></div>' +
      '<div><h4>Jenjang Pendidikan</h4><ul>' + (B ? B.jenjang.map(j => '<li><a href="#/profil/' + j.kode + '">' + esc(j.nama) + '</a></li>').join('') : '') + '</ul></div>' +
      '<div><h4>Tautan Cepat</h4><ul><li><a href="#/">Beranda</a></li><li><a href="#/galeri">Kegiatan</a></li><li><a href="#/berita">Berita</a></li><li><a href="#/ppdb">PPDB Online</a></li><li><a href="#/cek-status">Cek Status Pendaftaran</a></li><li><a href="verifikasi.html">Verifikasi Dokumen</a></li></ul></div>' +
      '<div><h4>Kontak</h4><ul><li>' + esc(set('ALAMAT')) + '</li>' + (set('EMAIL') ? '<li><a href="mailto:' + esc(set('EMAIL')) + '">' + esc(set('EMAIL')) + '</a></li>' : '') + (set('WA_ADMIN') ? '<li><a href="' + waLink(set('WA_ADMIN')) + '" target="_blank" rel="noopener">WhatsApp ' + esc(set('WA_ADMIN')) + '</a></li>' : '') + '</ul></div></div>' +
      '<div class="bawah-foot"><span>© ' + new Date().getFullYear() + ' ' + esc(set('NAMA_YAYASAN') || 'Yayasan Al-Muhtarom Pandantoyo-Temayang') + '.</span><a class="kunci" href="masuk.html" aria-label="Masuk portal" title="Portal">' + ic('lock', 'sm') + '</a></div></div>';
    const w = $('#waFloat'); if (set('WA_ADMIN')) { w.hidden = false; w.href = waLink(set('WA_ADMIN'), 'Assalamu\'alaikum, saya ingin bertanya tentang Al-Muhtarom.'); w.target = '_blank'; w.rel = 'noopener'; w.innerHTML = ic('wa', 'lg'); }
  };

  async function muatBeranda() {
    if (B) return B;
    const r = await API.get('publik.getBeranda', {}, 300000);
    if (!r.ok) throw new Error(r.message);
    B = r.data; gambarFoot();
    return B;
  }
  async function rute() {
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, '')), seg = h.split('/').filter(Boolean), id = seg[0] || '';
    document.querySelectorAll('[data-l]').forEach(a => a.classList.toggle('on', a.dataset.l === (id === 'daftar' || id === 'cek-status' ? 'ppdb' : id)));
    const m = $('.pub-mobile'); if (m) m.remove();
    if (!B) H.innerHTML = '<div class="container section">' + UI.skeleton(6) + '</div>';
    try {
      await muatBeranda();
      const v = { '': beranda, profil, berita, galeri, ppdb, daftar, 'cek-status': cekStatus, kontak }[id] || beranda;
      await v(seg.slice(1));
      document.title = (id ? (LINK.find(l => l[0] === id) || ['', id === 'daftar' ? 'Pendaftaran' : id === 'cek-status' ? 'Cek Status' : ''])[1] + ' — ' : '') + 'Yayasan Al-Muhtarom';
    } catch (e) { H.innerHTML = '<div class="container section">' + UI.galat(e.message, true) + '</div>'; const u = H.querySelector('[data-ulang]'); if (u) u.onclick = () => { B = null; rute(); }; }
    window.scrollTo({ top: 0 });
  }
  window.addEventListener('hashchange', rute);

  /* ---------------- Beranda ---------------- */
  function beranda() {
    const s = B.statistik, buka = B.ppdb.filter(p => p.buka);
    const judul = esc(set('HERO_JUDUL') || 'Pendidikan Islami yang Hangat dan Terpercaya').replace(/(Islami|Terpercaya)/, '<span class="hl">$1</span>');
    H.innerHTML = '<section class="hero"><div class="container"><div><span class="eyebrow">PAUD · RA · MI Al-Muhtarom</span><h1 class="mt-16">' + judul + '</h1><p class="lead">' + esc(set('HERO_SUB')) + '</p>' +
      '<div class="aksi"><a class="btn btn-accent btn-lg" href="#/daftar">' + ic('userPlus', 'sm') + ' Daftar Sekarang</a><a class="btn btn-outline btn-lg" href="#/profil">Lihat Profil ' + ic('arrowR', 'sm') + '</a></div>' +
      '<div class="hero-stat"><div><b>' + s.murid + '+</b><span>Murid aktif</span></div><div><b>' + s.guru + '</b><span>Guru & ustadz/ah</span></div><div><b>' + s.jenjang + '</b><span>Jenjang pendidikan</span></div>' + (set('STAT_ALUMNI') ? '<div><b>' + esc(set('STAT_ALUMNI')) + '</b><span>Alumni</span></div>' : '') + '</div></div>' +
      '<div class="hero-visual">' + (set('HERO_GAMBAR') ? '<img src="' + esc(set('HERO_GAMBAR')) + '" alt="Kegiatan belajar di Al-Muhtarom" fetchpriority="high">' : '<div class="pola"></div><div style="position:absolute;inset:0;display:grid;place-items:center;color:#fff;opacity:.9">' + ic('school', 'xl').replace('ic xl', 'ic') .replace('<svg', '<svg style="width:120px;height:120px"') + '</div>') +
      '<div class="kartu-mengambang"><span class="ic-box dark">' + ic('calendar') + '</span><div class="grow"><b>' + (buka.length ? 'PPDB ' + esc(buka[0].ta) + ' dibuka' : 'Informasi PPDB') + '</b><div class="small muted">' + (buka.length ? buka.map(p => p.jenjang + ': sisa ' + p.sisa + ' kursi').join(' · ') : 'Pantau jadwal pendaftaran berikutnya') + '</div></div><a class="btn btn-primary btn-sm" href="#/ppdb">Info</a></div></div></div></section>' +
      '<section class="section alt"><div class="container"><div class="sec-head"><div><h2>Mengapa Al-Muhtarom?</h2><p>Lingkungan belajar yang hangat, disiplin, dan dekat dengan orang tua.</p></div></div><div class="grid g-4">' +
      [['heart', 'Akhlak & adab', 'Pembiasaan doa, sholat berjamaah, dan adab sehari-hari sejak usia dini.'], ['book', 'Program tahfidz', 'Target hafalan bertahap dengan ujian tasmi dan pendampingan asatidz.'], ['zap', 'Belajar digital', 'E-learning dan ujian berbasis komputer untuk MI, materi bisa diakses dari rumah.'], ['wa', 'Kabar langsung', 'Orang tua menerima kabar kehadiran dan nilai melalui WhatsApp.']]
        .map(f => '<div class="card fitur"><span class="ic-box">' + ic(f[0]) + '</span><h3>' + f[1] + '</h3><p>' + f[2] + '</p></div>').join('') + '</div></div></section>' +
      '<section class="section"><div class="container"><div class="sec-head"><div><h2>Jenjang Pendidikan</h2><p>Tiga jenjang berkesinambungan di bawah satu yayasan.</p></div><a class="btn btn-outline" href="#/profil">Profil lengkap ' + ic('arrowR', 'sm') + '</a></div><div class="grid g-3">' +
      B.jenjang.map((j, i) => '<a class="card hover jenjang-card" href="#/profil/' + j.kode + '" style="text-decoration:none;color:inherit"><span class="badge ' + ['info', 'accent', 'green'][i % 3] + ' tag">' + esc(j.kode) + '</span><span class="ic-box ' + ['info', 'accent', ''][i % 3] + '">' + ic(['smile', 'star', 'grad'][i % 3]) + '</span><h3>' + esc(j.nama) + '</h3><p class="muted small">' + esc(j.deskripsi || '') + '</p><ul>' + j.keunggulan.map(k => '<li>' + ic('checkCircle', 'sm') + esc(k) + '</li>').join('') + '</ul><span class="link-btn">Selengkapnya ' + ic('arrowR', 'sm') + '</span></a>').join('') + '</div></div></section>' +
      (B.galeri.length ? '<section class="section alt"><div class="container"><div class="sec-head"><div><h2>Kegiatan Santri</h2><p>Potret keseharian belajar dan berkegiatan.</p></div><a class="btn btn-outline" href="#/galeri">Galeri ' + ic('arrowR', 'sm') + '</a></div>' + mosaik(B.galeri.slice(0, 7)) + '</div></section>' : '') +
      '<section class="section"><div class="container"><div class="split half"><div class="card"><span class="eyebrow">PPDB</span><h2 class="mt-16" style="font-size:26px">Penerimaan Peserta Didik Baru</h2><p class="muted mt-8">Daftar online tanpa unggah berkas. Nomor pendaftaran dikirim ke WhatsApp orang tua.</p><div class="list mt-16">' +
      B.ppdb.map(p => '<div class="item"><span class="ic-box sm">' + ic('school', 'sm') + '</span><div class="grow"><div class="t">' + esc(p.jenjang) + ' · ' + esc(p.ta) + '</div><div class="s">' + (p.buka ? 'Dibuka' + (p.selesai ? ' s.d. ' + fmt.tglP(p.selesai) : '') : 'Ditutup') + '</div></div><b class="num">' + p.sisa + '<span class="xs muted"> / ' + p.kuota + ' kursi</span></b></div>').join('') + '</div><div class="row gap-8 mt-24"><a class="btn btn-accent" href="#/daftar">Daftar Sekarang</a><a class="btn btn-outline" href="#/cek-status">Cek Status</a></div></div>' +
      '<div><div class="sec-head"><div><h2 style="font-size:26px">Berita Terbaru</h2></div><a class="link-btn" href="#/berita">Semua berita ' + ic('arrowR', 'sm') + '</a></div><div class="list">' + B.berita.slice(0, 4).map(b => '<a class="item white" href="#/berita/' + esc(b.slug) + '" style="text-decoration:none;color:inherit"><span class="ic-box sm">' + ic('news', 'sm') + '</span><div class="grow"><div class="row gap-8"><span class="badge green">' + esc(b.kategori) + '</span><span class="xs muted">' + fmt.tgl(b.tanggal) + '</span></div><div class="t mt-4">' + esc(b.judul) + '</div></div></a>').join('') + '</div></div></div></div></section>' +
      '<section class="section" style="padding-top:0"><div class="container"><div class="cta-band"><div><h2>Ada pertanyaan seputar pendaftaran?</h2><p>Tim administrasi siap membantu pada hari kerja. Hubungi kami lewat WhatsApp.</p></div><a class="btn btn-accent btn-lg" href="' + (set('WA_ADMIN') ? waLink(set('WA_ADMIN'), 'Assalamu\'alaikum, saya ingin bertanya tentang PPDB Al-Muhtarom.') : '#/kontak') + '" target="_blank" rel="noopener">' + ic('wa', 'sm') + ' Chat WhatsApp</a></div></div></section>';
  }
  const mosaik = g => '<div class="mosaik">' + g.map((x, i) => '<figure class="' + (i === 0 ? 'besar' : '') + '">' + (x.url ? '<img src="' + esc(x.url) + '" alt="' + esc(x.judul) + '" loading="lazy" decoding="async">' : '<div class="ph">' + ic('image', 'xl') + '</div>') + '<figcaption>' + esc(x.judul) + '</figcaption></figure>').join('') + '</div>';

  /* ---------------- Profil ---------------- */
  function profil(p) {
    const j = B.jenjang.find(x => x.kode === p[0]) || null;
    if (!j) { H.innerHTML = '<section class="section"><div class="container"><div class="sec-head"><div><span class="eyebrow">Profil Lembaga</span><h1 class="mt-16">' + esc(set('NAMA_YAYASAN')) + '</h1><p>' + esc(set('SLOGAN')) + '</p></div></div><div class="grid g-3">' + B.jenjang.map(x => '<a class="card hover" href="#/profil/' + x.kode + '" style="text-decoration:none;color:inherit"><span class="ic-box mb-16">' + ic('school') + '</span><h3>' + esc(x.nama) + '</h3><p class="muted small mt-8">' + esc(x.deskripsi || '') + '</p></a>').join('') + '</div></div></section>'; return; }
    H.innerHTML = '<section class="hero" style="padding-bottom:40px"><div class="container" style="grid-template-columns:1fr"><div><a class="link-btn mb-16" href="#/profil">' + ic('arrowL', 'sm') + ' Semua jenjang</a><br><span class="eyebrow">' + esc(j.kode) + '</span><h1 class="mt-16">' + esc(j.nama) + '</h1><p class="lead">' + esc(j.deskripsi || '') + '</p></div></div></section>' +
      '<section class="section" style="padding-top:24px"><div class="container"><div class="split"><div class="col gap-24">' + (j.visi ? '<div class="card"><h3>Visi</h3><p class="mt-8 prose">' + esc(j.visi) + '</p></div>' : '') + (j.misi ? '<div class="card"><h3>Misi</h3><div class="mt-8 prose">' + esc(j.misi).replace(/\n/g, '<br>') + '</div></div>' : '') +
      '<div class="card"><h3>Keunggulan</h3><div class="grid g-2 mt-16">' + j.keunggulan.map(k => '<div class="item">' + ic('checkCircle', 'sm') + ' ' + esc(k) + '</div>').join('') + '</div></div></div>' +
      '<div class="col gap-16"><div class="card"><h4>Informasi</h4><div class="list mt-16 small"><div class="item">' + ic('clock', 'sm') + ' Masuk ' + esc(j.jamMasuk || '-') + ' · pulang ' + esc(j.jamPulang || '-') + '</div>' + (j.kepala ? '<div class="item">' + ic('user', 'sm') + ' Kepala: ' + esc(j.kepala) + '</div>' : '') + '<div class="item">' + ic('pin', 'sm') + ' ' + esc(j.alamat || set('ALAMAT')) + '</div>' + (j.telepon ? '<div class="item">' + ic('phone', 'sm') + ' ' + esc(j.telepon) + '</div>' : '') + '</div></div>' +
      '<a class="btn btn-accent btn-block" href="#/daftar?jenjang=' + j.kode + '">Daftar ke ' + esc(j.kode) + '</a></div></div></div></section>';
  }

  /* ---------------- Berita ---------------- */
  async function berita(p) {
    if (p[0]) {
      const r = await API.get('publik.getBerita', { slug: p[0] }, 300000);
      if (!r.ok) { H.innerHTML = '<div class="container section">' + UI.kosong('news', 'Berita tidak ditemukan', '', '<a class="btn btn-outline" href="#/berita">Kembali</a>') + '</div>'; return; }
      const b = r.data; document.title = b.judul + ' — Al-Muhtarom';
      H.innerHTML = '<article class="section"><div class="container" style="max-width:820px"><a class="link-btn mb-16" href="#/berita">' + ic('arrowL', 'sm') + ' Semua berita</a><div class="row gap-8 mt-16"><span class="badge green">' + esc(b.kategori) + '</span><span class="small muted">' + fmt.tglP(b.tanggal) + ' · ' + esc(b.penulis || 'Admin') + '</span></div><h1 class="mt-16" style="font-size:34px">' + esc(b.judul) + '</h1>' +
        (b.gambar ? '<img src="' + esc(b.gambar) + '" alt="" class="mt-24" style="border-radius:16px;width:100%;max-height:440px;object-fit:cover" loading="lazy">' : '') + '<div class="prose mt-24">' + esc(b.isi).split(/\n{2,}/).map(x => '<p>' + x.replace(/\n/g, '<br>') + '</p>').join('') + '</div>' +
        (b.lain.length ? '<h3 class="mt-32 mb-16">Berita lainnya</h3><div class="grid g-3">' + b.lain.map(kartuBerita).join('') + '</div>' : '') + '</div></article>';
      return;
    }
    let kat = '', hal = 1;
    const muat = async () => {
      const r = await API.get('publik.listBerita', { kategori: kat, hal }, 120000);
      if (!r.ok) throw new Error(r.message);
      const d = r.data;
      H.innerHTML = '<section class="section"><div class="container"><div class="sec-head"><div><span class="eyebrow">Kabar Yayasan</span><h1 class="mt-16" style="font-size:36px">Berita & Pengumuman</h1></div></div>' +
        '<div class="seg mb-24"><button class="' + (!kat ? 'on' : '') + '" data-k="">Semua</button>' + Object.keys(d.kategori).map(k => '<button class="' + (k === kat ? 'on' : '') + '" data-k="' + esc(k) + '">' + esc(k) + ' (' + d.kategori[k] + ')</button>').join('') + '</div>' +
        (d.rows.length ? '<div class="grid g-3">' + d.rows.map(kartuBerita).join('') + '</div>' : UI.kosong('news', 'Belum ada berita')) + (d.total > d.per ? UI.pager(d.total, d.hal, d.per) : '') + '</div></section>';
      H.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kat = b.dataset.k; hal = 1; muat(); });
      H.querySelectorAll('[data-hal]').forEach(b => b.onclick = () => { hal = Number(b.dataset.hal); muat(); });
    };
    await muat();
  }
  const kartuBerita = b => '<a class="card hover berita-card" href="#/berita/' + esc(b.slug) + '" style="text-decoration:none;color:inherit"><div class="img">' + (b.gambar ? '<img src="' + esc(b.gambar) + '" alt="" loading="lazy" decoding="async">' : ic('news', 'xl')) + '</div><div class="isi"><div class="row gap-8"><span class="badge green">' + esc(b.kategori) + '</span><span class="xs muted">' + fmt.tgl(b.tanggal) + '</span></div><h3>' + esc(b.judul) + '</h3><p>' + esc(b.ringkasan || '') + '</p></div></a>';

  function galeri() {
    H.innerHTML = '<section class="section"><div class="container"><div class="sec-head"><div><span class="eyebrow">Galeri</span><h1 class="mt-16" style="font-size:36px">Kegiatan Santri</h1><p>Dokumentasi kegiatan PAUD, RA, dan MI Al-Muhtarom.</p></div></div>' + (B.galeri.length ? mosaik(B.galeri) : UI.kosong('image', 'Galeri belum diisi')) + '</div></section>';
  }

  /* ---------------- PPDB ---------------- */
  function ppdb() {
    H.innerHTML = '<section class="section"><div class="container"><div class="sec-head"><div><span class="eyebrow">PPDB Online</span><h1 class="mt-16" style="font-size:36px">Penerimaan Peserta Didik Baru</h1><p>Pendaftaran tanpa unggah berkas. Data yang diminta hanya data umum anak dan orang tua.</p></div><div class="row gap-8"><a class="btn btn-outline" href="#/cek-status">Cek Status</a><a class="btn btn-accent" href="#/daftar">Daftar Sekarang</a></div></div>' +
      '<div class="grid g-3 mb-24">' + B.ppdb.map(p => '<div class="card"><div class="row between"><h3>' + esc(p.jenjang) + '</h3>' + (p.buka ? '<span class="badge ok">Dibuka</span>' : '<span class="badge">Ditutup</span>') + '</div><div class="muted small mt-4">Tahun ajaran ' + esc(p.ta) + '</div><div class="row between mt-16"><span class="small">Kuota</span><b class="num">' + p.terisi + ' / ' + p.kuota + '</b></div><div class="progress mt-8"><span style="width:' + Math.min(100, p.kuota ? p.terisi / p.kuota * 100 : 0) + '%"></span></div>' +
        '<div class="small muted mt-12">' + (p.mulai ? 'Mulai ' + fmt.tglP(p.mulai) : '') + (p.selesai ? ' · ditutup ' + fmt.tglP(p.selesai) : '') + '</div>' + (p.info ? '<p class="small mt-8">' + esc(p.info) + '</p>' : '') + (p.biaya ? '<div class="stat-foot mt-12"><span>Biaya</span><b>' + esc(p.biaya) + '</b></div>' : '') + (p.sisa === 0 && p.buka ? '<div class="alert warn mt-12">' + ic('info', 'sm') + '<div>Kuota penuh — pendaftar baru masuk daftar tunggu.</div></div>' : '') + '</div>').join('') + '</div>' +
      '<div class="card"><h3 class="mb-16">Alur pendaftaran</h3><div class="grid g-4">' + [['edit', 'Isi formulir', 'Data umum anak & orang tua, ±5 menit.'], ['wa', 'Terima nomor', 'Nomor pendaftaran dikirim ke WhatsApp.'], ['clipboard', 'Verifikasi', 'Tim TU memverifikasi; pantau di Cek Status.'], ['checkCircle', 'Diterima', 'Akun portal & kartu siswa dibuat otomatis.']].map((s, i) => '<div class="item" style="align-items:flex-start"><span class="ic-box sm dark">' + (i + 1) + '</span><div><div class="t">' + s[1] + '</div><div class="s">' + s[2] + '</div></div></div>').join('') + '</div></div></div></section>';
  }
  function daftar() {
    const qj = new URLSearchParams(location.hash.split('?')[1] || '').get('jenjang') || '';
    const buka = B.ppdb.filter(p => p.buka);
    if (!buka.length) { H.innerHTML = '<div class="container section">' + UI.kosong('calendar', 'Pendaftaran sedang ditutup', 'Pantau informasi PPDB berikutnya atau hubungi admin.', '<a class="btn btn-outline" href="#/kontak">Hubungi kami</a>') + '</div>'; return; }
    const S = { langkah: 1, d: { Jenjang: qj || buka[0].jenjang } };
    const gambar = () => {
      const L = ['Data Anak', 'Orang Tua', 'Konfirmasi'];
      H.innerHTML = '<section class="section"><div class="container" style="max-width:860px"><span class="eyebrow">Formulir PPDB</span><h1 class="mt-16" style="font-size:32px">Pendaftaran Peserta Didik Baru</h1><p class="muted mt-8 mb-24">Tanpa unggah berkas. Kolom bertanda <span class="text-accent">*</span> wajib diisi.</p>' +
        '<div class="card mb-24"><div class="stepper" style="margin:0">' + L.map((l, i) => (i ? '<span class="gar" style="' + (i < S.langkah ? 'background:var(--primary)' : '') + '"></span>' : '') + '<span class="st ' + (i + 1 === S.langkah ? 'on' : i + 1 < S.langkah ? 'done' : '') + '"><span class="n">' + (i + 1 < S.langkah ? ic('check', 'sm') : i + 1) + '</span>' + l + '</span>').join('') + '</div></div><form class="card" novalidate data-f></form></div></section>';
      const f = H.querySelector('[data-f]');
      const opsiJ = buka.map(p => [p.jenjang, (B.jenjang.find(j => j.kode === p.jenjang) || {}).nama + (p.sisa === 0 ? ' (daftar tunggu)' : ' — sisa ' + p.sisa + ' kursi')]);
      const F = (name, label, type, extra) => Object.assign({ name, label, type: type || 'text' }, extra || {});
      if (S.langkah === 1) f.innerHTML = formHtml([F('Jenjang', 'Jenjang yang dituju', 'select', { options: opsiJ, required: true }), F('Nama', 'Nama lengkap anak', 'text', { required: true }), F('Panggilan', 'Nama panggilan'), F('JK', 'Jenis kelamin', 'select', { options: [['L', 'Laki-laki'], ['P', 'Perempuan']], required: true, kosong: 'Pilih' }), F('TempatLahir', 'Tempat lahir'), F('TanggalLahir', 'Tanggal lahir', 'date', { required: true }), F('AsalSekolah', 'Asal sekolah / TK (opsional)'), F('Alamat', 'Alamat rumah', 'textarea', { full: true })]) + tombol(false, 'Lanjut');
      if (S.langkah === 2) f.innerHTML = formHtml([F('NamaAyah', 'Nama ayah / wali'), F('NamaIbu', 'Nama ibu'), F('NoWA', 'Nomor WhatsApp orang tua', 'tel', { required: true, placeholder: '08…', hint: 'Nomor pendaftaran & kabar status dikirim ke nomor ini. Nomor ini juga menjadi akun wali murid.' }), F('Email', 'Email orang tua (disarankan)', 'email', { hint: 'Notifikasi utama (bukti pendaftaran, status, akun portal) dikirim lewat email.' })]) + '<input type="text" name="situs" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">' + tombol(true, 'Lanjut');
      if (S.langkah === 3) {
        const d = S.d, baris = (l, v) => '<div class="row between" style="padding:8px 0;border-bottom:1px solid var(--border-2)"><span class="muted small">' + l + '</span><b class="small">' + esc(v || '-') + '</b></div>';
        f.innerHTML = '<h3 class="mb-16">Periksa kembali data Anda</h3>' + baris('Jenjang', d.Jenjang) + baris('Nama', d.Nama) + baris('Jenis kelamin', d.JK === 'P' ? 'Perempuan' : 'Laki-laki') + baris('Tempat, tanggal lahir', (d.TempatLahir ? d.TempatLahir + ', ' : '') + fmt.tglP(d.TanggalLahir)) + baris('Alamat', d.Alamat) + baris('Ayah / wali', d.NamaAyah) + baris('Ibu', d.NamaIbu) + baris('WhatsApp', d.NoWA) +
          '<label class="check mt-24"><input type="checkbox" name="Persetujuan" required><span>Saya menyetujui penggunaan data di atas oleh Yayasan Al-Muhtarom untuk keperluan pendaftaran dan administrasi pendidikan, serta menerima pemberitahuan melalui WhatsApp.</span></label>' + tombol(true, 'Kirim pendaftaran', true);
      }
      UI.isiForm(f, S.d);
      f.querySelector('[data-kembali]') && (f.querySelector('[data-kembali]').onclick = () => { Object.assign(S.d, UI.dataForm(f)); S.langkah--; gambar(); });
      f.onsubmit = async e => {
        e.preventDefault();
        const x = UI.dataForm(f);
        if (S.langkah === 3 && !x.Persetujuan) { toast('Centang persetujuan penggunaan data.', 'warn'); return; }
        if (!UI.validasi(f)) return;
        if (S.langkah === 2 && !x.NamaAyah && !x.NamaIbu) { toast('Isi nama ayah atau ibu / wali.', 'warn'); return; }
        Object.assign(S.d, x);
        if (S.langkah < 3) { S.langkah++; gambar(); return; }
        const r = await UI.sibuk(f.querySelector('button[type=submit]'), () => API.call('ppdb.daftar', S.d));
        if (!r.ok) { toast(r.message, 'err'); return; }
        API.invalidate('publik.');
        sukses(r.data);
      };
    };
    const formHtml = fields => '<div class="form-grid two">' + fields.map(f => {
      const req = f.required ? ' required' : '';
      const inp = f.type === 'select' ? '<select class="select" name="' + f.name + '"' + req + '>' + UI.opsi(f.options, '', f.kosong) + '</select>' : f.type === 'textarea' ? '<textarea class="textarea" name="' + f.name + '" rows="3"' + req + '></textarea>' : '<input class="input" name="' + f.name + '" type="' + f.type + '"' + req + (f.placeholder ? ' placeholder="' + f.placeholder + '"' : '') + (f.type === 'date' ? ' max="' + new Date().toISOString().slice(0, 10) + '"' : '') + '>';
      return '<div class="field ' + (f.full ? 'full' : '') + '"><label>' + esc(f.label) + (f.required ? ' <span class="text-accent">*</span>' : '') + '</label>' + inp + (f.hint ? '<span class="hint">' + esc(f.hint) + '</span>' : '') + '</div>';
    }).join('') + '</div>';
    const tombol = (kembali, label, akhir) => '<div class="row between mt-24">' + (kembali ? '<button type="button" class="btn btn-outline" data-kembali>' + ic('arrowL', 'sm') + ' Kembali</button>' : '<span></span>') + '<button type="submit" class="btn ' + (akhir ? 'btn-accent' : 'btn-primary') + ' btn-lg" data-sibuk="Mengirim…">' + label + ' ' + ic(akhir ? 'send' : 'arrowR', 'sm') + '</button></div>';
    gambar();
  }
  function sukses(d) {
    H.innerHTML = '<section class="section"><div class="container" style="max-width:720px"><div class="card center"><div class="ic-box" style="margin:0 auto;width:72px;height:72px;border-radius:50%">' + ic('checkCircle', 'xl') + '</div><h1 class="mt-16" style="font-size:30px">' + (d.tunggu ? 'Masuk Daftar Tunggu' : 'Pendaftaran Berhasil!') + '</h1>' +
      '<p class="muted mt-8">' + (d.tunggu ? 'Kuota ' + esc(d.jenjang) + ' sudah penuh. Ananda masuk daftar tunggu; kami akan menghubungi bila ada kursi tersedia.' : 'Terima kasih. Data ananda <b>' + esc(d.nama) + '</b> sudah kami terima dan akan diverifikasi.') + '</p>' +
      '<div class="card soft mt-24"><div class="small muted">Nomor pendaftaran</div><div class="mono" style="font-size:30px;font-weight:700;color:var(--primary-dark);letter-spacing:.04em">' + esc(d.noDaftar) + '</div><div class="small muted mt-4">' + esc(d.jenjang) + ' · Tahun ajaran ' + esc(d.ta) + '</div></div>' +
      '<p class="small muted mt-16">Simpan nomor ini. Cek status kapan saja dengan nomor pendaftaran dan tanggal lahir anak. Bukti juga dikirim ke WhatsApp bila layanan aktif.</p>' +
      '<div class="row gap-8 mt-24" style="justify-content:center"><button class="btn btn-outline" onclick="print()">' + ic('printer', 'sm') + ' Cetak bukti</button><a class="btn btn-primary" href="#/cek-status">Cek status</a></div></div></div></section>';
  }
  function cekStatus() {
    H.innerHTML = '<section class="section"><div class="container" style="max-width:720px"><span class="eyebrow">PPDB</span><h1 class="mt-16" style="font-size:32px">Cek Status Pendaftaran</h1><p class="muted mt-8 mb-24">Masukkan nomor pendaftaran dan tanggal lahir anak.</p>' +
      '<form class="card" novalidate data-f><div class="form-grid two"><div class="field"><label>Nomor pendaftaran</label><input class="input mono" name="noDaftar" required placeholder="PPDB-2027-0001" autocomplete="off"></div><div class="field"><label>Tanggal lahir anak</label><input class="input" type="date" name="tglLahir" required></div></div><button class="btn btn-primary mt-16" data-sibuk="Memeriksa…">' + ic('search', 'sm') + ' Cek status</button></form><div data-hasil class="mt-24"></div></div></section>';
    const f = H.querySelector('[data-f]');
    f.onsubmit = async e => {
      e.preventDefault(); if (!UI.validasi(f)) return; const x = UI.dataForm(f);
      const r = await UI.sibuk(f.querySelector('button'), () => API.get('publik.cekStatusPpdb', { noDaftar: x.noDaftar.toUpperCase(), tglLahir: x.tglLahir }, 1));
      const box = H.querySelector('[data-hasil]');
      if (!r.ok) { box.innerHTML = '<div class="alert err">' + ic('xCircle') + '<div>' + esc(r.message) + '</div></div>'; return; }
      const d = r.data, L = ['Masuk', 'Verifikasi', 'Diterima'], neg = ['PERBAIKAN', 'DITOLAK', 'TUNGGU'].indexOf(d.status) > -1;
      box.innerHTML = '<div class="card"><div class="row between wrap"><div><div class="small muted mono">' + esc(d.noDaftar) + '</div><h3>' + esc(d.nama) + '</h3><div class="small muted">' + esc(d.jenjang) + ' · ' + esc(d.ta) + '</div></div>' + UI.badge(d.status) + '</div>' +
        (neg ? '' : '<div class="stepper mt-24">' + L.map((l, i) => (i ? '<span class="gar" style="' + (i <= d.langkah ? 'background:var(--primary)' : '') + '"></span>' : '') + '<span class="st ' + (i === d.langkah ? 'on' : i < d.langkah ? 'done' : '') + '"><span class="n">' + (i < d.langkah ? ic('check', 'sm') : i + 1) + '</span>' + l + '</span>').join('') + '</div>') +
        (d.catatan ? '<div class="alert ' + (d.status === 'DITOLAK' ? 'err' : 'warn') + ' mt-16">' + ic('info') + '<div><b>Catatan dari sekolah</b>' + esc(d.catatan) + '</div></div>' : '') +
        (d.status === 'TUNGGU' ? '<div class="alert info mt-16">' + ic('info') + '<div>Kuota penuh — ananda berada di daftar tunggu.</div></div>' : '') +
        (d.status === 'DITERIMA' ? '<div class="alert ok mt-16">' + ic('checkCircle') + '<div><b>Selamat, ananda diterima!</b>Informasi akun portal wali murid dikirim melalui WhatsApp. <a href="masuk.html?tab=wali">Masuk portal</a></div></div>' : '') +
        '<p class="xs muted mt-16">Terakhir diperbarui ' + fmt.tglJam(d.diperbarui) + '</p></div>';
    };
  }

  /* ---------------- Kontak ---------------- */
  function kontak() {
    H.innerHTML = '<section class="section"><div class="container"><div class="sec-head"><div><span class="eyebrow">Layanan Informasi & Komunikasi</span><h1 class="mt-16" style="font-size:36px">Hubungi Kami</h1><p>Silakan hubungi unit pendidikan kami untuk informasi pendaftaran, jadwal kegiatan, atau konsultasi bersama tim administrasi.</p></div><span class="badge">' + ic('checkCircle', 'sm') + ' Respon cepat hari kerja</span></div>' +
      '<div class="split wide-side"><div class="col gap-16">' + B.jenjang.map(j => '<div class="card"><div class="row between wrap gap-16"><div class="row gap-12 start"><span class="ic-box">' + ic('school') + '</span><div><h3>' + esc(j.nama) + '</h3><div class="small muted">' + esc(j.deskripsi || '').slice(0, 70) + '</div>' +
        '<div class="row wrap gap-16 small mt-8">' + (j.telepon ? '<span>' + ic('phone', 'sm') + ' ' + esc(j.telepon) + '</span>' : '') + '<span>' + ic('clock', 'sm') + ' ' + esc(j.jamMasuk || '') + '–' + esc(j.jamPulang || '') + ' WIB</span></div></div></div>' +
        (set('WA_ADMIN') ? '<a class="btn btn-primary" href="' + waLink(j.telepon || set('WA_ADMIN'), 'Assalamu\'alaikum, saya ingin bertanya tentang ' + j.nama + '.') + '" target="_blank" rel="noopener">' + ic('message', 'sm') + ' Chat WhatsApp</a>' : '') + '</div></div>').join('') +
      '<form class="card" style="background:var(--surface-2)" data-pesan novalidate><h3>Kirim Pesan Singkat</h3><p class="small muted mt-4 mb-16">Punya pertanyaan seputar PPDB atau jadwal kunjungan? Pesan dibuka di WhatsApp Anda.</p><div class="form-grid two"><div class="field"><label>Nama lengkap</label><input class="input" name="nama" required placeholder="Contoh: Siti Aminah"></div><div class="field"><label>Nomor WhatsApp</label><input class="input" name="wa" type="tel" placeholder="Contoh: 081234567890"></div><div class="field full"><label>Pesan</label><textarea class="textarea" name="pesan" required placeholder="Tuliskan pertanyaan atau keperluan Anda…"></textarea></div></div><div class="row end mt-16"><button class="btn btn-accent">Kirim Pesan ' + ic('send', 'sm') + '</button></div></form></div>' +
      '<div class="col gap-16"><div class="card" style="padding:0;overflow:hidden"><div style="aspect-ratio:4/3;background:linear-gradient(135deg,#dff3e4,#bfe3c9);display:grid;place-items:center;color:var(--primary)">' + ic('pin', 'xl') + '</div><div style="padding:20px"><div class="xs semi text-primary" style="letter-spacing:.08em">LOKASI KAMPUS YAYASAN</div><h3 class="mt-4">Yayasan Al-Muhtarom</h3><p class="small muted mt-4">' + esc(set('ALAMAT')) + '</p>' + (set('MAPS_URL') ? '<a class="link-btn mt-8" href="' + esc(set('MAPS_URL')) + '" target="_blank" rel="noopener">Buka di Google Maps ' + ic('external', 'sm') + '</a>' : '') + '</div></div>' +
      (set('EMAIL') ? '<div class="card row between"><div class="row gap-12"><span class="ic-box info">' + ic('mail') + '</span><div><div class="xs muted">Email resmi yayasan</div><b>' + esc(set('EMAIL')) + '</b></div></div><a class="btn btn-soft btn-sm" href="mailto:' + esc(set('EMAIL')) + '">Kirim Email</a></div>' : '') + '</div></div></div></section>';
    const f = H.querySelector('[data-pesan]');
    f.onsubmit = e => { e.preventDefault(); if (!UI.validasi(f)) return; const x = UI.dataForm(f); if (!set('WA_ADMIN')) return toast('Nomor WhatsApp admin belum diatur.', 'warn'); window.open(waLink(set('WA_ADMIN'), 'Assalamu\'alaikum, saya ' + x.nama + (x.wa ? ' (' + x.wa + ')' : '') + '.\n' + x.pesan), '_blank', 'noopener'); };
  }

  rute();
})();
