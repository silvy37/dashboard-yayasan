/* beranda.js — Beranda per peran: Admin (statistik & grafik), Guru/Wali Kelas (jadwal hari ini),
   Murid & Wali Murid (kehadiran, jadwal, ujian, rapor). Data dari satu aksi agregat ber-cache: laporan.beranda */
(function () {
  'use strict';
  const { ic, esc, fmt, badge } = UI;
  App.view('beranda', {
    judul: 'Beranda',
    prefetch: () => [['laporan.beranda', {}]],
    render(el) {
      App.muat(el, [['laporan.beranda', {}]], ([d]) => {
        const me = App.boot.me;
        if (d.admin) el.innerHTML = admin(d);
        else if (d.guru) el.innerHTML = guru(d);
        else el.innerHTML = keluarga(d);
        if (d.admin) pasangAdmin(el, d);
      }, { ttl: 45000, skeleton: '<div class="skeleton sk-title"></div><div class="grid g-4">' + '<div class="skeleton sk-card"></div>'.repeat(4) + '</div><div class="grid g-3 mt-24">' + '<div class="skeleton" style="height:300px"></div>'.repeat(3) + '</div>' });
    }
  });

  const sapa = () => { const j = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', hour: 'numeric', hour12: false }).format(App.kini())); return j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam'; };
  const stat = (label, ikon, nilai, foot, kelas, aksen) => '<div class="card stat"><div class="stat-top"><span class="stat-label">' + esc(label) + '</span><span class="ic-box ' + (kelas || '') + ' sm">' + ic(ikon, 'sm') + '</span></div><div class="row gap-8 wrap"><span class="stat-val num">' + nilai + '</span>' + (aksen || '') + '</div>' + (foot ? '<div class="stat-foot">' + foot + '</div>' : '') + '</div>';

  function admin(d) {
    const a = d.admin, ta = App.boot.ta, p = a.ppdb, h = a.hadir;
    const warnaPpdb = { MASUK: '#0EA5E9', VERIFIKASI: '#F5B700', PERBAIKAN: '#F97316', DITERIMA: '#16A34A', DITOLAK: '#D90F45', TUNGGU: '#94A3B8' };
    let html = App.kepala('Beranda Administrasi', sapa() + ', <b>' + esc(App.boot.me.nama) + '</b> (' + esc(App.boot.me.roleLabel.join(', ')) + ') · Ringkasan operasional Yayasan Al-Muhtarom.',
      (App.punya('dokumen', 'K') ? '<a class="btn btn-outline" href="#/dokumen/baru">' + ic('filePlus', 'sm') + ' Buat Dokumen</a>' : '') + (App.punya('ppdb', 'K') ? '<a class="btn btn-accent" href="#/ppdb/baru">' + ic('userPlus', 'sm') + ' Tambah Pendaftar</a>' : ''),
      '<span class="badge ok"><span class="dot"></span>TAHUN AKADEMIK ' + esc(ta.nama) + ' · ' + esc(ta.semester) + '</span>');
    if (!a.emailAktif && !a.waAktif) html += '<div class="alert warn mb-24">' + ic('alert') + '<div class="grow"><b>Semua kanal notifikasi mati</b>Email (kanal utama) dan WhatsApp sama-sama nonaktif — bukti pendaftaran, status PPDB, dan absensi tertahan di antrean.</div>' + (App.punya('notif', 'K') ? '<a class="btn btn-outline btn-sm" href="#/notifikasi">' + ic('sliders', 'sm') + ' Atur sekarang</a>' : '') + '</div>';
    else if (!a.emailAktif) html += '<div class="alert info mb-24">' + ic('mail') + '<div class="grow"><b>Email (kanal utama) belum aktif</b>Notifikasi saat ini hanya lewat WhatsApp yang kuotanya terbatas. Nyalakan email agar kabar sampai ke semua orang tua.</div>' + (App.punya('notif', 'K') ? '<a class="btn btn-outline btn-sm" href="#/notifikasi">' + ic('sliders', 'sm') + ' Atur sekarang</a>' : '') + '</div>';
    html += '<div class="grid g-4">' +
      stat('Pendaftar Baru (PPDB)', 'kanban', fmt.angka(p.baru), '<span>Kuota ' + p.kuota + ' kursi</span><b class="text-primary">' + (p.kuota ? Math.round(p.diterima / p.kuota * 100) : 0) + '% terisi</b>', 'info', p.mingguIni ? '<span class="badge ok">' + ic('trend', 'sm') + ' +' + p.mingguIni + ' minggu ini</span>' : '') +
      stat('Murid Aktif', 'grad', fmt.angka(a.murid.total), Object.keys(a.murid.perJenjang).map(k => '<span>' + k + ': <b>' + a.murid.perJenjang[k] + '</b></span>').join(''), '', '<span class="badge">' + esc(ta.nama) + '</span>') +
      stat('Kehadiran Hari Ini', 'userCheck', h.total ? fmt.des(h.persen) + '%' : '–', '<span class="text-ok">Hadir ' + h.hadir + '</span><span class="text-primary">Izin ' + h.izin + '</span><span class="text-err">Sakit ' + h.sakit + '</span>', '', h.terlambat ? '<span class="badge warn">' + h.terlambat + ' terlambat</span>' : '') +
      stat('Menunggu TTD Dokumen', 'pen', fmt.angka(a.ttd), '<a href="#/dokumen">Lihat dokumen ' + ic('chevR', 'sm') + '</a>', 'warn', a.ttd ? '<span class="badge accent">perlu tindakan</span>' : '') + '</div>';
    html += '<div class="grid g-3 mt-24">' +
      '<div class="card"><div class="card-head"><div><h3>Kehadiran per Kelas</h3><div class="sub">Persentase hadir hari ini</div></div><span class="badge">Hari ini</span></div>' + (h.total && h.perKelas.length ? UI.grafikBatang(h.perKelas.map(k => ({ l: k.nama, v: k.persen })), { suffix: '%', max: 100, label: 'Kehadiran per kelas' }) : UI.kosong('scan', 'Belum ada absensi hari ini', 'Data muncul setelah pemindaian QR pertama.')) + '</div>' +
      '<div class="card"><div class="card-head"><div><h3>Distribusi Status PPDB</h3><div class="sub">Rekapitulasi berkas pendaftar</div></div><span class="badge">Total ' + p.total + '</span></div>' + (p.total ? UI.grafikDonat(Object.keys(p.perStatus).filter(s => p.perStatus[s]).map(s => ({ l: UI.LABEL[s] || s, v: p.perStatus[s], c: warnaPpdb[s] })), { sub: 'PENDAFTAR', label: 'Status PPDB' }) : UI.kosong('kanban', 'Belum ada pendaftar')) +
        '<div class="stat-foot mt-16" style="background:var(--primary-soft);color:var(--primary-dark)"><span>Konversi penerimaan</span><b>' + (p.total ? fmt.des(p.diterima / p.total * 100) : '0') + '%</b></div></div>' +
      '<div class="card"><div class="card-head"><div><h3>Tren 30 Hari Terakhir</h3><div class="sub">Konsistensi presensi seluruh murid</div></div>' + (a.tren.length ? '<span class="badge green">Rata-rata ' + fmt.des(a.tren.reduce((s, x) => s + x.v, 0) / a.tren.length) + '%</span>' : '') + '</div>' +
        (a.tren.length > 1 ? UI.grafikGaris(a.tren.map(t => ({ l: fmt.tgl(t.tgl), v: t.v })), { label: 'Tren kehadiran 30 hari' }) + '<div class="row between small muted mt-8"><span>' + fmt.tgl(a.tren[0].tgl) + '</span><span class="semi text-primary">Terakhir: ' + fmt.des(a.tren[a.tren.length - 1].v) + '%</span></div>' : UI.kosong('trend', 'Data tren belum cukup', 'Grafik muncul setelah 2 hari absensi.')) + '</div></div>';
    html += '<div class="split wide-side mt-24"><div class="card"><div class="card-head"><div><h3>Pendaftar PPDB Terbaru</h3><div class="sub">' + a.pendaftar.length + ' entri formulir terakhir</div></div><a class="link-btn" href="#/ppdb">Lihat semua ' + ic('arrowR', 'sm') + '</a></div>' +
      UI.tabel([{ l: 'No. Pendaftaran', f: r => '<span class="semi mono">' + esc(r.NoDaftar) + '</span>' }, { l: 'Nama Murid', f: r => '<b>' + esc(r.Nama) + '</b><div class="xs muted">Wali: ' + esc(r.NamaAyah || r.NamaIbu || '-') + '</div>' }, { l: 'Jenjang', f: r => '<span class="badge">' + esc(r.Jenjang) + '</span>' }, { l: 'Status', f: r => badge(r.Status) }, { l: '', cls: 't-act', f: r => '<a class="btn btn-primary btn-xs" href="#/ppdb/' + esc(r.PendaftarID) + '">Proses</a>' }], a.pendaftar, { kosong: UI.kosong('kanban', 'Belum ada pendaftar') }) + '</div>' +
      '<div class="card"><div class="card-head"><div><h3>Antrean Notifikasi</h3><div class="sub">Pesan sistem via WhatsApp Gateway</div></div>' + (a.antreanJumlah ? '<span class="badge warn"><span class="dot"></span>' + a.antreanJumlah + ' tertampung</span>' : '<span class="badge ok">Kosong</span>') + '</div><div class="list">' +
      (a.antrean.length ? a.antrean.map(n => '<div class="item"><span class="ic-box sm ' + (n.Status === 'Terkirim' ? '' : 'warn') + '">' + ic(n.Kanal === 'EMAIL' ? 'mail' : 'wa', 'sm') + '</span><div class="grow"><div class="t small">' + esc(n.Label) + '</div><div class="s">' + esc(n.Tujuan) + ' · ' + esc(n.NamaPenerima || '') + '</div></div><div class="right">' + badge(n.Status) + '<div class="xs muted mt-4">' + fmt.jam(n.DibuatPada) + '</div></div></div>').join('') : UI.kosong('wa', 'Antrean kosong')) +
      '</div>' + (App.punya('notif', 'K') ? '<div class="card-foot"><a class="link-btn" href="#/notifikasi">Buka pengaturan gateway ' + ic('arrowR', 'sm') + '</a></div>' : '') + '</div></div>';
    return html;
  }
  function pasangAdmin() { }

  function guru(d) {
    const g = d.guru, me = App.boot.me;
    let html = '<div class="card mb-24" style="overflow:hidden;position:relative"><div class="row wrap between gap-16"><div class="row gap-16 start"><span class="ic-box" style="width:64px;height:64px;border-radius:50%">' + ic('school', 'lg') + '</span><div>' +
      '<span class="eyebrow">' + esc(me.roleLabel.join(' & ')) + '</span><h1 style="font-size:28px;margin-top:8px">Assalamu\'alaikum, ' + esc(me.nama) + '</h1><p class="muted mt-4">' + ic('calendar', 'sm') + ' ' + fmt.hariTgl(App.hariIni()) + '</p></div></div>' +
      '<div class="row wrap gap-8">' + (App.punya('absensi', 'U') ? '<a class="btn btn-outline" href="#/absensi/rekap">' + ic('history', 'sm') + ' Riwayat Kehadiran</a><a class="btn btn-primary" href="#/absensi/pindai">' + ic('scan', 'sm') + ' Scan Kartu Siswa</a>' : '') + '</div></div></div>';
    html += '<div class="grid g-3">' +
      kartuInfo('EVALUASI AKTIF', 'Ujian Berjalan', g.ujianAktif, g.ujianAktif ? '<span class="badge accent">Aktif sekarang</span>' : '', g.ujianContoh || 'Tidak ada ujian aktif', '#/ujian', 'timer', 'accent') +
      kartuInfo('TUGAS MASUK', 'Nilai Belum Diinput', g.nilaiBelum, g.nilaiBelum ? '<span class="badge accent">Perlu dinilai</span>' : '', g.nilaiContoh || 'Semua nilai sudah diinput', '#/nilai', 'edit', 'accent') +
      kartuInfo('E-LEARNING', 'Materi Terbit', g.materi, '<span class="badge green">Modul digital</span>', 'Semester ' + esc(App.boot.ta.semester) + ' ' + esc(App.boot.ta.nama), '#/elearning', 'book', '') + '</div>';
    html += '<div class="split mt-24"><div class="card"><div class="card-head"><div><h3>' + ic('calendar', 'sm') + ' Jadwal Mengajar Hari Ini</h3><div class="sub">' + g.jadwal.length + ' sesi tatap muka terjadwal untuk hari ini</div></div><span class="badge info"><span class="dot"></span>Live</span></div>' +
      (g.jadwal.length ? '<div class="timeline">' + g.jadwal.map(j => '<div class="tl ' + (j.status === 'BERLANGSUNG' ? 'now' : '') + '"><div class="card tight ' + (j.status === 'BERLANGSUNG' ? '' : 'flat') + '" style="' + (j.status === 'BERLANGSUNG' ? 'border:2px solid var(--primary)' : 'background:var(--surface-2)') + '"><div class="row wrap between"><div class="row gap-8">' +
        (j.status === 'BERLANGSUNG' ? '<span class="badge dark"><span class="dot"></span>Sedang berlangsung</span>' : j.status === 'SELESAI' ? '<span class="badge">Selesai</span>' : '<span class="badge info">Akan datang</span>') + '<b class="num">' + esc(j.mulai) + '–' + esc(j.selesai) + ' WIB</b></div><span class="small muted">' + ic('pin', 'sm') + ' ' + esc(j.ruang || j.kelas) + '</span></div>' +
        '<h3 class="mt-8">' + esc(j.mapel) + '</h3><p class="muted small mt-4">' + esc(j.kelas) + ' · Jam ke-' + esc(j.jamKe) + '</p>' + (j.status === 'BERLANGSUNG' && App.punya('absensi', 'U') ? '<a class="btn btn-primary btn-sm mt-12" href="#/absensi/manual/' + esc(j.kelasId) + '">' + ic('userCheck', 'sm') + ' Mulai absen</a>' : '') + '</div></div>').join('') + '</div>' : UI.kosong('calendar', 'Tidak ada jadwal mengajar hari ini')) + '</div>' +
      '<div class="col gap-24">' + (g.wali ? '<div class="card"><div class="card-head"><div><h3>Kelas Perwalian</h3><div class="sub">' + esc(g.wali.nama) + '</div></div><span class="badge green">' + g.wali.murid + ' murid</span></div><div class="stat-foot"><span>Hadir hari ini</span><b>' + g.wali.hadir + ' / ' + g.wali.murid + '</b></div><div class="row gap-8 mt-16 wrap"><a class="btn btn-soft btn-sm" href="#/rapor">' + ic('star', 'sm') + ' Rapor</a><a class="btn btn-soft btn-sm" href="#/nilai">' + ic('award', 'sm') + ' Nilai</a></div></div>' : '') +
      '<div class="card"><div class="card-head"><div><h3>' + ic('megaphone', 'sm') + ' Maklumat Yayasan</h3></div><span class="small muted">Terbaru</span></div><div class="list">' + pengumuman(d.pengumuman) + '</div></div>' +
      '<div class="card"><div class="row gap-12 start"><span class="ic-box">' + ic('wa') + '</span><div><h4>Pengingat WhatsApp Guru</h4><p class="muted small mt-4">Ringkasan jadwal harian dikirim otomatis tiap pagi bila WhatsApp yayasan aktif.</p><a class="link-btn mt-8" href="#/profil">' + (me.pengingat ? 'Aktif — atur di profil' : 'Nonaktif — aktifkan di profil') + ' ' + ic('chevR', 'sm') + '</a></div></div></div></div></div>';
    return html;
  }
  const kartuInfo = (eyebrow, judul, angka, lencana, kaki, href, ikon, kls) => '<a class="card hover" href="' + href + '" style="text-decoration:none;color:inherit"><div class="row between start"><div><div class="xs muted semi" style="letter-spacing:.08em">' + eyebrow + '</div><h3 class="mt-4">' + judul + '</h3></div><span class="ic-box sm ' + kls + '">' + ic(ikon, 'sm') + '</span></div><div class="row gap-12 mt-16"><span class="stat-val">' + angka + '</span>' + lencana + '</div><div class="row between mt-16 small"><span class="muted">' + esc(kaki) + '</span>' + ic('arrowR', 'sm') + '</div></a>';
  const pengumuman = list => (list || []).length ? list.map(b => '<a class="item" href="index.html#/berita/' + esc(b.Slug || b.BeritaID) + '" target="_blank" rel="noopener" style="flex-direction:column;align-items:stretch;text-decoration:none;color:inherit"><div class="row between"><span class="small semi text-primary">' + esc(b.Kategori) + '</span><span class="xs muted">' + fmt.tgl(b.TanggalTerbit) + '</span></div><div class="semi">' + esc(b.Judul) + '</div></a>').join('') : '<p class="muted small">Belum ada pengumuman.</p>';

  function keluarga(d) {
    const me = App.boot.me, wali = me.jenis === 'WALI';
    let html = App.kepala('Assalamu\'alaikum, ' + me.nama, fmt.hariTgl(App.hariIni()) + ' · ' + (wali ? 'Pantau kehadiran dan perkembangan putra-putri Anda.' : 'Semangat belajar hari ini!'));
    (d.anak || []).forEach(a => {
      const h = a.hadirHariIni;
      html += '<div class="card mb-24"><div class="row wrap between gap-16 mb-16"><div class="row gap-12"><span class="avatar">' + UI.inisial(a.nama) + '</span><div><h3>' + esc(a.nama) + '</h3><div class="muted small">' + esc(a.kelas) + ' · ' + esc(a.jenjang) + ' · NIS ' + esc(a.nis) + '</div></div></div>' +
        (h ? badge(h.status, (UI.LABEL[h.status] || h.status) + ' · ' + h.jam + ' WIB') : '<span class="badge">Belum tercatat hari ini</span>') + '</div><div class="grid g-3">' +
        '<div class="item" style="background:var(--primary-soft)"><span class="ic-box dark sm">' + ic('checkCircle', 'sm') + '</span><div><div class="s">Kehadiran bulan ini</div><div class="t num">' + a.bulan.hadir + ' / ' + a.bulan.total + ' hari</div></div></div>' +
        '<div class="item"><span class="ic-box info sm">' + ic('calendar', 'sm') + '</span><div><div class="s">Pelajaran hari ini</div><div class="t">' + a.jadwal.length + ' sesi</div></div></div>' +
        '<div class="item"><span class="ic-box warn sm">' + ic('star', 'sm') + '</span><div><div class="s">Rapor ' + esc(App.boot.ta.semester) + '</div><div class="t">' + (a.raporDibagikan ? '<a href="#/rapor">Sudah dibagikan</a>' : 'Belum dibagikan') + '</div></div></div></div>' +
        (a.jadwal.length ? '<h4 class="mt-24 mb-8">Jadwal hari ini</h4><div class="list">' + a.jadwal.map(j => '<div class="item white"><b class="num" style="min-width:110px">' + esc(j.mulai) + '–' + esc(j.selesai) + '</b><div class="grow"><div class="t">' + esc(j.mapel) + '</div><div class="s">' + esc(j.guru) + '</div></div></div>').join('') + '</div>' : '') +
        ((a.ujian || []).length && !wali ? '<h4 class="mt-24 mb-8">Ujian & kuis aktif</h4><div class="list">' + a.ujian.map(u => '<a class="item white" href="ujian.html?id=' + esc(u.UjianID) + '"><span class="ic-box accent sm">' + ic('timer', 'sm') + '</span><div class="grow"><div class="t">' + esc(u.Judul) + '</div><div class="s">' + esc(u.mapel) + ' · ' + esc(u.Durasi) + ' menit</div></div><span class="btn btn-primary btn-sm">Kerjakan</span></a>').join('') + '</div>' : '') + '</div>';
    });
    if (!(d.anak || []).length) html += '<div class="card">' + UI.kosong('users', 'Data murid belum terhubung', 'Hubungi admin sekolah agar akun Anda ditautkan ke data murid.') + '</div>';
    html += '<div class="card"><div class="card-head"><h3>' + ic('megaphone', 'sm') + ' Pengumuman Yayasan</h3></div><div class="list">' + pengumuman(d.pengumuman) + '</div></div>';
    return html;
  }
})();
