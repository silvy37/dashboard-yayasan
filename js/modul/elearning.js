/* elearning.js — E-learning (khusus jenjang dengan saklar aktif, bawaan MI): daftar room (kelas × mapel),
   isi room per bab (PDF/Word/PPT/video YouTube/gambar/tautan), penanda selesai otomatis & manual (optimistic),
   pembuat kuis/ujian dari teks berformat, hasil & penilaian esai. Murid mengerjakan di ujian.html (layar penuh). */
(function () {
  'use strict';
  const { ic, esc, fmt, badge, toast } = UI;
  const JENIS = { PDF: ['PDF', 'file'], DOC: ['Word', 'file'], PPT: ['Slide', 'layers'], VIDEO: ['Video YouTube', 'video'], GAMBAR: ['Gambar', 'image'], TAUTAN: ['Tautan', 'link'] };

  App.view('elearning', {
    judul: 'E-Learning', prefetch: () => [['materi.listRoom', {}]],
    render(el, p) {
      if (p[0] && p[1]) return room(el, p[0], p[1]);
      App.muat(el, [['materi.listRoom', {}]], ([rooms]) => {
        const murid = App.boot.me.jenis === 'MURID';
        el.innerHTML = App.kepala('E-Learning', murid ? 'Pilih mata pelajaran untuk membuka materi dan kuis.' : 'Room mapel per kelas. Materi dapat diunduh murid; soal ujian tidak dapat diunduh.') +
          (rooms.length ? '<div class="grid g-3">' + rooms.map(r => '<a class="card hover" href="#/elearning/' + esc(r.kelasId) + '/' + esc(r.mapelId) + '" style="text-decoration:none;color:inherit"><div class="row between start"><span class="ic-box">' + ic('book') + '</span>' + (r.ujianAktif ? '<span class="badge accent">' + r.ujianAktif + ' ujian aktif</span>' : '<span class="badge">' + esc(r.jenjang) + '</span>') + '</div>' +
            '<h3 class="mt-16">' + esc(r.mapel) + '</h3><div class="muted small mt-4">' + esc(r.kelas) + ' · ' + esc(r.guru) + '</div><div class="row between small mt-16"><span>' + r.materi + ' materi · ' + r.bab + ' bab</span>' + (murid ? '<b class="text-primary">' + (r.materi ? Math.round(r.selesai / r.materi * 100) : 0) + '%</b>' : '') + '</div>' +
            (murid ? '<div class="progress mt-8"><span style="width:' + (r.materi ? r.selesai / r.materi * 100 : 0) + '%"></span></div>' : '') + '</a>').join('') + '</div>'
            : '<div class="card">' + UI.kosong('book', 'Belum ada room', 'Room muncul otomatis dari penugasan guru (menu Kelas & Mapel → Penugasan) untuk jenjang dengan e-learning aktif.') + '</div>');
      }, { ttl: 30000 });
    }
  });

  function room(el, kelasId, mapelId) {
    const muat = fresh => App.muat(el, [['materi.room', { kelasId, mapelId }]], ([d]) => gambarRoom(el, d, muat), { ttl: 20000, fresh });
    muat();
  }
  function gambarRoom(el, d, muat) {
    const murid = App.boot.me.jenis === 'MURID', bab = {};
    d.materi.forEach(m => { (bab[m.bab] = bab[m.bab] || { judul: m.judulBab, isi: [] }).isi.push(m); });
    const selesai = d.materi.filter(m => murid ? m.selesai : m.murid && m.sudah >= m.murid).length, persen = d.materi.length ? Math.round((murid ? selesai : d.materi.reduce((s, m) => s + (m.murid ? m.sudah / m.murid : 0), 0)) / d.materi.length * 100) : 0;
    el.innerHTML = '<div class="card mb-24"><div class="row wrap between gap-16"><div><div class="row gap-8 mb-8"><span class="badge green">' + esc(d.jenjang) + ' Al-Muhtarom</span><span class="badge">' + esc(App.boot.ta.semester) + ' ' + esc(App.boot.ta.nama) + '</span></div><h1 style="font-size:28px">' + esc(d.mapel) + ' — ' + esc(d.kelas) + '</h1>' +
      '<p class="muted mt-8">' + ic('user', 'sm') + ' Pengampu: ' + esc(d.guru) + ' · ' + ic('users', 'sm') + ' ' + d.jumlahMurid + ' murid</p></div><div class="row gap-12"><div class="ring" style="--p:' + persen + '" data-label="' + persen + '%"></div><div><b>' + (murid ? 'Progres Saya' : 'Rata-rata progres kelas') + '</b><div class="small muted">' + selesai + ' dari ' + d.materi.length + ' materi selesai</div></div></div></div>' +
      '<div class="progress mt-16"><span style="width:' + persen + '%"></span></div>' + (d.bisaUbah ? '<div class="row wrap gap-8 mt-16"><button class="btn btn-primary" data-tambah>' + ic('plusCircle', 'sm') + ' Tambah Materi</button><button class="btn btn-soft" data-ujian>' + ic('clipboard', 'sm') + ' Buat Kuis / Ujian</button></div>' : '') + '</div>' +
      '<div class="split"><div class="col gap-16">' + (Object.keys(bab).length ? Object.keys(bab).sort((a, b) => a - b).map(n => { const b = bab[n], s = b.isi.filter(m => murid ? m.selesai : m.sudah >= m.murid).length;
        return '<details class="card" ' + (s < b.isi.length || Object.keys(bab).length === 1 ? 'open' : '') + '><summary class="row between" style="cursor:pointer;list-style:none"><div class="row gap-12"><span class="ic-box ' + (s === b.isi.length ? '' : 'dark') + ' sm" style="border-radius:50%">' + (s === b.isi.length ? ic('check', 'sm') : n) + '</span><div><div class="xs muted semi">BAB ' + n + '</div><h3>' + esc(b.judul || 'Bab ' + n) + '</h3></div></div><span class="small muted">' + b.isi.length + ' materi</span></summary><div class="list mt-16">' +
          b.isi.map(m => itemMateri(m, murid, d.bisaUbah)).join('') + '</div></details>'; }).join('') : '<div class="card">' + UI.kosong('book', 'Belum ada materi', d.bisaUbah ? 'Tambahkan PDF, Word, slide, atau video YouTube.' : 'Guru belum menambahkan materi.') + '</div>') + '</div>' +
      '<div class="col gap-16"><div class="card"><div class="card-head"><h3>' + ic('clipboard', 'sm') + ' Kuis & Ujian</h3></div><div class="list">' + (d.ujian.length ? d.ujian.map(u => itemUjian(u, murid)).join('') : '<p class="muted small">Belum ada kuis/ujian.</p>') + '</div></div>' +
      (!murid ? '<div class="card"><div class="card-head"><h3>' + ic('trend', 'sm') + ' Aktivitas Santri</h3><span class="small muted">Terbaru</span></div><div class="list">' + (d.aktivitas.length ? d.aktivitas.map(a => '<div class="item"><span class="avatar sm soft">' + UI.inisial(a.nama) + '</span><div class="grow"><div class="small"><b>' + esc(a.nama) + '</b> menyelesaikan ' + esc(a.materi) + '</div><div class="xs muted">' + fmt.rel(a.waktu) + '</div></div></div>').join('') : '<p class="muted small">Belum ada aktivitas.</p>') + '</div></div>' : '') + '</div></div>';
    App.klik(el, {
      '[data-tambah]': () => formMateri(d, null, muat), '[data-ubah-m]': b => formMateri(d, d.materi.find(m => m.id === b.dataset.ubahM), muat),
      '[data-hapus-m]': async b => { if (await UI.konfirmasi('Hapus materi ini?', { bahaya: true, ok: 'Hapus' })) { const r = await API.call('materi.hapus', { id: b.dataset.hapusM }, { invalidate: ['materi.'] }); if (UI.hasil(r)) muat(true); } },
      '[data-ujian]': () => App.go('#/ujian/baru/' + d.kelasId + '/' + d.mapelId),
      '[data-buka]': b => { const m = d.materi.find(x => x.id === b.dataset.buka); bukaMateri(m, murid, () => muat(true)); },
      '[data-tandai]': async b => { const m = d.materi.find(x => x.id === b.dataset.tandai); const batal = m.selesai; m.selesai = !batal; gambarRoom(el, d, muat);
        const r = await API.call('materi.progres', { materiId: m.id, persen: batal ? 0 : 100, selesai: !batal, batal, cara: 'MANUAL' }, { invalidate: ['materi.'] }); if (!r.ok) { m.selesai = batal; gambarRoom(el, d, muat); toast(r.message, 'err'); } }
    });
  }
  function itemMateri(m, murid, ubah) {
    const j = JENIS[m.jenis] || JENIS.TAUTAN;
    return '<div class="item white" style="align-items:flex-start"><span class="ic-box ' + (m.jenis === 'VIDEO' ? 'accent' : m.jenis === 'PDF' ? 'accent' : 'info') + ' sm">' + ic(j[1], 'sm') + '</span><div class="grow"><button class="link-btn" data-buka="' + m.id + '" style="color:var(--text);text-align:left">' + esc(m.judul) + '</button>' +
      '<div class="row wrap gap-8 mt-4">' + (murid ? (m.selesai ? '<span class="badge ok">Selesai</span>' : '<span class="badge accent">Belum selesai</span>') : '<span class="badge">' + j[0] + '</span>' + (m.status === 'DRAF' ? '<span class="badge warn">Draf</span>' : '')) + '<span class="xs muted">Diperbarui ' + fmt.tgl(m.diperbarui) + '</span>' + (!murid ? '<span class="xs text-primary semi">Sudah dibuka ' + m.sudah + '/' + m.murid + ' santri</span>' : '') + '</div>' +
      (m.deskripsi ? '<div class="small muted mt-4">' + esc(m.deskripsi) + '</div>' : '') + '</div><div class="row gap-4">' +
      (m.jenis !== 'VIDEO' && m.url ? '<a class="btn btn-outline btn-xs" href="' + esc(m.url) + '" target="_blank" rel="noopener">' + ic('download', 'sm') + ' Unduh</a>' : '') +
      (murid ? '<button class="btn btn-xs ' + (m.selesai ? 'btn-soft' : 'btn-primary') + '" data-tandai="' + m.id + '">' + ic(m.selesai ? 'check' : 'checkCircle', 'sm') + ' ' + (m.selesai ? 'Selesai' : 'Tandai selesai') + '</button>' : '') +
      (ubah ? '<button class="btn btn-ghost btn-xs" data-ubah-m="' + m.id + '" aria-label="Ubah">' + ic('edit', 'sm') + '</button><button class="btn btn-ghost btn-xs" data-hapus-m="' + m.id + '" aria-label="Hapus">' + ic('trash', 'sm') + '</button>' : '') + '</div></div>';
  }
  function itemUjian(u, murid) {
    const a = u.percobaan;
    return '<div class="item white" style="flex-direction:column;align-items:stretch"><div class="row between"><span class="badge ' + (u.jenis === 'UJIAN' ? 'accent' : 'info') + '">' + (u.jenis === 'UJIAN' ? 'Ujian' : 'Kuis') + (u.bab ? ' · Bab ' + esc(u.bab) : '') + '</span>' + badge(u.status === 'AKTIF' ? 'AKTIF' : u.status, u.status === 'AKTIF' ? 'Aktif' : u.status === 'DRAF' ? 'Draf' : 'Selesai') + '</div>' +
      '<b class="mt-8">' + esc(u.judul) + '</b><div class="xs muted">' + (u.formUrl ? 'Google Form' : u.durasi + ' menit') + '</div>' +
      (murid ? (u.formUrl ? '<a class="btn btn-outline btn-sm mt-8" href="' + esc(u.formUrl) + '" target="_blank" rel="noopener">' + ic('external', 'sm') + ' Buka Google Form</a>'
        : a && a.status !== 'BERJALAN' ? '<div class="stat-foot mt-8"><span>' + (a.status === 'PERLU_NILAI' ? 'Menunggu nilai esai' : 'Nilai') + '</span><b>' + esc(a.nilai !== '' ? a.nilai : a.skorPG + ' (PG)') + '</b></div>'
        : u.status === 'AKTIF' ? '<a class="btn btn-primary btn-sm mt-8" href="ujian.html?id=' + esc(u.id) + '">' + ic('play', 'sm') + ' ' + (a ? 'Lanjutkan' : 'Kerjakan') + '</a>' : '')
        : '<a class="link-btn mt-8 small" href="#/ujian/hasil/' + esc(u.id) + '">Lihat hasil & nilai ' + ic('chevR', 'sm') + '</a>') + '</div>';
  }
  /** Buka materi; video YouTube ditonton di sini (selesai otomatis saat ±90%), berkas → selesai saat dibuka. */
  function bukaMateri(m, murid, segarkan) {
    if (m.jenis === 'VIDEO') {
      const id = (m.url.match(/v=([\w-]{11})/) || [])[1];
      const md = UI.modal({ judul: m.judul, ukuran: 'lg', isi: '<div style="position:relative;padding-top:56.25%;border-radius:12px;overflow:hidden;background:#000"><iframe src="https://www.youtube-nocookie.com/embed/' + id + '?enablejsapi=1&rel=0" allow="accelerometer; encrypted-media; picture-in-picture" allowfullscreen style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe></div>' + (murid ? '<p class="small muted mt-12">Ditandai selesai otomatis setelah ±90% durasi ditonton. Tombol "Tandai selesai" tersedia bila deteksi keliru.</p>' : '') });
      if (murid && !m.selesai) {
        let detik = 0; const t = setInterval(() => { if (!md.el.isConnected) { clearInterval(t); return; } if (document.visibilityState === 'visible') detik += 5; if (detik >= 60 * 3) { clearInterval(t); API.call('materi.progres', { materiId: m.id, persen: 92, cara: 'OTOMATIS' }, { invalidate: ['materi.'] }).then(r => { if (r.ok && r.data.selesai) { toast('Materi ditandai selesai.', 'ok'); segarkan(); } }); } }, 5000);
      }
      return;
    }
    window.open(m.url, '_blank', 'noopener');
    if (murid && !m.selesai) API.call('materi.progres', { materiId: m.id, persen: 100, cara: 'OTOMATIS' }, { invalidate: ['materi.'] }).then(r => { if (r.ok) segarkan(); });
  }
  function formMateri(d, m, muat) {
    const md = App.formModal({ judul: m ? 'Ubah materi' : 'Tambah materi', ukuran: 'lg', data: m ? { MateriID: m.id, Bab: m.bab, JudulBab: m.judulBab, Judul: m.judul, Jenis: m.jenis, Url: m.url, Deskripsi: m.deskripsi, Status: m.status } : { Bab: 1, Jenis: 'PDF', Status: 'TERBIT' },
      fields: [{ name: 'MateriID', type: 'hidden' }, { name: 'Bab', label: 'Bab ke-', type: 'number', required: true }, { name: 'JudulBab', label: 'Judul bab' }, { name: 'Judul', label: 'Judul materi', required: true, full: true },
        { name: 'Jenis', label: 'Jenis', type: 'select', options: Object.keys(JENIS).map(k => [k, JENIS[k][0]]) }, { name: 'Status', label: 'Status', type: 'select', options: [['TERBIT', 'Terbit'], ['DRAF', 'Draf (tidak terlihat murid)']] },
        { name: 'Url', label: 'Tautan (YouTube / Google Drive / web)', full: true, hint: 'Video tidak diunggah ke Drive — sematkan dari YouTube (unlisted).' },
        { type: 'html', full: true, html: '<div class="field"><label>Atau unggah berkas (PDF/Word/PPT/gambar, maks 8 MB)</label><input class="input" type="file" data-berkas accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"></div>' },
        { name: 'Deskripsi', label: 'Catatan untuk santri', type: 'textarea', rows: 2, full: true }],
      simpan: async x => {
        const f = md.el.querySelector('[data-berkas]').files[0];
        if (f) { if (f.size > 8e6) { toast('Berkas maksimal 8 MB.', 'err'); return false; } x.berkas = { data: await UI.bacaBase64(f), mime: f.type, nama: f.name }; }
        return API.call('materi.simpan', Object.assign(x, { KelasID: d.kelasId, MapelID: d.mapelId }), { invalidate: ['materi.'] });
      }, setelah: () => muat(true) });
  }

  /* ============================ KUIS & UJIAN ============================ */
  App.view('ujian', {
    judul: 'Ujian & Kuis', prefetch: () => [['ujian.list', {}]],
    render(el, p) {
      if (p[0] === 'baru' || p[0] === 'ubah') return pembuat(el, p);
      if (p[0] === 'hasil') return hasil(el, p[1]);
      App.muat(el, [['ujian.list', {}]], ([rows]) => {
        const murid = App.boot.me.jenis === 'MURID';
        el.innerHTML = App.kepala('Ujian & Kuis', murid ? 'Ujian dikerjakan dalam mode layar penuh. Waktu dihitung server; pindah tab tercatat sebagai pelanggaran.' : 'Kunci jawaban tidak pernah dikirim ke perangkat murid. Pilihan ganda dinilai otomatis; esai dinilai manual.',
          !murid && App.punya('ujian', 'K') ? '<a class="btn btn-primary" href="#/ujian/baru">' + ic('plus', 'sm') + ' Buat Kuis / Ujian</a>' : '') +
          (rows.length ? (murid ? '<div class="grid g-3">' + rows.map(u => '<div class="card">' + itemUjian(Object.assign({}, u, { percobaan: u.percobaan }), true).replace('item white', '') + '<div class="xs muted mt-8">' + esc(u.mapel) + '</div></div>').join('') + '</div>'
            : UI.tabel([{ l: 'Judul', f: u => '<b>' + esc(u.judul) + '</b><div class="xs muted">' + (u.jenis === 'UJIAN' ? 'Ujian' : 'Kuis') + (u.bab ? ' · Bab ' + esc(u.bab) : '') + ' · ' + (u.formUrl ? 'Google Form' : u.soal + ' soal · ' + u.durasi + ' menit') + '</div>' }, { l: 'Mapel · Kelas', f: u => esc(u.mapel) + '<div class="xs muted">' + esc(u.kelas) + '</div>' },
              { l: 'Status', f: u => badge(u.status === 'AKTIF' ? 'AKTIF' : u.status, u.status === 'AKTIF' ? 'Aktif' : u.status === 'DRAF' ? 'Draf' : 'Selesai') }, { l: 'Peserta', f: u => '<span class="num">' + u.peserta + '</span>' + (u.perluNilai ? ' <span class="badge accent">' + u.perluNilai + ' esai</span>' : '') }, { l: 'Rata-rata', f: u => u.rata != null ? '<b class="num">' + fmt.des(u.rata) + '</b>' : '—' },
              { l: '', cls: 't-act', f: u => (u.bisaUbah ? (u.status === 'DRAF' ? '<button class="btn btn-primary btn-xs" data-status="AKTIF" data-id="' + u.id + '">Aktifkan</button> ' : u.status === 'AKTIF' ? '<button class="btn btn-outline btn-xs" data-status="SELESAI" data-id="' + u.id + '">Akhiri</button> ' : '') + '<a class="btn btn-ghost btn-xs" href="#/ujian/ubah/' + u.id + '">' + ic('edit', 'sm') + '</a>' : '') + '<a class="btn btn-ghost btn-xs" href="#/ujian/hasil/' + u.id + '">Hasil</a>' }], rows))
            : '<div class="card">' + UI.kosong('clipboard', murid ? 'Tidak ada ujian aktif' : 'Belum ada kuis / ujian') + '</div>');
        App.klik(el, { '[data-status]': async b => { if (b.dataset.status === 'SELESAI' && !await UI.konfirmasi('Akhiri ujian? Percobaan yang masih berjalan akan dikumpulkan otomatis.', { ok: 'Akhiri' })) return; const r = await UI.sibuk(b, () => API.call('ujian.status', { id: b.dataset.id, status: b.dataset.status }, { invalidate: ['ujian.', 'materi.'] })); if (UI.hasil(r)) App.segarkan(); } });
      }, { ttl: 15000 });
    }
  });

  async function pembuat(el, p) {
    let u = { Jenis: 'KUIS', Durasi: 30, BatasPelanggaran: 3, AcakSoal: 'YA', AcakOpsi: 'YA', Komponen: 'KUIS', KelasID: p[0] === 'baru' ? p[1] || '' : '', MapelID: p[0] === 'baru' ? p[2] || '' : '', soalTeks: '' };
    el.innerHTML = UI.skeleton(6);
    const [ak, ex] = await Promise.all([API.call('akademik.list', {}, { ttl: 60000 }), p[0] === 'ubah' ? API.call('ujian.get', { id: p[1] }, { fresh: true }) : Promise.resolve(null)]);
    if (ex) { if (!ex.ok) { el.innerHTML = UI.galat(ex.message); return; } u = ex.data; }
    const me = App.boot.me.id, tugas = ak.ok ? ak.data.penugasan.filter(x => App.peran('SUPER_ADMIN') || x.GuruID === me) : [];
    const opsiRoom = tugas.map(t => [t.KelasID + '|' + t.MapelID, ((ak.data.mapel.find(m => m.MapelID === t.MapelID) || {}).Nama || t.MapelID) + ' — ' + ((ak.data.kelas.find(k => k.KelasID === t.KelasID) || {}).Nama || t.KelasID)]);
    el.innerHTML = App.kepala(u.UjianID ? 'Ubah ' + (u.Jenis === 'UJIAN' ? 'Ujian' : 'Kuis') : 'Buat Kuis / Ujian', 'Tulis soal dengan format sederhana. Kunci ditandai tanda bintang (*) dan tidak pernah dikirim ke murid.', '', '<a href="#/ujian">Ujian</a> ' + ic('chevR', 'sm') + ' Pembuat soal') +
      (u.adaPeserta ? '<div class="alert warn mb-16">' + ic('alert') + '<div><b>Sudah ada murid yang mengerjakan</b>Pengaturan masih bisa diubah, tetapi soal tidak diganti agar penilaian tetap konsisten.</div></div>' : '') +
      '<div class="split wide-side"><form class="card" novalidate data-f>' + App.formHtml([
        { name: 'room', label: 'Mapel & kelas', type: 'select', options: opsiRoom, required: true, full: true },
        { name: 'Jenis', label: 'Jenis', type: 'select', options: [['KUIS', 'Kuis'], ['UJIAN', 'Ujian']] }, { name: 'Komponen', label: 'Masuk komponen nilai', type: 'select', options: [['TUGAS', 'Tugas'], ['KUIS', 'Kuis'], ['PTS', 'PTS'], ['PAS', 'PAS']] },
        { name: 'Judul', label: 'Judul', required: true, full: true }, { name: 'Bab', label: 'Bab' }, { name: 'Durasi', label: 'Durasi (menit)', type: 'number', required: true },
        { name: 'Mulai', label: 'Dibuka mulai (opsional)', type: 'datetime-local' }, { name: 'Selesai', label: 'Ditutup pada (opsional)', type: 'datetime-local' },
        { name: 'BatasPelanggaran', label: 'Batas pelanggaran (pindah tab) sebelum dikumpulkan otomatis', type: 'number' }, { name: 'AcakSoal', label: 'Acak urutan soal per murid', type: 'checkbox' }, { name: 'AcakOpsi', label: 'Acak urutan pilihan', type: 'checkbox' },
        { name: 'Petunjuk', label: 'Petunjuk', type: 'textarea', rows: 2, full: true },
        { name: 'FormUrl', label: 'Atau tautan Google Form (tanpa anti-contek; nilai diinput guru)', full: true },
        { name: 'soalTeks', label: 'Soal', type: 'textarea', rows: 16, full: true, attr: 'spellcheck="false" style="font-family:var(--mono);font-size:14px"' + (u.adaPeserta ? ' readonly' : '') }
      ], Object.assign({}, u, { room: u.KelasID && u.MapelID ? u.KelasID + '|' + u.MapelID : '', Mulai: (u.Mulai || '').slice(0, 16), Selesai: (u.Selesai || '').slice(0, 16) })) +
      '<div class="row end gap-8 mt-16"><a class="btn btn-outline" href="#/ujian">Batal</a><button class="btn btn-primary">' + ic('save', 'sm') + ' Simpan</button></div></form>' +
      '<div class="col gap-16"><div class="card"><h4 class="mb-8">Format penulisan</h4><pre class="mono small" style="white-space:pre-wrap;background:var(--surface-2);padding:12px;border-radius:8px;margin:0">1. Sholat jamak taqdim dikerjakan pada waktu?\nA. Sholat kedua\n*B. Sholat pertama\nC. Bebas\n[bobot: 2]\n\n2. [ESAI] Jelaskan syarat qashar!\n\n3. Perhatikan gambar berikut.\ngambar: https://…\n*A. Benar\nB. Salah</pre><p class="xs muted mt-8">Soal tanpa pilihan otomatis menjadi esai. Gambar soal boleh tautan Google Drive.</p></div>' +
      '<div class="card"><h4 class="mb-8">Pratinjau</h4><div data-pratinjau class="small muted">Ketik soal untuk melihat pratinjau…</div></div></div></div>';
    const f = el.querySelector('[data-f]'), ta = f.querySelector('[name="soalTeks"]');
    const prat = () => { const t = ta.value.trim(); const blok = t ? t.split(/\n\s*\n/).filter(Boolean) : []; el.querySelector('[data-pratinjau]').innerHTML = blok.length ? blok.length + ' soal terdeteksi · ' + blok.filter(b => /^\*?\s*[A-E][.)]/m.test(b)).length + ' pilihan ganda · ' + blok.filter(b => !/^\*?\s*[A-E][.)]/m.test(b)).length + ' esai' + (blok.some(b => /^\s*[A-E][.)]/m.test(b) && !/^\*\s*[A-E][.)]/m.test(b)) ? '<div class="text-err mt-8">' + ic('alert', 'sm') + ' Ada soal pilihan ganda tanpa kunci (*).</div>' : '') : 'Belum ada soal.'; };
    ta.addEventListener('input', UI.debounce(prat, 300)); prat();
    f.onsubmit = async e => {
      e.preventDefault(); if (!UI.validasi(f)) return;
      const x = UI.dataForm(f), rm = x.room.split('|');
      const r = await UI.sibuk(f.querySelector('button.btn-primary'), () => API.call('ujian.simpan', Object.assign(x, { UjianID: u.UjianID || '', KelasID: rm[0], MapelID: rm[1], AcakSoal: x.AcakSoal, AcakOpsi: x.AcakOpsi, Mulai: x.Mulai ? new Date(x.Mulai).toISOString() : '', Selesai: x.Selesai ? new Date(x.Selesai).toISOString() : '' }), { invalidate: ['ujian.', 'materi.'] }));
      if (UI.hasil(r)) App.go('#/ujian');
    };
  }
  function hasil(el, id) {
    const muat = fresh => App.muat(el, [['ujian.hasil', { id }]], ([d]) => {
      const u = d.ujian, sel = d.murid.filter(m => m.status === 'SELESAI'), rata = sel.length ? sel.reduce((s, m) => s + Number(m.nilai || 0), 0) / sel.length : 0;
      el.innerHTML = App.kepala(u.judul, esc(u.mapel) + ' · ' + esc(u.kelas) + ' · ' + (u.jenis === 'UJIAN' ? 'Ujian' : 'Kuis') + ' · komponen ' + esc(u.komponen), '<button class="btn btn-outline" data-csv>' + ic('download', 'sm') + ' Unduh nilai</button>', '<a href="#/ujian">Ujian</a> ' + ic('chevR', 'sm') + ' Hasil') +
        '<div class="grid g-4 mb-24"><div class="card stat"><span class="stat-label">Mengumpulkan</span><span class="stat-val">' + d.murid.filter(m => m.status !== 'BELUM' && m.status !== 'BERJALAN').length + '/' + d.murid.length + '</span></div><div class="card stat"><span class="stat-label">Rata-rata</span><span class="stat-val">' + fmt.des(rata) + '</span></div><div class="card stat"><span class="stat-label">Perlu nilai esai</span><span class="stat-val text-accent">' + d.murid.filter(m => m.status === 'PERLU_NILAI').length + '</span></div><div class="card stat"><span class="stat-label">Pelanggaran tercatat</span><span class="stat-val">' + d.murid.reduce((s, m) => s + m.pelanggaran.length, 0) + '</span></div></div>' +
        UI.tabel([{ l: 'Nama', f: m => '<b>' + esc(m.nama) + '</b><div class="xs muted mono">' + esc(m.nis) + '</div>' }, { l: 'Status', f: m => m.status === 'BELUM' ? '<span class="badge">Belum mengerjakan</span>' : m.status === 'BERJALAN' ? '<span class="badge warn">Sedang mengerjakan</span>' : m.status === 'PERLU_NILAI' ? '<span class="badge accent">Perlu nilai esai</span>' : '<span class="badge ok">Selesai</span>' },
          { l: 'Skor PG', f: m => '<span class="num">' + esc(m.skorPG) + '</span>' }, { l: 'Nilai', f: m => '<b class="num">' + esc(m.nilai) + '</b>' }, { l: 'Pelanggaran', f: m => m.pelanggaran.length ? '<span class="badge err" title="' + esc(m.pelanggaran.map(p => p.jenis + ' ' + fmt.jam(p.waktu)).join(', ')) + '">' + m.pelanggaran.length + '×</span>' : '—' },
          { l: '', cls: 't-act', f: m => d.esai.length && (m.status === 'PERLU_NILAI' || m.status === 'SELESAI') ? '<button class="btn btn-' + (m.status === 'PERLU_NILAI' ? 'primary' : 'ghost') + ' btn-xs" data-esai="' + m.percobaanId + '">Nilai esai</button>' : '' }], d.murid);
      App.klik(el, {
        '[data-csv]': () => UI.unduhCsv('Nilai-' + u.judul, [{ l: 'NIS', k: 'nis' }, { l: 'Nama', k: 'nama' }, { l: 'Status', k: 'status' }, { l: 'Skor PG', k: 'skorPG' }, { l: 'Nilai', k: 'nilai' }, { l: 'Pelanggaran', csv: m => m.pelanggaran.length }], d.murid),
        '[data-esai]': b => { const m = d.murid.find(x => x.percobaanId === b.dataset.esai);
          App.formModal({ judul: 'Nilai esai · ' + m.nama, ukuran: 'lg', kolom: 'one', fields: d.esai.map((s, i) => ({ type: 'html', full: true, html: '<div class="card flat tight"><div class="small semi">Soal ' + s.no + ' (maks ' + s.bobot + ')</div><div class="small mt-4">' + esc(s.teks) + '</div><div class="item mt-8" style="white-space:pre-wrap">' + esc((m.jawabanEsai.find(j => j.id === s.id) || {}).jawaban || '(tidak dijawab)') + '</div><div class="field mt-8"><label>Skor</label><input class="input" type="number" min="0" max="' + s.bobot + '" step="0.5" name="s_' + s.id + '" required style="width:140px"></div></div>' })),
            simpan: x => { const skor = {}; Object.keys(x).forEach(k => { skor[k.slice(2)] = x[k]; }); return API.call('ujian.nilaiEsai', { percobaanId: m.percobaanId, skor }, { invalidate: ['ujian.', 'nilai.'] }); }, setelah: () => muat(true) }); }
      });
    }, { ttl: 10000, fresh });
    muat();
  }
})();
