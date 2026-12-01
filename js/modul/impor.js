/* impor.js — Wizard impor data dengan PEMETAAN KOLOM (Lampiran B): pilih jenis → unggah CSV / tautan Google Sheets
   → pemetaan otomatis (bisa dikoreksi) → uji pindai (dry-run) → jalankan. Berkas sumber tidak pernah diubah. */
(function () {
  'use strict';
  const { ic, esc, fmt, toast } = UI;
  const JENIS = [['kelas', 'Kelas', 'school', 'Kode, nama kelas, jenjang, wali'], ['mapel', 'Mata Pelajaran', 'book', 'Kode, nama mapel, jenjang, KKM'], ['guru', 'Guru & Pegawai', 'users', 'Email Google, peran, mapel & kelas diampu'], ['murid', 'Murid & Orang Tua', 'grad', 'NIS, data umum, kelas, kontak wali']];
  const S = { langkah: 1, jenis: 'murid', rows: null, nama: '', peta: {}, kolom: [], timpa: false, buatAkun: true, kirimWA: false, hasil: null, sheets: null, url: '' };

  App.view('impor', {
    judul: 'Impor Data',
    render(el) { S.el = el; gambar(); }
  });

  function gambar() {
    const el = S.el, L = ['Pilih Jenis Data', 'Unggah Berkas', 'Pemetaan Kolom', 'Uji Pindai (Dry-run)', 'Eksekusi & Laporan'];
    el.innerHTML = App.kepala('Impor Data Murid & Guru', 'Unggah berkas lama Anda (CSV atau Google Sheets). Sistem memetakan kolom secara otomatis tanpa mengubah format berkas asli. Urutan disarankan: <b>Kelas & Mapel → Guru → Murid</b>.',
      '<button class="btn btn-outline" data-template>' + ic('download', 'sm') + ' Unduh template ' + esc(JENIS.find(j => j[0] === S.jenis)[1]) + '</button>', '<b>Modul Impor</b> · Lampiran B · Integrasi data master') +
      '<div class="card mb-24"><div class="stepper" style="margin:0">' + L.map((l, i) => (i ? '<span class="gar" style="' + (i < S.langkah ? 'background:var(--primary)' : '') + '"></span>' : '') + '<span class="st ' + (i + 1 === S.langkah ? 'on' : i + 1 < S.langkah ? 'done' : '') + '"><span class="n">' + (i + 1 < S.langkah ? ic('check', 'sm') : i + 1) + '</span><span class="nowrap">' + l + '</span></span>').join('') + '</div></div><div data-isi></div>';
    const isi = el.querySelector('[data-isi]');
    [l1, l2, l3, l4, l5][S.langkah - 1](isi);
    el.querySelector('[data-template]').onclick = unduhTemplate;
  }
  async function unduhTemplate() {
    const r = await API.call('migrasi.template', { jenis: S.jenis });
    if (!r.ok) return toast(r.message, 'err');
    UI.unduhCsv('Template-Impor-' + S.jenis, r.data.header.map((h, i) => ({ l: h, csv: row => row[i] })), r.data.contoh);
  }

  function l1(isi) {
    isi.innerHTML = '<div class="grid g-4">' + JENIS.map(j => '<button class="card hover" data-jenis="' + j[0] + '" style="text-align:left;border:' + (S.jenis === j[0] ? '2px solid var(--primary)' : '1px solid var(--border)') + '"><span class="ic-box mb-16">' + ic(j[2]) + '</span><h3>' + j[1] + '</h3><p class="muted small mt-4">' + j[3] + '</p></button>').join('') + '</div>' +
      '<div class="row end mt-24"><button class="btn btn-primary" data-lanjut>Lanjut ' + ic('arrowR', 'sm') + '</button></div>';
    App.klik(isi, { '[data-jenis]': b => { S.jenis = b.dataset.jenis; gambar(); }, '[data-lanjut]': () => { S.langkah = 2; gambar(); } });
  }

  function l2(isi) {
    isi.innerHTML = '<div class="split half"><div class="card"><h3>' + ic('upload', 'sm') + ' Unggah berkas CSV</h3><p class="muted small mt-8">Dari Excel: <b>File → Save As → CSV (UTF-8)</b>. Kolom boleh berurutan bebas & berjudul apa saja — akan dipetakan di langkah berikut.</p>' +
      '<label class="tambah-k mt-16" style="display:block;padding:28px;text-align:center">' + ic('file', 'lg') + '<div class="mt-8">Pilih berkas .csv</div><input type="file" accept=".csv,text/csv,.txt" hidden data-csv></label></div>' +
      '<div class="card"><h3>' + ic('link', 'sm') + ' Atau tempel tautan Google Sheets</h3><p class="muted small mt-8">Spreadsheet lama hanya <b>dibaca</b>, tidak pernah ditulis. Harus berada di akun Google yang sama dengan aplikasi.</p>' +
      '<div class="field mt-16"><input class="input" data-url placeholder="https://docs.google.com/spreadsheets/d/…" value="' + esc(S.url) + '"></div>' + (S.sheets ? '<div class="field mt-8"><select class="select" data-sheet>' + UI.opsi(S.sheets, S.nama) + '</select></div>' : '') +
      '<button class="btn btn-outline mt-16" data-baca>' + ic('database', 'sm') + ' Baca spreadsheet</button></div></div>' +
      (S.rows ? '<div class="alert ok mt-24">' + ic('checkCircle') + '<div><b>' + esc(S.nama) + '</b>' + fmt.angka(S.rows.length - 1) + ' baris data terbaca · ' + S.rows[0].length + ' kolom.</div></div>' : '') +
      '<div class="row between mt-24"><button class="btn btn-outline" data-kembali>' + ic('arrowL', 'sm') + ' Kembali</button><button class="btn btn-primary" data-lanjut ' + (S.rows ? '' : 'disabled') + '>Lanjut ke pemetaan ' + ic('arrowR', 'sm') + '</button></div>';
    isi.querySelector('[data-csv]').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      if (/\.xlsx?$/i.test(f.name)) { toast('Simpan berkas Excel sebagai CSV terlebih dahulu.', 'warn'); return; }
      const rows = UI.parseCsv(await UI.bacaTeks(f));
      if (rows.length < 2) { toast('Berkas kosong atau tidak terbaca.', 'err'); return; }
      if (rows.length > 3001) { toast('Maksimal 3.000 baris per impor.', 'err'); return; }
      S.rows = rows; S.nama = f.name; S.peta = {}; gambar();
    });
    App.klik(isi, {
      '[data-baca]': async b => {
        S.url = isi.querySelector('[data-url]').value.trim(); const sh = isi.querySelector('[data-sheet]');
        const r = await UI.sibuk(b, () => API.call('migrasi.bacaSheet', { url: S.url, sheet: sh ? sh.value : '' }));
        if (!r.ok) return toast(r.message, 'err');
        S.sheets = r.data.sheets; S.nama = r.data.sheet; S.rows = r.data.rows; S.peta = {}; gambar();
      },
      '[data-kembali]': () => { S.langkah = 1; gambar(); },
      '[data-lanjut]': async b => {
        const r = await UI.sibuk(b, () => API.call('migrasi.petaKolom', { jenis: S.jenis, header: S.rows[0] }));
        if (!r.ok) return toast(r.message, 'err');
        S.peta = r.data.peta; S.kolom = r.data.kolom; S.langkah = 3; gambar();
      }
    });
    const sh = isi.querySelector('[data-sheet]'); if (sh) sh.addEventListener('change', () => isi.querySelector('[data-baca]').click());
  }

  function l3(isi) {
    const header = S.rows[0], contoh = S.rows[1] || [];
    const nilaiContoh = k => { const i = header.indexOf(S.peta[k]); return i > -1 ? contoh[i] : ''; };
    const otomatis = S.kolom.filter(k => S.peta[k.kunci]).length;
    isi.innerHTML = '<div class="split"><div class="card" style="padding:0;overflow:hidden"><div class="card-head" style="padding:20px 20px 0"><div><h3>Tabel Pemetaan Kolom Cerdas</h3><div class="sub">Cocokkan kolom sistem dengan judul kolom berkas Anda. Kolom bertanda * wajib.</div></div><span class="badge green">' + otomatis + ' kolom terpetakan</span></div>' +
      '<div class="table-wrap" style="border:0;border-radius:0"><table class="table"><thead><tr><th>Kolom di sistem</th><th>Kolom di berkas Anda</th><th>Contoh nilai terbaca</th><th>Status</th></tr></thead><tbody>' +
      S.kolom.map(k => { const v = S.peta[k.kunci] || '', c = nilaiContoh(k.kunci); return '<tr><td><b>' + esc(k.label) + '</b>' + (k.wajib ? ' <span class="text-accent">*</span>' : '') + '<div class="xs muted">' + (k.wajib ? 'Wajib' : 'Opsional') + '</div></td>' +
        '<td><select class="select input-sm" data-peta="' + k.kunci + '"><option value="">— Lewati kolom ini —</option>' + header.map(h => '<option' + (h === v ? ' selected' : '') + '>' + esc(h) + '</option>').join('') + '</select></td>' +
        '<td>' + (c ? '<span class="mono small" style="background:var(--surface-2);padding:2px 8px;border-radius:6px">' + esc(String(c).slice(0, 40)) + '</span>' : '<span class="muted xs">—</span>') + '</td>' +
        '<td>' + (v ? (k.kunci === 'NoWA' && c && !/^(\+?62|0)?8\d{7,12}$/.test(String(c).replace(/[^\d+]/g, '')) ? '<span class="badge warn">' + ic('alert', 'sm') + ' Perlu dicek</span>' : '<span class="badge ok">' + ic('check', 'sm') + ' Cocok</span>') : k.wajib ? '<span class="badge err">Belum dipetakan</span>' : '<span class="badge">Tidak dipakai</span>') + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
      '<div class="col gap-16"><div class="card"><h4>Opsi impor</h4><label class="check mt-16"><input type="checkbox" data-o="timpa"' + (S.timpa ? ' checked' : '') + '><span><b>Timpa data yang sudah ada</b><br><span class="xs muted">Bawaan mati. Bila dicentang, nama/alamat/kelas/kontak data lama diperbarui. Status akun yang dinonaktifkan di aplikasi tidak diaktifkan lagi.</span></span></label>' +
      (S.jenis === 'murid' ? '<label class="check mt-16"><input type="checkbox" data-o="buatAkun"' + (S.buatAkun ? ' checked' : '') + '><span><b>Buat akun murid & wali</b><br><span class="xs muted">Akun murid hanya untuk jenjang yang saklarnya aktif (MI). Sandi tidak dicantumkan di laporan.</span></span></label><label class="check mt-16"><input type="checkbox" data-o="kirimWA"' + (S.kirimWA ? ' checked' : '') + '><span><b>Kirim sandi lewat WhatsApp</b><br><span class="xs muted">Bila WA aktif; bila tidak, admin mereset sandi dari menu Pengguna.</span></span></label>' : '') + '</div>' +
      '<div class="alert info">' + ic('shieldCheck') + '<div><b>Aman diulang</b>Impor bersifat idempoten (kunci: ' + (S.jenis === 'murid' ? 'NIS' : S.jenis === 'guru' ? 'email' : 'kode') + '). Menjalankan dua kali tidak membuat data ganda. Angka 0 di depan NIS dan nomor WA dipertahankan.</div></div></div></div>' +
      '<div class="row between mt-24"><button class="btn btn-outline" data-kembali>' + ic('arrowL', 'sm') + ' Kembali</button><button class="btn btn-primary" data-pindai>' + ic('search', 'sm') + ' Uji Pindai (Dry-run)</button></div>';
    isi.querySelectorAll('[data-peta]').forEach(s => s.addEventListener('change', () => { S.peta[s.dataset.peta] = s.value; if (!s.value) delete S.peta[s.dataset.peta]; gambar(); }));
    isi.querySelectorAll('[data-o]').forEach(c => c.addEventListener('change', () => { S[c.dataset.o] = c.checked; }));
    App.klik(isi, { '[data-kembali]': () => { S.langkah = 2; gambar(); }, '[data-pindai]': b => jalankan(b, true) });
  }
  async function jalankan(b, dry) {
    const r = await UI.sibuk(b, () => API.call(dry ? 'migrasi.pindai' : 'migrasi.jalankan', { jenis: S.jenis, rows: S.rows, peta: S.peta, timpa: S.timpa, buatAkun: S.buatAkun, kirimWA: S.kirimWA }, { invalidate: dry ? [] : ['murid.', 'akademik.', 'pengguna.', 'boot', 'laporan.', 'absensi.'] }));
    if (!r.ok) return toast(r.message, 'err');
    S.hasil = r.data; S.langkah = dry ? 4 : 5; gambar();
    if (!dry) toast(r.message, 'ok');
  }
  function ringkas(h) {
    return '<div class="grid g-3"><div class="card"><div class="xs muted semi">DATA AKAN DITAMBAH</div><div class="row between mt-8"><span class="stat-val text-primary">' + h.ditambah + '</span><span class="ic-box">' + ic('userPlus') + '</span></div><div class="small text-primary mt-4">Entri baru</div></div>' +
      '<div class="card"><div class="xs muted semi">DATA AKAN DIPERBARUI</div><div class="row between mt-8"><span class="stat-val text-accent">' + h.diperbarui + '</span><span class="ic-box accent">' + ic('refresh') + '</span></div><div class="small text-accent mt-4">' + (S.timpa ? 'Kunci cocok, atribut ditimpa' : 'Opsi timpa mati') + '</div></div>' +
      '<div class="card"><div class="xs muted semi">DATA DILEWATI</div><div class="row between mt-8"><span class="stat-val">' + h.dilewati + '</span><span class="ic-box neu">' + ic('checkCircle') + '</span></div><div class="small muted mt-4">' + (h.peringatan.length ? h.peringatan.length + ' peringatan' : 'Tidak ada baris anomali') + '</div></div></div>' +
      (h.contoh && h.contoh.length ? '<div class="card mt-24"><h4 class="mb-16">Contoh hasil pemetaan</h4>' + UI.tabel(Object.keys(h.contoh[0]).filter(k => k !== 'baris').map(k => ({ l: k, f: r => k === 'aksi' ? '<span class="badge ' + (r.aksi === 'tambah' ? 'ok' : r.aksi === 'perbarui' ? 'warn' : '') + '">' + esc(r.aksi) + '</span>' : esc(r[k]) })), h.contoh) + '</div>' : '') +
      (h.peringatan.length ? '<div class="alert err mt-24">' + ic('alert') + '<div class="grow"><b>' + h.peringatan.length + ' peringatan (baris bermasalah dilewati, impor tetap berjalan)</b><ul style="margin:8px 0 0;padding-left:18px;max-height:220px;overflow:auto">' + h.peringatan.map(p => '<li>Baris ' + p.baris + ': ' + esc(p.pesan) + '</li>').join('') + '</ul></div></div>' : '');
  }
  function l4(isi) {
    const h = S.hasil;
    isi.innerHTML = '<div class="card mb-24"><div class="row between wrap"><div class="row gap-12"><span class="ic-box">' + ic('search') + '</span><div><h3>Pratinjau Hasil Uji Pindai</h3><div class="sub muted small">Simulasi — belum ada data yang ditulis ke database.</div></div></div><span class="badge ' + (h.peringatan.length ? 'warn' : 'ok') + '"><span class="dot"></span>' + (h.peringatan.length ? h.peringatan.length + ' peringatan' : 'Simulasi berhasil (0 galat)') + '</span></div></div>' +
      ringkas(h) + '<div class="row between mt-24 wrap gap-8"><button class="btn btn-outline" data-kembali>' + ic('arrowL', 'sm') + ' Kembali</button><div class="row gap-8"><button class="btn btn-ghost" data-ulang>' + ic('refresh', 'sm') + ' Uji pindai ulang</button><button class="btn btn-primary" data-jalan>' + ic('play', 'sm') + ' Jalankan Impor Nyata (' + fmt.angka(h.disumber) + ' baris)</button></div></div>';
    App.klik(isi, {
      '[data-kembali]': () => { S.langkah = 3; gambar(); }, '[data-ulang]': b => jalankan(b, true),
      '[data-jalan]': async b => { if (await UI.konfirmasi('Jalankan impor nyata? <b>' + h.ditambah + '</b> data ditambah dan <b>' + h.diperbarui + '</b> diperbarui. Berkas sumber tidak diubah.', { ok: 'Jalankan impor' })) jalankan(b, false); }
    });
  }
  function l5(isi) {
    isi.innerHTML = '<div class="alert ok mb-24">' + ic('checkCircle') + '<div><b>Impor selesai</b>Data sudah tersimpan. Tercatat di log audit sebagai IMPORT_RUN.' + (S.hasil.akunBaru ? ' ' + S.hasil.akunBaru + ' akun dibuat (sandi tidak ditampilkan; dikirim via WA bila aktif, atau reset dari menu Pengguna).' : '') + '</div></div>' + ringkas(S.hasil) +
      '<div class="row end mt-24 gap-8"><button class="btn btn-outline" data-lagi>Impor data lain</button><a class="btn btn-primary" href="#/' + (S.jenis === 'murid' ? 'murid' : S.jenis === 'guru' ? 'pengguna' : 'akademik') + '">Lihat data ' + ic('arrowR', 'sm') + '</a></div>';
    App.klik(isi, { '[data-lagi]': () => { Object.assign(S, { langkah: 1, rows: null, peta: {}, hasil: null, sheets: null }); gambar(); } });
  }
})();
