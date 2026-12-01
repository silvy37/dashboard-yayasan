/* murid.js — Data murid (daftar, detail, ubah, buat akun massal, pindah kelas, foto), master akademik
   (kelas, mapel, penugasan guru, ruang), dan kartu siswa (85,6 × 54 mm, QR token acak, cetak/PDF). */
(function () {
  'use strict';
  const { ic, esc, fmt, badge, toast } = UI;
  const F = { q: '', kelasId: '', jenjang: '', status: 'Aktif' };
  let PILIH = new Set();

  /* ============================ DATA MURID ============================ */
  App.view('murid', {
    judul: 'Data Murid', prefetch: () => [['murid.list', { status: 'Aktif' }]],
    render(el, p, q) {
      if (q.q !== undefined) F.q = q.q;
      PILIH = new Set();
      const muat = () => App.muat(el, [['murid.list', { status: F.status }]], ([rows]) => gambar(el, rows, muat), { ttl: 30000 });
      muat();
      if (p[0]) setTimeout(() => detail(p[0]), 50);
    }
  });
  function gambar(el, semua, muat) {
    const kelola = App.punya('murid', 'K');
    const rows = semua.filter(m => (!F.kelasId || m.KelasID === F.kelasId) && (!F.jenjang || m.Jenjang === F.jenjang) && (!F.q || (m.Nama + ' ' + m.NIS + ' ' + (m.Panggilan || '') + ' ' + (m.Wali || '')).toLowerCase().indexOf(F.q.toLowerCase()) > -1));
    el.innerHTML = App.kepala('Data Murid', fmt.angka(rows.length) + ' murid ' + (F.status === 'Aktif' ? 'aktif' : '') + ' · data umum saja (tanpa unggah KK/akta/ijazah).',
      kelola ? '<a class="btn btn-outline" href="#/impor">' + ic('upload', 'sm') + ' Impor</a><button class="btn btn-primary" data-tambah>' + ic('userPlus', 'sm') + ' Tambah Murid</button>' : '') +
      '<div class="toolbar"><div class="input-group">' + ic('search', 'sm') + '<input class="input" type="search" placeholder="Cari nama, NIS, wali…" value="' + esc(F.q) + '" data-f="q"></div>' +
      '<select class="select" data-f="kelasId">' + App.pilihKelas(F.kelasId, { kosong: 'Semua kelas' }) + '</select><select class="select" data-f="jenjang">' + App.pilihJenjang(F.jenjang, 'Semua jenjang') + '</select>' +
      (kelola ? '<select class="select" data-f="status">' + UI.opsi([['Aktif', 'Aktif'], ['Nonaktif', 'Nonaktif'], ['Semua', 'Semua status']], F.status) + '</select>' : '') +
      '<button class="btn btn-outline" data-csv>' + ic('download', 'sm') + ' Unduh</button></div>' +
      (kelola ? '<div class="row wrap gap-8 mb-16" data-aksi-pilih hidden><span class="semi small" data-jml></span><button class="btn btn-soft btn-sm" data-akun>' + ic('key', 'sm') + ' Buat akun murid & wali</button><button class="btn btn-soft btn-sm" data-pindah>' + ic('arrowR', 'sm') + ' Pindah kelas</button><a class="btn btn-soft btn-sm" data-kartu>' + ic('idCard', 'sm') + ' Kartu siswa</a></div>' : '') +
      UI.tabel([
        kelola ? { l: '', f: m => '<input type="checkbox" data-pilih="' + esc(m.MuridID) + '" aria-label="Pilih ' + esc(m.Nama) + '"' + (PILIH.has(m.MuridID) ? ' checked' : '') + '>' } : null,
        { l: 'NIS', f: m => '<span class="mono">' + esc(m.NIS) + '</span>' },
        { l: 'Nama', f: m => '<div class="row gap-8"><span class="avatar sm soft">' + UI.inisial(m.Nama) + '</span><div><b>' + esc(m.Nama) + '</b>' + (m.Panggilan ? '<div class="xs muted">' + esc(m.Panggilan) + '</div>' : '') + '</div></div>' },
        { l: 'Kelas', f: m => esc(m.Kelas || '—') + ' <span class="badge">' + esc(m.Jenjang) + '</span>' },
        { l: 'Wali', f: m => esc(m.Wali || '-') + (m.NoWA ? '<div class="xs muted">' + esc(m.NoWA) + '</div>' : '') },
        { l: 'Akun', f: m => m.PunyaAkun ? '<span class="badge ok">Ada</span>' : '<span class="badge">Belum</span>' },
        { l: 'Status', f: m => badge(m.Status) },
        { l: '', cls: 't-act', f: m => '<button class="btn btn-ghost btn-sm" data-detail="' + esc(m.MuridID) + '">Detail ' + ic('chevR', 'sm') + '</button>' }
      ].filter(Boolean), rows, { kosong: UI.kosong('users', 'Tidak ada murid', 'Ubah filter atau tambahkan murid baru.') });
    const perbaruiPilih = () => { const b = el.querySelector('[data-aksi-pilih]'); if (b) { b.hidden = !PILIH.size; b.querySelector('[data-jml]').textContent = PILIH.size + ' dipilih'; } };
    el.querySelectorAll('[data-f]').forEach(i => i.addEventListener(i.tagName === 'INPUT' ? 'input' : 'change', UI.debounce(() => {
      const ubahStatus = i.dataset.f === 'status' && F.status !== i.value; F[i.dataset.f] = i.value;
      if (ubahStatus) muat(); else { gambar(el, semua, muat); const f = el.querySelector('[data-f="q"]'); if (i.dataset.f === 'q') { f.focus(); f.setSelectionRange(f.value.length, f.value.length); } }
    }, i.tagName === 'INPUT' ? 250 : 0)));
    el.querySelectorAll('[data-pilih]').forEach(c => c.addEventListener('change', () => { c.checked ? PILIH.add(c.dataset.pilih) : PILIH.delete(c.dataset.pilih); perbaruiPilih(); }));
    perbaruiPilih();
    App.klik(el, {
      '[data-detail]': b => detail(b.dataset.detail), '[data-tambah]': () => formMurid(null, muat),
      '[data-csv]': () => UI.unduhCsv('Data-Murid', [{ l: 'NIS', k: 'NIS' }, { l: 'NISN', k: 'NISN' }, { l: 'Nama', k: 'Nama' }, { l: 'Panggilan', k: 'Panggilan' }, { l: 'JK', k: 'JK' }, { l: 'Jenjang', k: 'Jenjang' }, { l: 'Kelas', k: 'Kelas' }, { l: 'Wali', k: 'Wali' }, { l: 'No WA', k: 'NoWA' }, { l: 'Status', k: 'Status' }], rows),
      '[data-akun]': async b => {
        if (!await UI.konfirmasi('Buat akun untuk <b>' + PILIH.size + ' murid</b> terpilih beserta akun wali (bila belum ada)? Akun murid hanya dibuat untuk jenjang yang saklarnya aktif (bawaan: MI).<br><br><label class="check"><input type="checkbox" id="kirimWA" checked> Kirim sandi lewat WhatsApp ke orang tua (bila WA aktif)</label>', { ok: 'Buat akun' })) return;
        const r = await UI.sibuk(b, () => API.call('murid.buatAkun', { ids: [...PILIH], kirimWA: true }, { invalidate: ['murid.'] }));
        if (UI.hasil(r)) { App.tampilKredensial(r.data.akun); PILIH.clear(); muat(); }
      },
      '[data-pindah]': () => App.formModal({ judul: 'Pindah ' + PILIH.size + ' murid ke kelas', ukuran: 'sm', fields: [{ name: 'kelasId', label: 'Kelas tujuan', type: 'select', options: (App.boot.kelas || []).map(k => [k.id, k.nama + ' · ' + k.jenjang]), required: true, full: true }],
        simpan: d => API.call('murid.pindahKelas', { ids: [...PILIH], kelasId: d.kelasId }, { invalidate: ['murid.', 'akademik.', 'absensi.'] }), setelah: () => { PILIH.clear(); muat(); } }),
      '[data-kartu]': () => { const ids = [...PILIH]; sessionStorage.setItem('amt_kartu_pilih', JSON.stringify(ids)); App.go('#/kartu/pilih'); }
    });
  }
  function detail(id) {
    const m = UI.modal({ judul: 'Profil Murid', drawer: true, isi: UI.skeleton(6).replace('class="card"', 'class=""') });
    API.call('murid.get', { id }, { fresh: true }).then(r => {
      if (!r.ok) { m.body.innerHTML = UI.galat(r.message); return; }
      const d = r.data, o = d.Ortu || {}, kelola = App.punya('murid', 'K');
      const baris = (l, v) => '<div class="row between" style="padding:9px 0;border-bottom:1px solid var(--border-2)"><span class="muted small">' + l + '</span><b class="right small wrap-any">' + esc(v || '-') + '</b></div>';
      m.body.innerHTML = '<div class="row gap-16 mb-16"><div style="width:72px;height:88px;border-radius:10px;overflow:hidden;background:var(--primary-soft);display:grid;place-items:center;flex:none">' + (d.FotoUrl ? '<img src="' + esc(d.FotoUrl) + '" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover">' : ic('user', 'xl')) + '</div>' +
        '<div class="grow"><h3>' + esc(d.Nama) + '</h3><div class="muted small">NIS <span class="mono">' + esc(d.NIS) + '</span> · ' + esc(d.Kelas || 'belum ada kelas') + '</div><div class="mt-8">' + badge(d.Status) + ' ' + (d.PunyaAkun ? '<span class="badge ok">Akun aktif</span>' : '<span class="badge">Belum punya akun</span>') + '</div></div></div>' +
        baris('NISN', d.NISN) + baris('Panggilan', d.Panggilan) + baris('Ejaan ucapan (suara absensi)', d.EjaanUcapan) + baris('Jenis kelamin', d.JK === 'P' ? 'Perempuan' : 'Laki-laki') + baris('Tempat, tgl lahir', (d.TempatLahir ? d.TempatLahir + ', ' : '') + fmt.tglP(d.TanggalLahir)) + baris('Alamat', d.Alamat) + baris('Jenjang', d.Jenjang) +
        '<h4 class="mt-24 mb-8">Orang tua / wali</h4>' + baris('Ayah / wali', o.NamaAyah) + baris('Ibu', o.NamaIbu) + baris('WhatsApp', o.NoWA) + baris('Akun wali', o.PunyaAkun ? 'Ada' : 'Belum') +
        ((d.RiwayatKelas || []).length ? '<h4 class="mt-24 mb-8">Riwayat kelas</h4>' + d.RiwayatKelas.map(k => '<span class="badge mb-8">' + esc(k.kelas) + ' · ' + esc(k.ta) + '</span> ').join('') : '') +
        '<div class="row wrap gap-8 mt-24">' + (kelola ? '<button class="btn btn-primary btn-sm" data-ubah>' + ic('edit', 'sm') + ' Ubah</button><label class="btn btn-outline btn-sm">' + ic('camera', 'sm') + ' Unggah foto<input type="file" accept="image/*" hidden data-foto></label>' : '') +
        (App.punya('kartu') ? '<a class="btn btn-outline btn-sm" href="#/kartu/murid/' + esc(d.MuridID) + '">' + ic('idCard', 'sm') + ' Kartu siswa</a>' : '') + '<button class="btn btn-ghost btn-sm" data-suara>' + ic('volume', 'sm') + ' Tes suara nama</button></div>';
      App.klik(m.body, {
        '[data-ubah]': () => { m.tutup(); formMurid(d, () => App.segarkan()); },
        '[data-suara]': () => ucapkan(d.EjaanUcapan || d.Panggilan || d.Nama.split(' ')[0])
      });
      const f = m.body.querySelector('[data-foto]');
      if (f) f.addEventListener('change', async () => {
        const file = f.files[0]; if (!file) return;
        if (file.size > 3e6) { toast('Foto maksimal 3 MB.', 'err'); return; }
        toast('Mengunggah foto…');
        const res = await API.call('murid.foto', { id: d.MuridID, data: await UI.bacaBase64(file), mime: file.type }, { invalidate: ['murid.', 'kartu.'] });
        if (UI.hasil(res)) { m.tutup(); detail(d.MuridID); }
      });
    });
  }
  function ucapkan(teks) {
    if (!('speechSynthesis' in window)) { toast('Perangkat tidak mendukung suara.', 'warn'); return; }
    const u = new SpeechSynthesisUtterance(teks + ', hadir'); u.lang = 'id-ID';
    const v = speechSynthesis.getVoices().find(x => /^id/i.test(x.lang)); if (v) u.voice = v;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }
  function formMurid(d, setelah) {
    const o = (d && d.Ortu) || {};
    App.formModal({ judul: d ? 'Ubah Data Murid' : 'Tambah Murid', ukuran: 'lg', data: Object.assign({}, d || { Jenjang: 'MI', Status: 'Aktif' }, { NamaAyah: o.NamaAyah, NamaIbu: o.NamaIbu, NoWA: o.NoWA, Email: o.Email, OrtuID: o.OrtuID }),
      info: d ? '' : 'NIS dibuat otomatis sesuai format jenjang bila dikosongkan.',
      fields: [
        { name: 'MuridID', type: 'hidden' }, { name: 'OrtuID', type: 'hidden' },
        { name: 'Nama', label: 'Nama lengkap', required: true }, { name: 'NIS', label: 'NIS', hint: d ? 'Ubah hanya bila perlu' : 'Kosongkan = otomatis' },
        { name: 'Panggilan', label: 'Nama panggilan' }, { name: 'EjaanUcapan', label: 'Ejaan ucapan (opsional)', hint: 'Tulis fonetik bila nama sering salah dibaca mesin suara, mis. "Fa-tim-mah"' },
        { name: 'NISN', label: 'NISN' }, { name: 'JK', label: 'Jenis kelamin', type: 'select', options: [['L', 'Laki-laki'], ['P', 'Perempuan']] },
        { name: 'TempatLahir', label: 'Tempat lahir' }, { name: 'TanggalLahir', label: 'Tanggal lahir', type: 'date' },
        { name: 'Jenjang', label: 'Jenjang', type: 'select', options: (App.boot.jenjang || []).map(j => [j.kode, j.nama]), required: true },
        { name: 'KelasID', label: 'Kelas', type: 'select', options: (App.boot.kelas || []).map(k => [k.id, k.nama + ' · ' + k.jenjang]), kosong: '— Belum ada kelas —' },
        { name: 'Alamat', label: 'Alamat', type: 'textarea', rows: 2, full: true },
        { name: 'NamaAyah', label: 'Nama ayah / wali' }, { name: 'NamaIbu', label: 'Nama ibu' }, { name: 'NoWA', label: 'WhatsApp orang tua', type: 'tel', placeholder: '08…' }, { name: 'Email', label: 'Email wali (opsional)', type: 'email' },
        { name: 'Status', label: 'Status', type: 'select', options: [['Aktif', 'Aktif'], ['Nonaktif', 'Nonaktif'], ['Lulus', 'Lulus'], ['Keluar', 'Keluar']] }
      ],
      simpan: x => API.call('murid.simpan', x, { invalidate: ['murid.', 'akademik.', 'absensi.', 'kartu.', 'laporan.'] }), setelah });
  }

  /* ============================ AKADEMIK ============================ */
  let tabAk = 'kelas';
  App.view('akademik', {
    judul: 'Kelas & Mapel', prefetch: () => [['akademik.list', {}]],
    render(el, p) {
      if (p[0]) tabAk = p[0];
      const muat = () => App.muat(el, [['akademik.list', {}]], ([d]) => gambarAk(el, d, muat), { ttl: 30000 });
      muat();
    }
  });
  function gambarAk(el, d, muat) {
    const tabs = [['kelas', 'Kelas', 'school'], ['mapel', 'Mata Pelajaran', 'book'], ['penugasan', 'Penugasan Guru', 'users'], ['ruang', 'Ruang', 'building']];
    const guruNama = {}; d.guru.forEach(g => { guruNama[g.id] = g.nama; });
    const mapelNama = {}; d.mapel.forEach(m => { mapelNama[m.MapelID] = m.Nama; });
    const kelasNama = {}; d.kelas.forEach(k => { kelasNama[k.KelasID] = k.Nama; });
    const kelola = App.punya('murid', 'K');
    let isi = '';
    if (tabAk === 'kelas') isi = UI.tabel([{ l: 'Kode', f: k => '<span class="mono semi">' + esc(k.Kode) + '</span>' }, { l: 'Nama kelas', k: 'Nama' }, { l: 'Jenjang', f: k => '<span class="badge">' + esc(k.Jenjang) + '</span>' }, { l: 'Wali kelas', f: k => esc(k.WaliNama || '—') }, { l: 'Murid', f: k => '<b class="num">' + k.JumlahMurid + '</b>' }, { l: 'Ruang', k: 'Ruang' }, { l: 'Status', f: k => badge(k.Status) }, { l: '', cls: 't-act', f: k => aksi('Kelas', k.KelasID) }], d.kelas);
    if (tabAk === 'mapel') isi = UI.tabel([{ l: 'Kode', f: m => '<span class="mono semi">' + esc(m.Kode) + '</span>' }, { l: 'Mata pelajaran', k: 'Nama' }, { l: 'Jenjang', f: m => '<span class="badge">' + esc(m.Jenjang) + '</span>' }, { l: 'Kelompok', k: 'Kelompok' }, { l: 'KKM', k: 'KKM' }, { l: 'Status', f: m => badge(m.Status) }, { l: '', cls: 't-act', f: m => aksi('Mapel', m.MapelID) }], d.mapel);
    if (tabAk === 'penugasan') isi = UI.tabel([{ l: 'Guru', f: p => '<b>' + esc(p.GuruNama) + '</b>' }, { l: 'Mata pelajaran', f: p => esc(mapelNama[p.MapelID] || p.MapelID) }, { l: 'Kelas', f: p => esc(kelasNama[p.KelasID] || p.KelasID) }, { l: 'Jam/minggu', f: p => '<span class="num">' + esc(p.JamPerMinggu) + '</span>' }, { l: '', cls: 't-act', f: p => '<button class="btn btn-ghost btn-sm" data-ubah-tugas="' + esc(p.PenugasanID) + '">' + ic('edit', 'sm') + '</button><button class="btn btn-ghost btn-sm" data-hapus-tugas="' + esc(p.PenugasanID) + '">' + ic('trash', 'sm') + '</button>' }], d.penugasan, { kosong: UI.kosong('users', 'Belum ada penugasan', 'Tentukan guru pengampu tiap mapel di tiap kelas — dipakai jadwal, e-learning, dan nilai.') });
    if (tabAk === 'ruang') isi = UI.tabel([{ l: 'Nama ruang', k: 'Nama' }, { l: 'Jenjang', k: 'Jenjang' }, { l: 'Kapasitas', k: 'Kapasitas' }, { l: '', cls: 't-act', f: r => aksi('Ruang', r.RuangID) }], d.ruang);
    el.innerHTML = App.kepala('Kelas & Mata Pelajaran', 'Master data akademik tahun ajaran ' + esc(App.boot.ta.nama) + '. Guru dan wali kelas dikelola di menu Pengguna.', kelola ? '<button class="btn btn-primary" data-tambah>' + ic('plus', 'sm') + ' Tambah ' + tabs.find(t => t[0] === tabAk)[1] + '</button>' : '') +
      '<div class="tabs">' + tabs.map(t => '<button class="' + (t[0] === tabAk ? 'on' : '') + '" data-tab="' + t[0] + '">' + ic(t[2], 'sm') + ' ' + t[1] + '</button>').join('') + '</div>' + isi;
    const cari = (t, id) => (t === 'Kelas' ? d.kelas : t === 'Mapel' ? d.mapel : d.ruang).find(x => x[t + 'ID'] === id);
    const opsiJenjang = (App.boot.jenjang || []).map(j => [j.kode, j.kode]);
    const form = (t, data) => {
      const fields = t === 'Kelas' ? [{ name: 'KelasID', type: 'hidden' }, { name: 'Kode', label: 'Kode', required: true, placeholder: 'MI-5A' }, { name: 'Nama', label: 'Nama kelas', required: true }, { name: 'Jenjang', label: 'Jenjang', type: 'select', options: opsiJenjang, required: true }, { name: 'Tingkat', label: 'Tingkat', type: 'number' },
        { name: 'WaliKelasID', label: 'Wali kelas', type: 'select', options: d.guru.map(g => [g.id, g.nama]), kosong: '— Belum ditentukan —' }, { name: 'Ruang', label: 'Ruang', type: 'select', options: d.ruang.map(r => [r.Nama, r.Nama]), kosong: '—' }, { name: 'Status', label: 'Status', type: 'select', options: [['Aktif', 'Aktif'], ['Arsip', 'Arsip']] }]
        : t === 'Mapel' ? [{ name: 'MapelID', type: 'hidden' }, { name: 'Kode', label: 'Kode', required: true }, { name: 'Nama', label: 'Nama mata pelajaran', required: true }, { name: 'Jenjang', label: 'Jenjang', type: 'select', options: opsiJenjang, required: true }, { name: 'Kelompok', label: 'Kelompok', placeholder: 'Agama / Umum / Muatan lokal' }, { name: 'KKM', label: 'KKM', type: 'number' }, { name: 'Status', label: 'Status', type: 'select', options: [['Aktif', 'Aktif'], ['Nonaktif', 'Nonaktif']] }]
        : [{ name: 'RuangID', type: 'hidden' }, { name: 'Nama', label: 'Nama ruang', required: true }, { name: 'Jenjang', label: 'Jenjang', type: 'select', options: opsiJenjang, kosong: 'Semua' }, { name: 'Kapasitas', label: 'Kapasitas', type: 'number' }];
      App.formModal({ judul: (data ? 'Ubah ' : 'Tambah ') + t, fields, data: data || { Status: 'Aktif', Jenjang: 'MI' }, simpan: x => API.call(t.toLowerCase() + '.simpan', x, { invalidate: ['akademik.', 'jadwal.', 'boot'] }), setelah: () => { muat(); API.call('boot', {}, { fresh: true }).then(r => { if (r.ok) App.boot.kelas = r.data.kelas; }); } });
    };
    const formTugas = data => App.formModal({ judul: data ? 'Ubah Penugasan' : 'Tambah Penugasan Guru', fields: [{ name: 'PenugasanID', type: 'hidden' }, { name: 'GuruID', label: 'Guru', type: 'select', options: d.guru.map(g => [g.id, g.nama]), required: true, full: true }, { name: 'MapelID', label: 'Mata pelajaran', type: 'select', options: d.mapel.map(m => [m.MapelID, m.Nama + ' · ' + m.Jenjang]), required: true }, { name: 'KelasID', label: 'Kelas', type: 'select', options: d.kelas.map(k => [k.KelasID, k.Nama]), required: true }, { name: 'JamPerMinggu', label: 'Jam pelajaran per minggu', type: 'number', value: 2 }],
      data, simpan: x => API.call('penugasan.simpan', x, { invalidate: ['akademik.', 'jadwal.', 'materi.'] }), setelah: muat });
    App.klik(el, {
      '[data-tab]': b => { tabAk = b.dataset.tab; gambarAk(el, d, muat); history.replaceState(null, '', '#/akademik/' + tabAk); },
      '[data-tambah]': () => tabAk === 'penugasan' ? formTugas(null) : form(tabAk === 'kelas' ? 'Kelas' : tabAk === 'mapel' ? 'Mapel' : 'Ruang'),
      '[data-ubah]': b => form(b.dataset.t, cari(b.dataset.t, b.dataset.ubah)),
      '[data-hapus]': async b => { if (await UI.konfirmasi('Hapus data ini?', { bahaya: true, ok: 'Hapus' })) { const r = await API.call('master.hapus', { tabel: b.dataset.t, id: b.dataset.hapus }, { invalidate: ['akademik.'] }); if (UI.hasil(r)) muat(); } },
      '[data-ubah-tugas]': b => formTugas(d.penugasan.find(p => p.PenugasanID === b.dataset.ubahTugas)),
      '[data-hapus-tugas]': async b => { if (await UI.konfirmasi('Hapus penugasan ini?', { bahaya: true, ok: 'Hapus' })) { const r = await API.call('penugasan.hapus', { id: b.dataset.hapusTugas }, { invalidate: ['akademik.'] }); if (UI.hasil(r)) muat(); } }
    });
    function aksi(t, id) { return kelola ? '<button class="btn btn-ghost btn-sm" data-ubah="' + esc(id) + '" data-t="' + t + '" aria-label="Ubah">' + ic('edit', 'sm') + '</button><button class="btn btn-ghost btn-sm" data-hapus="' + esc(id) + '" data-t="' + t + '" aria-label="Hapus">' + ic('trash', 'sm') + '</button>' : ''; }
  }

  /* ============================ KARTU SISWA ============================ */
  App.view('kartu', {
    judul: 'Kartu Siswa',
    render(el, p) {
      const murid = App.boot.me.jenis === 'MURID';
      const kelasAku = (App.boot.kelas || []);
      let kelasId = p[0] === 'kelas' ? p[1] : (kelasAku.find(k => k.wali) || kelasAku.find(k => k.jenjang === 'MI') || kelasAku[0] || {}).id, data = murid ? {} : p[0] === 'murid' ? { muridId: p[1] } : { kelasId };
      const pilihan = p[0] === 'pilih' ? JSON.parse(sessionStorage.getItem('amt_kartu_pilih') || '[]') : null;
      if (pilihan && pilihan.length) data = { muridId: pilihan[0] };
      const tampil = async () => {
        if (pilihan && pilihan.length > 1) {
          el.innerHTML = UI.skeleton(3);
          const rs = await Promise.all(pilihan.map(id => API.call('kartu.data', { muridId: id })));
          const ok = rs.filter(r => r.ok); if (!ok.length) { el.innerHTML = UI.galat(rs[0].message); return; }
          gambarKartu(el, Object.assign({}, ok[0].data, { kartu: ok.map(r => r.data.kartu[0]) }), null);
          return;
        }
        App.muat(el, [['kartu.data', data]], ([d]) => gambarKartu(el, d, murid ? null : kelasId), { ttl: 60000 });
      };
      tampil();
      el.addEventListener('change', e => { if (e.target.matches('[data-kelas]')) App.go('#/kartu/kelas/' + e.target.value); });
    }
  });
  /* ---------- Desain kartu per jenjang (disimpan di server, bisa diubah Admin) ---------- */
  const DESAIN_UMUM = { judul: '', subjudul: '', label: 'KARTU PELAJAR', latar: '#FFFFFF', teks: '#111827', logo: true, foto: true, nisn: true, ttl: false, kelas: true, ta: true, posisiQr: 'kanan',
    belakang: false, ttdKepala: true, berlaku: 'Berlaku selama menjadi murid aktif',
    teksBelakang: '1. Kartu ini adalah identitas resmi murid dan dipakai untuk absensi harian.\n2. Bawa setiap hari dan jaga agar tidak rusak atau dipinjamkan.\n3. Jika menemukan kartu ini, mohon dikembalikan ke sekolah.' };
  const DESAIN_JENJANG = { PAUD: { warna1: '#0369A1', warna2: '#0EA5E9', aksen: '#D90F45' }, RA: { warna1: '#9A3412', warna2: '#F97316', aksen: '#D90F45' }, MI: { warna1: '#064E1B', warna2: '#0B7A2B', aksen: '#D90F45' } };
  const desainUntuk = (d, j) => Object.assign({}, DESAIN_UMUM, DESAIN_JENJANG[j] || DESAIN_JENJANG.MI, ((d && d.desain) || {})[j] || {});
  let denganBelakang = null;

  function gambarKartu(el, d, kelasId) {
    const qrSiap = () => typeof window.qrcode === 'function', kelola = App.punya('kartu', 'K');
    if (denganBelakang === null) denganBelakang = d.kartu.length ? desainUntuk(d, d.kartu[0].jenjang).belakang : false;
    const render = () => {
      el.innerHTML = App.kepala('Kartu Siswa', 'Ukuran kartu 85,6 × 54 mm. QR berisi token acak untuk absensi (bukan NIS). Cetak lalu pilih "Simpan sebagai PDF" untuk berkas digital.',
        (kelasId !== null ? '<select class="select" data-kelas style="width:auto">' + App.pilihKelas(kelasId) + '</select>' : '') +
        '<label class="check no-print" style="align-self:center"><input type="checkbox" data-belakang' + (denganBelakang ? ' checked' : '') + '> Sisi belakang</label>' +
        (kelola ? '<button class="btn btn-outline" data-desain>' + ic('edit', 'sm') + ' Desain Kartu</button>' : '') +
        '<button class="btn btn-primary" onclick="print()">' + ic('printer', 'sm') + ' Cetak / Simpan PDF</button>') +
        (kelola ? '<div class="alert info mb-24 no-print">' + ic('info') + '<div>Kartu hilang? Gunakan <b>Buat token baru</b> di bawah kartu agar kartu lama tidak bisa dipakai absen. Ubah warna, teks, kolom yang tampil, posisi QR, dan sisi belakang lewat <b>Desain Kartu</b>.</div></div>' : '') +
        (d.kartu.length ? '<div class="lembar-kartu">' + d.kartu.map(k => kartuHtml(k, d, desainUntuk(d, k.jenjang), true)).join('') + '</div>' +
          (denganBelakang ? '<h4 class="mt-32 mb-16 no-print">Sisi belakang (cetak bolak-balik)</h4><div class="lembar-kartu print-break-sebelum">' + d.kartu.map(k => kartuBelakangHtml(k, d, desainUntuk(d, k.jenjang))).join('') + '</div>' : '')
          : UI.kosong('idCard', 'Belum ada murid', 'Pilih kelas lain.'));
      el.querySelectorAll('[data-token-baru]').forEach(b => b.onclick = async () => { if (await UI.konfirmasi('Buat token QR baru untuk <b>' + esc(b.dataset.nama) + '</b>? Kartu lama tidak berlaku lagi.', { ok: 'Buat token baru', bahaya: true })) { const r = await API.call('kartu.tokenBaru', { id: b.dataset.tokenBaru }, { invalidate: ['kartu.', 'absensi.'] }); if (UI.hasil(r)) App.segarkan(); } });
      const cb = el.querySelector('[data-belakang]'); if (cb) cb.onchange = () => { denganBelakang = cb.checked; render(); };
      const ds = el.querySelector('[data-desain]'); if (ds) ds.onclick = () => editorDesain(d, render);
    };
    render();
    if (!qrSiap()) { const t = setInterval(() => { if (qrSiap()) { clearInterval(t); if (el.isConnected) render(); } }, 300); setTimeout(() => clearInterval(t), 10000); }
  }
  function kartuHtml(k, d, ds, aksi) {
    const judul = ds.judul || k.lembaga.nama || k.jenjang, sub = ds.subjudul || d.yayasan;
    const foto = ds.foto ? '<div class="ks-foto">' + (k.foto ? '<img src="' + esc(k.foto) + '" alt="">' : ic('user', 'xl')) + '</div>' : '';
    const qr = '<div class="ks-qr">' + UI.qrSvg(k.qr, 2) + '</div>';
    const baris = (lb, v, kls) => '<div class="lb" style="color:' + esc(ds.teks) + ';opacity:.6">' + lb + '</div><div class="' + (kls || '') + '">' + v + '</div>';
    const kelasTa = [ds.kelas ? esc(k.kelas) : '', ds.ta ? esc(d.ta) : ''].filter(Boolean).join(' · ');
    const data = '<div class="ks-data">' + baris('Nama', esc(k.nama), 'nm') + baris(ds.nisn && k.nisn ? 'NIS / NISN' : 'NIS', esc(k.nis) + (ds.nisn && k.nisn ? ' / ' + esc(k.nisn) : ''), 'mono') +
      (ds.ttl && k.ttl ? baris('Tempat, tgl lahir', esc(k.ttl)) : '') + (kelasTa ? baris((ds.kelas ? 'Kelas' : '') + (ds.kelas && ds.ta ? ' · ' : '') + (ds.ta ? 'TA' : ''), kelasTa) : '') + '</div>';
    const kolom = (ds.posisiQr === 'kiri' ? ['20mm', '1fr'].concat(ds.foto ? ['18mm'] : []) : (ds.foto ? ['18mm'] : []).concat(['1fr', '20mm'])).join(' ');
    const isi = ds.posisiQr === 'kiri' ? qr + data + foto : foto + data + qr;
    return '<div><div class="kartu-siswa" style="background:' + esc(ds.latar) + ';color:' + esc(ds.teks) + '"><div class="ks-head" style="background:linear-gradient(110deg,' + esc(ds.warna1) + ',' + esc(ds.warna2) + ')">' +
      (ds.logo ? '<span class="lg">' + (k.lembaga.logo ? '<img src="' + esc(k.lembaga.logo) + '" alt="" style="width:100%;height:100%;object-fit:contain">' : ic('grad', 'sm')) + '</span>' : '') +
      '<div style="flex:1;min-width:0"><b>' + esc(judul) + '</b><span>' + esc(sub) + '</span></div>' + (ds.label ? '<span style="font-size:5.6pt;font-weight:700;letter-spacing:.06em;background:rgba(255,255,255,.2);padding:.6mm 1.6mm;border-radius:3mm;white-space:nowrap">' + esc(ds.label) + '</span>' : '') + '</div>' +
      '<div class="ks-body" style="grid-template-columns:' + kolom + '">' + isi + '</div><div class="ks-foot" style="background:' + esc(ds.aksen) + '"></div></div>' +
      (aksi && App.punya('kartu', 'K') && k.id !== 'contoh' ? '<button class="link-btn xs mt-4 no-print" data-token-baru="' + esc(k.id) + '" data-nama="' + esc(k.nama) + '">' + ic('refresh', 'sm') + ' Buat token baru</button>' : '') + '</div>';
  }
  function kartuBelakangHtml(k, d, ds) {
    return '<div><div class="kartu-siswa" style="background:' + esc(ds.latar) + ';color:' + esc(ds.teks) + '"><div class="ks-head" style="background:linear-gradient(110deg,' + esc(ds.warna1) + ',' + esc(ds.warna2) + ');padding:1.4mm 3mm"><b style="font-size:7.4pt">' + esc(ds.judul || k.lembaga.nama || k.jenjang) + '</b></div>' +
      '<div style="flex:1;padding:2mm 3mm;display:flex;flex-direction:column;gap:1mm;font-size:6.3pt;line-height:1.35"><b style="font-size:6.8pt">Ketentuan</b><div style="white-space:pre-wrap">' + esc(ds.teksBelakang) + '</div>' +
      '<div style="margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end;gap:2mm"><div style="opacity:.75">' + esc(k.lembaga.alamat || d.alamat || '') + (ds.berlaku ? '<br><i>' + esc(ds.berlaku) + '</i>' : '') + '</div>' +
      (ds.ttdKepala ? '<div style="text-align:center;white-space:nowrap">Kepala ' + esc(k.jenjang) + '<br><br><b>' + esc(k.lembaga.kepala || '……………………') + '</b></div>' : '') + '</div></div><div class="ks-foot" style="background:' + esc(ds.aksen) + '"></div></div></div>';
  }
  /** Editor desain kartu dengan pratinjau langsung (depan & belakang) per jenjang. */
  function editorDesain(d, setelah) {
    const ubah = {}; ['PAUD', 'RA', 'MI'].forEach(j => { ubah[j] = desainUntuk(d, j); });
    let jj = (d.kartu[0] || {}).jenjang || 'MI';
    const contoh = j => d.kartu.find(k => k.jenjang === j) || { id: 'contoh', nama: 'Nama Murid Contoh', nis: '20260001', nisn: '0123456789', ttl: 'Bojonegoro, 12 Maret 2016', jenjang: j, kelas: 'Kelas Contoh', foto: '', qr: 'CONTOH-QR-KARTU', lembaga: { nama: ((App.boot.jenjang || []).find(x => x.kode === j) || {}).nama || j, logo: '', kepala: '' } };
    const m = UI.modal({ judul: 'Desain Kartu Siswa', ukuran: 'lg', isi: '<div data-ed></div>', kaki: '<button class="btn btn-ghost" data-reset>Kembalikan bawaan</button><span class="grow"></span><button class="btn btn-outline" data-batal>Batal</button><button class="btn btn-primary" data-simpan data-sibuk="Menyimpan…">' + ic('save', 'sm') + ' Simpan desain</button>' });
    m.el.querySelector('.modal').style.width = 'min(1040px,100%)';
    const gambarEd = () => {
      const x = ubah[jj];
      m.el.querySelector('[data-ed]').innerHTML = '<div class="seg mb-16">' + ['PAUD', 'RA', 'MI'].map(j => '<button type="button" class="' + (j === jj ? 'on' : '') + '" data-jj="' + j + '">' + j + '</button>').join('') + '</div>' +
        '<div class="split wide-side" style="align-items:start"><form data-f novalidate>' +
        '<h4 class="mb-8">Warna</h4><div class="form-grid three">' + [['warna1', 'Header (awal)'], ['warna2', 'Header (akhir)'], ['aksen', 'Garis bawah'], ['latar', 'Latar kartu'], ['teks', 'Teks']].map(w => '<div class="field"><label>' + w[1] + '</label><input class="input" type="color" name="' + w[0] + '" value="' + esc(x[w[0]]) + '" style="padding:4px;height:44px"></div>').join('') + '</div>' +
        '<h4 class="mt-16 mb-8">Teks</h4>' + App.formHtml([{ name: 'judul', label: 'Judul (kosong = nama lembaga)', placeholder: contoh(jj).lembaga.nama }, { name: 'subjudul', label: 'Subjudul (kosong = nama yayasan)' }, { name: 'label', label: 'Label pojok', placeholder: 'KARTU PELAJAR' }, { name: 'posisiQr', label: 'Posisi QR', type: 'select', options: [['kanan', 'Kanan'], ['kiri', 'Kiri']] }], x) +
        '<h4 class="mt-16 mb-8">Data yang ditampilkan</h4><div class="row wrap gap-16">' + [['logo', 'Logo'], ['foto', 'Foto'], ['nisn', 'NISN'], ['ttl', 'Tempat & tgl lahir'], ['kelas', 'Kelas'], ['ta', 'Tahun ajaran']].map(s => '<label class="check"><input type="checkbox" name="' + s[0] + '"' + (x[s[0]] ? ' checked' : '') + '> ' + s[1] + '</label>').join('') + '</div>' +
        '<h4 class="mt-16 mb-8">Sisi belakang</h4>' + App.formHtml([{ name: 'belakang', label: 'Cetak sisi belakang secara bawaan', type: 'checkbox', full: true }, { name: 'teksBelakang', label: 'Teks ketentuan', type: 'textarea', rows: 4, full: true }, { name: 'berlaku', label: 'Masa berlaku', full: true }, { name: 'ttdKepala', label: 'Tampilkan nama kepala lembaga', type: 'checkbox', full: true }], x) +
        '</form><div class="col gap-16" style="position:sticky;top:0"><div class="small semi muted">Pratinjau ' + jj + ' (ukuran asli 85,6 × 54 mm)</div><div data-depan></div><div data-blk></div><p class="xs muted">Data murid nyata dipakai bila ada di daftar; QR dirender sama persis seperti saat cetak.</p></div></div>';
      prat();
      const f = m.el.querySelector('[data-f]');
      f.addEventListener('input', baca); f.addEventListener('change', baca);
      m.el.querySelectorAll('[data-jj]').forEach(b => b.onclick = () => { jj = b.dataset.jj; gambarEd(); });
    };
    const baca = () => { const f = m.el.querySelector('[data-f]'), v = UI.dataForm(f); Object.keys(v).forEach(k => { ubah[jj][k] = v[k]; }); prat(); };
    const prat = () => { const k = contoh(jj); m.el.querySelector('[data-depan]').innerHTML = kartuHtml(k, d, ubah[jj], false); m.el.querySelector('[data-blk]').innerHTML = kartuBelakangHtml(k, d, ubah[jj]); };
    gambarEd();
    m.el.querySelector('[data-batal]').onclick = () => m.tutup();
    m.el.querySelector('[data-reset]').onclick = () => { ubah[jj] = Object.assign({}, DESAIN_UMUM, DESAIN_JENJANG[jj]); gambarEd(); };
    m.el.querySelector('[data-simpan]').onclick = async e => {
      const r = await UI.sibuk(e.currentTarget, () => API.call('kartu.simpanDesain', { desain: ubah }, { invalidate: ['kartu.'] }));
      if (UI.hasil(r)) { d.desain = r.data; denganBelakang = ubah[(d.kartu[0] || {}).jenjang || jj].belakang; m.tutup(); setelah(); }
    };
  }
})();
