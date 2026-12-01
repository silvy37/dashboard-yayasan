/* ppdb.js — Papan kanban PPDB (seret-lepas + tombol "Pindahkan ke…" untuk ponsel), detail pendaftar,
   penerimaan otomatis (murid + NIS + akun + kartu), pendaftaran manual, kuota & periode. */
(function () {
  'use strict';
  const { ic, esc, fmt, badge, toast } = UI;
  const KOLOM = [['MASUK', 'Masuk', ''], ['VERIFIKASI', 'Verifikasi', 'c-yellow'], ['PERBAIKAN', 'Perlu Perbaikan', 'c-orange'], ['DITERIMA', 'Diterima', 'c-green'], ['DITOLAK', 'Ditolak', 'c-red'], ['TUNGGU', 'Daftar Tunggu', 'c-gray']];
  const F = { q: '', jenjang: '', ta: '' };
  let DATA = null, EL = null;

  App.view('ppdb', {
    judul: 'PPDB', prefetch: () => [['ppdb.list', {}]],
    render(el, params) {
      EL = el;
      App.muat(el, [['ppdb.list', {}]], ([d]) => { DATA = d; gambar(); if (params[0] === 'baru') formTambah(); else if (params[0]) detail(params[0]); }, { ttl: 20000 });
    }
  });

  function gambar() {
    const d = DATA, kelola = App.punya('ppdb', 'K');
    if (!F.ta) F.ta = d.ta[0] || '';
    const rows = d.rows.filter(r => (!F.ta || r.TahunAjaran === F.ta) && (!F.jenjang || r.Jenjang === F.jenjang) && (!F.q || (r.Nama + ' ' + r.NoDaftar + ' ' + r.NamaAyah + ' ' + r.NamaIbu).toLowerCase().indexOf(F.q.toLowerCase()) > -1));
    EL.innerHTML = App.kepala('Penerimaan Peserta Didik Baru', 'Kelola pendaftar dari masuk sampai diterima. Saat dipindah ke <b>Diterima</b>, sistem otomatis membuat data murid, NIS, akun, dan kartu siswa.',
      (kelola ? '<button class="btn btn-outline" data-kuota>' + ic('sliders', 'sm') + ' Kuota & Periode</button><button class="btn btn-accent" data-tambah>' + ic('userPlus', 'sm') + ' Tambah Pendaftar</button>' : ''), '<b>PPDB</b> ' + ic('chevR', 'sm') + ' Kanban') +
      '<div class="grid g-3 mb-24">' + d.kuota.filter(k => !F.ta || k.ta === F.ta).map(k => '<div class="card tight"><div class="row between"><b>' + esc(k.jenjang) + '</b>' + (k.buka ? '<span class="badge ok">Dibuka</span>' : '<span class="badge">Ditutup</span>') + '</div><div class="row between mt-8 small"><span class="muted">Terisi ' + k.terisi + ' / ' + k.kuota + ' kursi</span><b>' + (k.kuota ? Math.round(k.terisi / k.kuota * 100) : 0) + '%</b></div><div class="progress mt-8"><span style="width:' + Math.min(100, k.kuota ? k.terisi / k.kuota * 100 : 0) + '%"></span></div></div>').join('') + '</div>' +
      '<div class="toolbar"><div class="input-group">' + ic('search', 'sm') + '<input class="input" type="search" placeholder="Cari nama, nomor, wali…" value="' + esc(F.q) + '" data-f="q"></div>' +
      '<select class="select" data-f="ta">' + UI.opsi(d.ta, F.ta, 'Semua tahun ajaran') + '</select><select class="select" data-f="jenjang">' + App.pilihJenjang(F.jenjang, 'Semua jenjang') + '</select>' +
      '<button class="btn btn-outline btn-icon" data-segar title="Muat ulang" aria-label="Muat ulang">' + ic('refresh', 'sm') + '</button><button class="btn btn-outline" data-csv>' + ic('download', 'sm') + ' Unduh</button></div>' +
      '<div class="kanban">' + KOLOM.map(k => { const isi = rows.filter(r => r.Status === k[0]); return '<section class="kolom ' + k[2] + '" data-kolom="' + k[0] + '"><div class="kolom-head"><span>' + k[1] + '</span><span class="badge">' + isi.length + '</span></div>' + isi.map(kartu).join('') + (k[0] === 'MASUK' && kelola ? '<button class="tambah-k" data-tambah>' + ic('plus', 'sm') + ' Tambah</button>' : '') + (!isi.length && k[0] !== 'MASUK' ? '<p class="muted xs center" style="padding:16px 0">Kosong</p>' : '') + '</section>'; }).join('') + '</div>';
    pasang();
  }
  const kartu = r => '<article class="kartu-k" draggable="' + (App.punya('ppdb', 'K') && r.Status !== 'DITERIMA') + '" data-id="' + esc(r.PendaftarID) + '"><div class="row between start"><div class="grow"><div class="nm">' + esc(r.Nama) + '</div><div class="meta mono">' + esc(r.NoDaftar) + '</div></div><span class="badge">' + esc(r.Jenjang) + '</span></div>' +
    '<div class="meta">Wali: ' + esc(r.NamaAyah || r.NamaIbu || '-') + '</div><div class="row between mt-8"><span class="xs muted">' + fmt.rel(r.DiperbaruiPada || r.DibuatPada) + '</span>' +
    (App.punya('ppdb', 'K') && r.Status !== 'DITERIMA' ? '<select class="select input-sm" data-pindah="' + esc(r.PendaftarID) + '" aria-label="Pindahkan ke" style="width:auto;min-height:32px;font-size:12px"><option value="">Pindahkan ke…</option>' + KOLOM.filter(k => k[0] !== r.Status).map(k => '<option value="' + k[0] + '">' + k[1] + '</option>').join('') + '</select>' : (r.MuridID ? '<span class="badge ok">' + ic('check', 'sm') + ' Murid</span>' : '')) + '</div></article>';

  function pasang() {
    EL.querySelectorAll('[data-f]').forEach(i => i.addEventListener(i.tagName === 'INPUT' ? 'input' : 'change', UI.debounce(() => { F[i.dataset.f] = i.value; gambar(); const f = EL.querySelector('[data-f="q"]'); if (i.dataset.f === 'q' && f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); } }, i.tagName === 'INPUT' ? 250 : 0)));
    App.klik(EL, {
      '[data-tambah]': () => formTambah(), '[data-kuota]': () => formKuota(), '[data-segar]': () => segarkan(),
      '[data-csv]': () => UI.unduhCsv('PPDB-' + (F.ta || 'semua'), [{ l: 'No. Daftar', k: 'NoDaftar' }, { l: 'Nama', k: 'Nama' }, { l: 'Jenjang', k: 'Jenjang' }, { l: 'JK', k: 'JK' }, { l: 'Tgl Lahir', k: 'TanggalLahir' }, { l: 'Ayah', k: 'NamaAyah' }, { l: 'Ibu', k: 'NamaIbu' }, { l: 'WA', k: 'NoWA' }, { l: 'Status', csv: r => UI.LABEL[r.Status] || r.Status }, { l: 'Tahun Ajaran', k: 'TahunAjaran' }], DATA.rows.filter(r => !F.ta || r.TahunAjaran === F.ta)),
      '.kartu-k': (k, e) => { if (e.target.closest('select')) return; detail(k.dataset.id); }
    });
    EL.querySelectorAll('[data-pindah]').forEach(s => s.addEventListener('change', () => { if (s.value) pindah(s.dataset.pindah, s.value); }));
    EL.querySelectorAll('.kartu-k[draggable="true"]').forEach(k => {
      k.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', k.dataset.id); k.classList.add('seret'); });
      k.addEventListener('dragend', () => k.classList.remove('seret'));
    });
    EL.querySelectorAll('[data-kolom]').forEach(c => {
      c.addEventListener('dragover', e => { e.preventDefault(); c.classList.add('drop'); });
      c.addEventListener('dragleave', () => c.classList.remove('drop'));
      c.addEventListener('drop', e => { e.preventDefault(); c.classList.remove('drop'); const id = e.dataTransfer.getData('text/plain'); if (id) pindah(id, c.dataset.kolom); });
    });
  }
  async function segarkan() { const r = await API.call('ppdb.list', {}, { fresh: true }); if (r.ok) { DATA = r.data; if (EL && EL.isConnected) gambar(); } }

  /** Pindah status: optimistic untuk status tanpa isian; Diterima/Perbaikan/Ditolak minta isian dulu. */
  async function pindah(id, status) {
    const r = DATA.rows.find(x => x.PendaftarID === id); if (!r || r.Status === status) { gambar(); return; }
    let ekstra = {};
    if (status === 'DITERIMA') {
      const kls = (App.boot.kelas || []).filter(k => k.jenjang === r.Jenjang);
      const jawab = await new Promise(res => {
        let hasil = null;
        const m = UI.modal({ judul: 'Terima ' + r.Nama, ukuran: 'sm', onTutup: () => res(hasil), isi: '<p class="muted small mb-16">Sistem akan membuat data murid, NIS otomatis, akun (sesuai saklar jenjang), kartu siswa, dan mengirim notifikasi ke wali.</p>' +
          '<div class="field"><label>Masukkan ke kelas (opsional)</label><select class="select" data-k>' + UI.opsi(kls.map(k => [k.id, k.nama]), '', '— Tentukan nanti —') + '</select></div>',
          kaki: '<button class="btn btn-outline" data-b>Batal</button><button class="btn btn-primary" data-y>' + ic('check', 'sm') + ' Terima</button>' });
        m.el.querySelector('[data-b]').onclick = () => m.tutup();
        m.el.querySelector('[data-y]').onclick = () => { hasil = { kelasId: m.el.querySelector('[data-k]').value }; m.tutup(); };
      });
      if (!jawab) { gambar(); return; }
      ekstra = jawab;
    } else if (status === 'PERBAIKAN' || status === 'DITOLAK') {
      const c = await UI.tanya('Catatan untuk orang tua', { judul: (status === 'DITOLAK' ? 'Tolak ' : 'Minta perbaikan: ') + r.Nama, textarea: true, ok: status === 'DITOLAK' ? 'Tolak pendaftar' : 'Kirim catatan', info: 'Catatan dikirim lewat WhatsApp dan terlihat di halaman Cek Status.' });
      if (!c) { gambar(); return; }
      ekstra = { catatan: c };
    }
    const lama = r.Status; r.Status = status; r.DiperbaruiPada = new Date().toISOString(); gambar(); // optimistic
    const res = await API.call('ppdb.pindahStatus', Object.assign({ id, status }, ekstra), { invalidate: ['ppdb.', 'laporan.', 'murid.', 'boot'] });
    if (!res.ok) { r.Status = lama; gambar(); toast(res.message, 'err'); return; }
    toast(res.message, 'ok');
    if (status === 'DITERIMA') { r.MuridID = res.data.muridId; gambar(); App.tampilKredensial((res.data.akun || []).map(a => Object.assign({ nama: r.Nama }, a)), r.Nama + ' diterima · NIS ' + res.data.nis); }
  }

  function detail(id) {
    const m = UI.modal({ judul: 'Detail Pendaftar', drawer: true, isi: UI.skeleton(6).replace('class="card"', 'class=""'), onTutup: () => { if (location.hash.indexOf('#/ppdb/') === 0) history.replaceState(null, '', '#/ppdb'); } });
    API.call('ppdb.get', { id }, { fresh: true }).then(r => {
      if (!r.ok) { m.body.innerHTML = UI.galat(r.message); return; }
      const p = r.data, kelola = App.punya('ppdb', 'K') && p.Status !== 'DITERIMA';
      const baris = (l, v) => '<div class="row between" style="padding:10px 0;border-bottom:1px solid var(--border-2)"><span class="muted small">' + l + '</span><b class="right small wrap-any">' + esc(v || '-') + '</b></div>';
      m.body.innerHTML = '<div class="row gap-12 mb-16"><span class="avatar">' + UI.inisial(p.Nama) + '</span><div class="grow"><h3>' + esc(p.Nama) + '</h3><div class="muted small mono">' + esc(p.NoDaftar) + ' · ' + esc(p.Jenjang) + ' · ' + esc(p.TahunAjaran) + '</div></div>' + badge(p.Status) + '</div>' +
        (p.murid ? '<div class="alert ok mb-16">' + ic('checkCircle') + '<div><b>Sudah menjadi murid</b>NIS ' + esc(p.murid.nis) + (p.murid.kelas ? ' · ' + esc(p.murid.kelas) : ' · belum masuk kelas') + '</div></div>' : '') +
        (p.Catatan ? '<div class="alert warn mb-16">' + ic('info') + '<div><b>Catatan</b>' + esc(p.Catatan) + '</div></div>' : '') +
        '<h4 class="mb-8">Data calon murid</h4>' + baris('Panggilan', p.Panggilan) + baris('Jenis kelamin', p.JK === 'P' ? 'Perempuan' : 'Laki-laki') + baris('Tempat, tgl lahir', (p.TempatLahir ? p.TempatLahir + ', ' : '') + fmt.tglP(p.TanggalLahir)) + baris('Alamat', p.Alamat) + baris('Asal sekolah', p.AsalSekolah) +
        '<h4 class="mt-24 mb-8">Orang tua / wali</h4>' + baris('Ayah / wali', p.NamaAyah) + baris('Ibu', p.NamaIbu) + baris('WhatsApp', p.NoWA) + baris('Email', p.Email) + baris('Persetujuan data', p.Persetujuan ? 'Disetujui' : '-') +
        (kelola ? '<h4 class="mt-24 mb-8">Pindahkan status</h4><div class="row wrap gap-8">' + KOLOM.filter(k => k[0] !== p.Status).map(k => '<button class="btn btn-sm ' + (k[0] === 'DITERIMA' ? 'btn-primary' : k[0] === 'DITOLAK' ? 'btn-danger' : 'btn-outline') + '" data-ke="' + k[0] + '">' + k[1] + '</button>').join('') + '</div>' : '') +
        '<h4 class="mt-24 mb-8">Riwayat</h4>' + ((p.riwayat || []).length ? '<div class="list">' + p.riwayat.map(h => '<div class="item"><span class="ic-box sm neu">' + ic('history', 'sm') + '</span><div class="grow"><div class="t small">' + esc(h.aksi.replace(/_/g, ' ')) + ' ' + esc(h.baru || '') + '</div><div class="s">' + esc(h.oleh) + ' · ' + fmt.tglJam(h.waktu) + '</div></div></div>').join('') + '</div>' : '<p class="muted small">Dibuat ' + fmt.tglJam(p.DibuatPada) + '</p>') +
        (kelola ? '<div class="mt-24"><button class="btn btn-outline btn-block" data-ubah>' + ic('edit', 'sm') + ' Ubah data pendaftar</button></div>' : '');
      App.klik(m.body, {
        '[data-ke]': b => { m.tutup(); pindah(p.PendaftarID, b.dataset.ke); },
        '[data-ubah]': () => { m.tutup(); formTambah(p); }
      });
    });
  }

  const FIELD = d => [
    { name: 'Jenjang', label: 'Jenjang', type: 'select', options: (App.boot.jenjang || []).map(j => [j.kode, j.nama]), required: true },
    { name: 'Nama', label: 'Nama lengkap calon murid', required: true }, { name: 'Panggilan', label: 'Nama panggilan' },
    { name: 'JK', label: 'Jenis kelamin', type: 'select', options: [['L', 'Laki-laki'], ['P', 'Perempuan']], required: true },
    { name: 'TempatLahir', label: 'Tempat lahir' }, { name: 'TanggalLahir', label: 'Tanggal lahir', type: 'date', required: true },
    { name: 'AsalSekolah', label: 'Asal sekolah (opsional)' }, { name: 'Alamat', label: 'Alamat', type: 'textarea', rows: 2, full: true },
    { name: 'NamaAyah', label: 'Nama ayah / wali' }, { name: 'NamaIbu', label: 'Nama ibu' },
    { name: 'NoWA', label: 'Nomor WhatsApp orang tua', type: 'tel', required: true, placeholder: '08…' }, { name: 'Email', label: 'Email (opsional)', type: 'email' }
  ].concat(d ? [{ name: 'PendaftarID', type: 'hidden' }] : []);
  function formTambah(p) {
    App.formModal({ judul: p ? 'Ubah Data Pendaftar' : 'Tambah Pendaftar (manual)', ukuran: 'lg', fields: FIELD(p), data: p || { Jenjang: 'MI' }, info: p ? '' : 'Untuk orang tua yang mendaftar langsung di kantor. Nomor pendaftaran dibuat otomatis.',
      simpan: d => API.call(p ? 'ppdb.simpan' : 'ppdb.tambah', d, { invalidate: ['ppdb.', 'laporan.', 'boot'] }),
      setelah: r => { if (!p && r.data) toast('Nomor pendaftaran: ' + r.data.noDaftar, 'ok', 6000); segarkan(); if (location.hash !== '#/ppdb') history.replaceState(null, '', '#/ppdb'); } });
  }
  function formKuota() {
    const rows = DATA.kuota;
    const m = UI.modal({ judul: 'Kuota & Periode PPDB', ukuran: 'lg', isi: '<p class="muted small mb-16">Setelah kuota penuh, pendaftar baru otomatis masuk <b>Daftar Tunggu</b>.</p><div class="table-wrap"><table class="table"><thead><tr><th>Jenjang</th><th>Tahun ajaran</th><th>Kuota</th><th>Mulai</th><th>Selesai</th><th>Dibuka</th><th>Info singkat</th></tr></thead><tbody>' +
      rows.map(k => '<tr data-id="' + esc(k.id) + '"><td><b>' + esc(k.jenjang) + '</b><input type="hidden" name="jenjang" value="' + esc(k.jenjang) + '"></td><td><input class="input input-sm" name="ta" value="' + esc(k.ta) + '" style="width:110px"></td><td><input class="input input-sm" type="number" min="0" name="kuota" value="' + k.kuota + '" style="width:80px"></td><td><input class="input input-sm" type="date" name="mulai" value="' + esc(k.mulai) + '"></td><td><input class="input input-sm" type="date" name="selesai" value="' + esc(k.selesai) + '"></td><td><label class="switch"><input type="checkbox" name="buka"' + (k.buka ? ' checked' : '') + '><span></span></label></td><td><input class="input input-sm" name="info" value="' + esc(k.info || '') + '" style="min-width:200px"></td></tr>').join('') + '</tbody></table></div>',
      kaki: '<button class="btn btn-outline" data-b>Batal</button><button class="btn btn-primary" data-s>' + ic('save', 'sm') + ' Simpan</button>' });
    m.el.querySelector('[data-b]').onclick = () => m.tutup();
    m.el.querySelector('[data-s]').onclick = async e => {
      const data = [...m.el.querySelectorAll('tbody tr')].map(tr => { const o = { id: tr.dataset.id }; tr.querySelectorAll('[name]').forEach(i => { o[i.name] = i.type === 'checkbox' ? i.checked : i.value; }); return o; });
      const r = await UI.sibuk(e.currentTarget, () => API.call('ppdb.simpanKuota', { rows: data }, { invalidate: ['ppdb.', 'publik.'] }));
      if (UI.hasil(r)) { m.tutup(); segarkan(); }
    };
  }
})();
