/* admin.js — Laporan terpadu (grafik + angka + unduh), konten situs (berita, galeri, teks beranda), pengguna & matriks
   hak akses (RBAC), pengaturan (umum, jenjang & kop, tahun ajaran, kunci layanan tersamar, penyedia AI, arsip),
   log audit, dan profil pengguna. */
(function () {
  'use strict';
  const { ic, esc, fmt, badge, toast } = UI;

  /* ============================== LAPORAN ============================== */
  App.view('laporan', {
    judul: 'Laporan',
    render(el) {
      let bulan = App.hariIni().slice(0, 7);
      const muat = fresh => App.muat(el, [['laporan.ringkasan', { bulan }]], ([d]) => {
        const warna = { MASUK: '#0EA5E9', VERIFIKASI: '#F5B700', PERBAIKAN: '#F97316', DITERIMA: '#16A34A', DITOLAK: '#D90F45', TUNGGU: '#94A3B8' };
        const totPpdb = Object.values(d.ppdb).reduce((a, b) => a + b, 0);
        el.innerHTML = App.kepala('Laporan & Statistik Terpadu', 'Data diambil dari agregat ter-cache. Setiap grafik disertai angka; tabel dapat diunduh (Excel/CSV) atau dicetak (PDF).',
          '<input class="input" type="month" data-bulan value="' + bulan + '" style="width:auto"><button class="btn btn-outline" onclick="print()">' + ic('printer', 'sm') + ' PDF</button>') +
          '<div class="grid g-3 mb-24"><div class="card"><div class="card-head"><div><h3>Kehadiran per kelas</h3><div class="sub">' + fmt.bulanNama(bulan.slice(5)) + ' ' + bulan.slice(0, 4) + ' · ' + d.hariSekolah + ' hari sekolah</div></div></div>' + (d.kehadiran.length ? UI.grafikBatang(d.kehadiran.map(k => ({ l: k.kelas.replace(/^Kelas /, ''), v: k.persen })), { suffix: '%', max: 100, label: 'Kehadiran per kelas' }) : UI.kosong('chart', 'Belum ada data')) + '</div>' +
          '<div class="card"><div class="card-head"><div><h3>Status PPDB</h3><div class="sub">Semua periode</div></div></div>' + (totPpdb ? UI.grafikDonat(Object.keys(d.ppdb).filter(k => d.ppdb[k]).map(k => ({ l: UI.LABEL[k] || k, v: d.ppdb[k], c: warna[k] })), { sub: 'PENDAFTAR' }) : UI.kosong('kanban', 'Belum ada pendaftar')) + '</div>' +
          '<div class="card"><div class="card-head"><div><h3>Progres belajar</h3><div class="sub">Materi e-learning diselesaikan</div></div></div>' + (d.belajar.length ? UI.grafikBatang(d.belajar.map(b => ({ l: b.kelas.replace(/^Kelas /, ''), v: b.persen, c: '#0EA5E9' })), { suffix: '%', max: 100 }) : UI.kosong('book', 'Belum ada materi')) + '</div></div>' +
          '<div class="card mb-24"><div class="card-head"><div><h3>Rekap kehadiran ' + fmt.bulanNama(bulan.slice(5)) + '</h3></div><button class="btn btn-outline btn-sm" data-csv-hadir>' + ic('download', 'sm') + ' Excel</button></div>' +
          UI.tabel([{ l: 'Kelas', f: k => '<b>' + esc(k.kelas) + '</b> <span class="badge">' + esc(k.jenjang) + '</span>' }, { l: 'Murid', k: 'murid' }, { l: 'Hadir', k: 'HADIR' }, { l: 'Terlambat', k: 'TERLAMBAT' }, { l: 'Sakit', k: 'SAKIT' }, { l: 'Izin', k: 'IZIN' }, { l: 'Alpa', k: 'ALPA' }, { l: '% Hadir', f: k => '<b class="num">' + fmt.des(k.persen) + '%</b>' }], d.kehadiran) + '</div>' +
          '<div class="card"><div class="card-head"><div><h3>Rekap nilai akhir per kelas</h3><div class="sub">Semester berjalan, seluruh mapel</div></div><div class="row gap-8"><select class="select input-sm" data-kelas-nilai style="width:auto">' + App.pilihKelas('', { kosong: '— Pilih kelas —' }) + '</select></div></div><div data-nilai class="muted small">Pilih kelas untuk menampilkan rekap nilai.</div></div>';
        el.querySelector('[data-bulan]').onchange = e => { bulan = e.target.value; muat(true); };
        el.querySelector('[data-csv-hadir]').onclick = () => UI.unduhCsv('Rekap-Kehadiran-' + bulan, [{ l: 'Kelas', k: 'kelas' }, { l: 'Jenjang', k: 'jenjang' }, { l: 'Murid', k: 'murid' }, { l: 'Hadir', k: 'HADIR' }, { l: 'Terlambat', k: 'TERLAMBAT' }, { l: 'Sakit', k: 'SAKIT' }, { l: 'Izin', k: 'IZIN' }, { l: 'Alpa', k: 'ALPA' }, { l: '% Hadir', k: 'persen' }], d.kehadiran);
        el.querySelector('[data-kelas-nilai]').onchange = async e => {
          const box = el.querySelector('[data-nilai]'); if (!e.target.value) return; box.innerHTML = UI.skeleton(3);
          const r = await API.call('laporan.listNilai', { kelasId: e.target.value });
          if (!r.ok) { box.innerHTML = UI.galat(r.message); return; }
          const x = r.data, cols = [{ l: 'NIS', k: 'nis' }, { l: 'Nama', k: 'nama' }].concat(x.mapel.map(m => ({ l: m.nama, f: s => { const n = s.nilai[m.id] || {}; return n.akhir != null ? '<span class="num">' + fmt.des(n.akhir) + '</span> <span class="xs muted">' + n.predikat + '</span>' : '—'; }, csv: s => (s.nilai[m.id] || {}).akhir })));
          box.innerHTML = '<div class="row end mb-8"><button class="btn btn-outline btn-sm" data-csv-nilai>' + ic('download', 'sm') + ' Excel</button></div>' + UI.tabel(cols, x.murid);
          box.querySelector('[data-csv-nilai]').onclick = () => UI.unduhCsv('Rekap-Nilai-' + x.kelas, cols, x.murid);
        };
      }, { ttl: 60000, fresh });
      muat();
    }
  });

  /* ============================== KONTEN SITUS ============================== */
  let tabKonten = 'berita';
  App.view('konten', {
    judul: 'Konten Situs',
    render(el) {
      const muat = fresh => App.muat(el, [['konten.list', {}]], ([d]) => {
        el.innerHTML = App.kepala('Konten Situs Publik', 'Berita, galeri kegiatan, dan teks beranda. Gunakan gambar WebP agar situs cepat.', '<a class="btn btn-outline" href="index.html" target="_blank" rel="noopener">' + ic('external', 'sm') + ' Lihat situs</a>') +
          '<div class="tabs">' + [['berita', 'Berita', 'news'], ['galeri', 'Galeri', 'image'], ['beranda', 'Teks Beranda & Kontak', 'home']].map(t => '<button class="' + (t[0] === tabKonten ? 'on' : '') + '" data-tab="' + t[0] + '">' + ic(t[2], 'sm') + ' ' + t[1] + '</button>').join('') + '</div><div data-isi></div>';
        const isi = el.querySelector('[data-isi]');
        el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tabKonten = b.dataset.tab; muat(); });
        if (tabKonten === 'berita') {
          isi.innerHTML = '<div class="row end mb-16"><button class="btn btn-primary" data-baru>' + ic('plus', 'sm') + ' Tulis berita</button></div>' + UI.tabel([{ l: 'Judul', f: b => '<b>' + esc(b.Judul) + '</b><div class="xs muted">' + esc(b.Ringkasan).slice(0, 90) + '</div>' }, { l: 'Kategori', f: b => '<span class="badge">' + esc(b.Kategori) + '</span>' }, { l: 'Tanggal', f: b => fmt.tgl(b.TanggalTerbit) }, { l: 'Status', f: b => badge(b.Status === 'TERBIT' ? 'TERBIT' : 'DRAF') }, { l: '', cls: 't-act', f: b => '<button class="btn btn-ghost btn-sm" data-ubah="' + b.BeritaID + '">' + ic('edit', 'sm') + '</button><button class="btn btn-ghost btn-sm" data-hapus="' + b.BeritaID + '">' + ic('trash', 'sm') + '</button>' }], d.berita);
          const form = b => {
            const m = App.formModal({ judul: b ? 'Ubah berita' : 'Tulis berita', ukuran: 'lg', data: b || { Status: 'TERBIT', Kategori: 'Kegiatan', TanggalTerbit: App.hariIni() },
              fields: [{ name: 'BeritaID', type: 'hidden' }, { name: 'Judul', label: 'Judul', required: true, full: true }, { name: 'Kategori', label: 'Kategori', type: 'select', options: ['Kegiatan', 'Prestasi', 'PPDB', 'Pengumuman', 'Artikel'] }, { name: 'Jenjang', label: 'Jenjang', type: 'select', options: (App.boot.jenjang || []).map(j => [j.kode, j.kode]), kosong: 'Yayasan' },
                { name: 'TanggalTerbit', label: 'Tanggal', type: 'date' }, { name: 'Status', label: 'Status', type: 'select', options: [['TERBIT', 'Terbit'], ['DRAF', 'Draf']] }, { name: 'GambarUrl', label: 'URL gambar (atau unggah di bawah)', full: true },
                { type: 'html', full: true, html: '<input class="input" type="file" accept="image/*" data-gambar>' }, { name: 'Ringkasan', label: 'Ringkasan (kosongkan = otomatis)', type: 'textarea', rows: 2, full: true }, { name: 'Isi', label: 'Isi berita', type: 'textarea', rows: 10, required: true, full: true }],
              simpan: async x => { const f = m.el.querySelector('[data-gambar]').files[0]; if (f) { const u = await API.call('konten.unggahGambar', { data: await UI.bacaBase64(f), mime: f.type, nama: f.name }); if (!u.ok) { toast(u.message, 'err'); return false; } x.GambarUrl = u.data.url; } return API.call('konten.simpanBerita', x, { invalidate: ['konten.', 'publik.'] }); }, setelah: () => muat(true) });
          };
          App.klik(isi, { '[data-baru]': () => form(null), '[data-ubah]': b => form(d.berita.find(x => x.BeritaID === b.dataset.ubah)), '[data-hapus]': async b => { if (await UI.konfirmasi('Hapus berita ini?', { bahaya: true, ok: 'Hapus' })) { const r = await API.call('konten.hapusBerita', { id: b.dataset.hapus }, { invalidate: ['konten.', 'publik.'] }); if (UI.hasil(r)) muat(true); } } });
        } else if (tabKonten === 'galeri') {
          isi.innerHTML = '<form class="card mb-24 row wrap gap-8" data-g><input class="input" name="Judul" placeholder="Judul foto" style="flex:1;min-width:180px"><select class="select" name="Kategori" style="width:auto">' + UI.opsi(['Kegiatan', 'Prestasi', 'Fasilitas', 'Ibadah']) + '</select><input class="input" type="file" accept="image/*" name="file" style="width:auto"><button class="btn btn-primary">' + ic('upload', 'sm') + ' Unggah</button></form>' +
            (d.galeri.length ? '<div class="mosaik">' + d.galeri.map(g => '<figure><img src="' + esc(g.GambarUrl) + '" alt="' + esc(g.Judul) + '" loading="lazy"><figcaption class="row between">' + esc(g.Judul) + '<button class="btn btn-ghost btn-xs" data-hapus-g="' + g.GaleriID + '" style="color:#fff" aria-label="Hapus">' + ic('trash', 'sm') + '</button></figcaption></figure>').join('') + '</div>' : UI.kosong('image', 'Galeri kosong'));
          isi.querySelector('[data-g]').onsubmit = async e => { e.preventDefault(); const f = e.target.file.files[0]; if (!f) return toast('Pilih foto.', 'warn'); const b = e.target.querySelector('button');
            const r = await UI.sibuk(b, async () => { const u = await API.call('konten.unggahGambar', { data: await UI.bacaBase64(f), mime: f.type, nama: f.name }); if (!u.ok) return u; return API.call('konten.simpanGaleri', { Judul: e.target.Judul.value, Kategori: e.target.Kategori.value, GambarUrl: u.data.url }, { invalidate: ['konten.', 'publik.'] }); });
            if (UI.hasil(r)) muat(true); };
          App.klik(isi, { '[data-hapus-g]': async b => { const r = await API.call('konten.hapusGaleri', { id: b.dataset.hapusG }, { invalidate: ['konten.', 'publik.'] }); if (UI.hasil(r)) muat(true); } });
        } else {
          const kunci = [['HERO_JUDUL', 'Judul besar beranda'], ['HERO_SUB', 'Subjudul beranda', 'textarea'], ['HERO_GAMBAR', 'URL gambar hero'], ['SLOGAN', 'Slogan'], ['STAT_ALUMNI', 'Angka alumni'], ['ALAMAT', 'Alamat', 'textarea'], ['TELEPON', 'Telepon'], ['EMAIL', 'Email'], ['WA_ADMIN', 'WhatsApp admin (tombol publik)'], ['MAPS_URL', 'Tautan Google Maps']];
          isi.innerHTML = '<form class="card" data-b novalidate>' + App.formHtml(kunci.map(k => ({ name: k[0], label: k[1], type: k[2] || 'text', full: !!k[2] })), d.set) + '<div class="row end mt-16"><button class="btn btn-primary">' + ic('save', 'sm') + ' Simpan</button></div></form>';
          isi.querySelector('[data-b]').onsubmit = async e => { e.preventDefault(); const r = await UI.sibuk(e.target.querySelector('button'), () => API.call('pengaturan.simpan', UI.dataForm(e.target), { invalidate: ['konten.', 'publik.'] })); if (UI.hasil(r)) muat(true); };
        }
      }, { ttl: 20000, fresh });
      muat();
    }
  });

  /* ============================== PENGGUNA & HAK ============================== */
  let tabUser = 'pegawai';
  App.view('pengguna', {
    judul: 'Pengguna & Hak Akses',
    render(el) {
      const sup = App.punya('pengguna', 'K');
      if (!sup) tabUser = 'keluarga';
      const tabs = (sup ? [['pegawai', 'Guru & Pegawai', 'users'], ['keluarga', 'Akun Murid & Wali', 'grad'], ['hak', 'Matriks Hak Akses', 'shield']] : [['keluarga', 'Akun Murid & Wali', 'grad']]);
      el.innerHTML = App.kepala('Pengguna & Hak Akses', sup ? 'Pegawai masuk dengan akun Google yang didaftarkan di sini. Murid & wali masuk dengan NIS / nomor WA + kata sandi.' : 'Reset kata sandi murid dan wali murid.', sup && tabUser === 'pegawai' ? '<button class="btn btn-primary" data-tambah>' + ic('userPlus', 'sm') + ' Tambah pegawai</button>' : '') +
        '<div class="tabs">' + tabs.map(t => '<button class="' + (t[0] === tabUser ? 'on' : '') + '" data-tab="' + t[0] + '">' + ic(t[2], 'sm') + ' ' + t[1] + '</button>').join('') + '</div><div data-isi></div>';
      el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tabUser = b.dataset.tab; App.segarkan(); });
      const isi = el.querySelector('[data-isi]');
      if (tabUser === 'hak') return matriks(isi);
      const muat = fresh => App.muat(isi, [['pengguna.list', { jenis: tabUser === 'pegawai' ? 'PEGAWAI' : '' }]], ([d]) => {
        const rows = d.rows.filter(u => tabUser === 'pegawai' ? u.Jenis === 'PEGAWAI' : u.Jenis !== 'PEGAWAI');
        const F = { q: '' };
        const gambarT = () => {
          const r2 = rows.filter(u => !F.q || (u.Nama + ' ' + u.Email + ' ' + u.Username + ' ' + u.NoWA).toLowerCase().indexOf(F.q) > -1);
          isi.querySelector('[data-tabel]').innerHTML = UI.tabel([{ l: 'Nama', f: u => '<div class="row gap-8"><span class="avatar sm ' + (u.Jenis === 'PEGAWAI' ? '' : 'soft') + '">' + UI.inisial(u.Nama) + '</span><div><b>' + esc(u.Nama) + '</b><div class="xs muted">' + esc(u.Email || u.Username) + '</div></div></div>' },
            { l: 'Peran', f: u => u.Roles.split(';').filter(Boolean).map(r => '<span class="badge ' + (r === 'SUPER_ADMIN' ? 'accent' : r === 'ADMIN_TU' ? 'info' : 'green') + ' mb-8">' + esc(d.roleLabel[r] || r) + '</span>').join(' ') },
            { l: 'WhatsApp', f: u => '<span class="mono small">' + esc(u.NoWA || '-') + '</span>' }, { l: 'Masuk terakhir', f: u => '<span class="small">' + (u.LoginTerakhir ? fmt.rel(u.LoginTerakhir) : '—') + '</span>' },
            { l: 'Status', f: u => badge(u.Status) + (u.Terkunci ? ' <span class="badge err">Terkunci</span>' : '') + (u.WajibGanti === 'YA' ? ' <span class="badge warn">Sandi awal</span>' : '') },
            { l: '', cls: 't-act', f: u => (u.Jenis === 'PEGAWAI' ? (sup ? '<button class="btn btn-ghost btn-sm" data-ubah="' + u.PenggunaID + '">' + ic('edit', 'sm') + '</button>' : '') : '<button class="btn btn-outline btn-xs" data-reset="' + u.PenggunaID + '">' + ic('key', 'sm') + ' Reset sandi</button>') + (sup ? '<button class="btn btn-ghost btn-sm" data-cabut="' + u.PenggunaID + '" title="Keluarkan dari semua perangkat">' + ic('logout', 'sm') + '</button>' : '') }], r2, { kosong: UI.kosong('users', 'Tidak ada pengguna') });
        };
        isi.innerHTML = '<div class="toolbar"><div class="input-group">' + ic('search', 'sm') + '<input class="input" type="search" data-q placeholder="Cari nama, email, NIS, WA…"></div><span class="small muted">' + rows.length + ' akun</span></div><div data-tabel></div>';
        gambarT();
        isi.querySelector('[data-q]').addEventListener('input', UI.debounce(e => { F.q = e.target.value.toLowerCase(); gambarT(); }, 200));
        const form = u => App.formModal({ judul: u ? 'Ubah pegawai' : 'Tambah pegawai', data: u ? Object.assign({}, u) : { Status: 'Aktif', Roles: 'GURU' },
          info: 'Email harus akun Google yang dipakai pegawai untuk masuk. Peran Guru / Wali Kelas otomatis membuat profil guru.',
          fields: [{ name: 'PenggunaID', type: 'hidden' }, { name: 'Nama', label: 'Nama lengkap', required: true }, { name: 'Email', label: 'Email Google', type: 'email', required: true }, { name: 'NoWA', label: 'WhatsApp (pengingat jadwal)', type: 'tel' }, { name: 'Jenjang', label: 'Jenjang tugas', type: 'select', options: (App.boot.jenjang || []).map(j => [j.kode, j.kode]), kosong: 'Semua' },
            { type: 'html', full: true, html: '<div class="field"><label>Peran (boleh lebih dari satu)</label><div class="row wrap gap-16">' + ['SUPER_ADMIN', 'ADMIN_TU', 'GURU', 'WALI_KELAS'].map(r => '<label class="check"><input type="checkbox" data-role="' + r + '"' + (String((u || { Roles: 'GURU' }).Roles).split(';').indexOf(r) > -1 ? ' checked' : '') + '> ' + d.roleLabel[r] + '</label>').join('') + '</div></div>' },
            { name: 'NIP', label: 'NIP / NUPTK' }, { name: 'MaksJamHari', label: 'Batas jam mengajar / hari', type: 'number' }, { name: 'Status', label: 'Status', type: 'select', options: [['Aktif', 'Aktif'], ['Nonaktif', 'Nonaktif']] }],
          simpan: (x, m) => { x.Roles = [...m.el.querySelectorAll('[data-role]:checked')].map(c => c.dataset.role); return API.call('pengguna.simpan', x, { invalidate: ['pengguna.', 'akademik.', 'jadwal.'] }); }, setelah: () => muat(true) });
        App.klik(isi, {
          '[data-ubah]': b => form(rows.find(u => u.PenggunaID === b.dataset.ubah)),
          '[data-reset]': async b => { const u = rows.find(x => x.PenggunaID === b.dataset.reset); if (!await UI.konfirmasi('Buat kata sandi baru untuk <b>' + esc(u.Nama) + '</b>? Sandi lama tidak berlaku dan semua sesinya dikeluarkan.<br><br><label class="check"><input type="checkbox" id="kirimWAreset"> Kirim juga lewat WhatsApp</label>', { ok: 'Reset sandi' })) return;
            const r = await API.call('pengguna.resetSandi', { id: u.PenggunaID, kirimWA: (document.getElementById('kirimWAreset') || {}).checked }); if (UI.hasil(r)) App.tampilKredensial([{ nama: u.Nama, jenis: u.Jenis === 'WALI' ? 'Wali murid' : 'Murid', username: r.data.username, sandi: r.data.sandi }], 'Sandi baru'); },
          '[data-cabut]': async b => { if (await UI.konfirmasi('Keluarkan pengguna ini dari semua perangkat?', { ok: 'Keluarkan' })) UI.hasil(await API.call('pengguna.cabutSesi', { id: b.dataset.cabut })); }
        });
        const t = document.querySelector('[data-tambah]'); if (t) t.onclick = () => form(null);
      }, { ttl: 20000, fresh });
      muat();
    }
  });
  function matriks(isi) {
    App.muat(isi, [['hak.get', {}]], ([d]) => {
      const bisa = App.peran('SUPER_ADMIN'), aksi = ['L', 'U', 'D', 'K'], nm = { L: 'Lihat', U: 'Ubah', D: 'Unduh', K: 'Kelola' };
      isi.innerHTML = '<div class="alert info mb-16">' + ic('shield') + '<div><b>L</b> lihat · <b>U</b> ubah/input · <b>D</b> unduh · <b>K</b> kelola penuh. Semua pengecekan hak dilakukan di server; menu hanya disembunyikan demi kerapian. Setiap perubahan tercatat di log audit (nilai lama & baru).</div></div>' +
        '<div class="table-wrap"><table class="table"><thead><tr><th>Modul</th>' + d.roles.map(r => '<th class="center">' + esc(d.roleLabel[r]) + '</th>').join('') + '</tr></thead><tbody>' +
        d.modul.map(m => '<tr><td class="nowrap"><b>' + esc(d.modulLabel[m]) + '</b></td>' + d.roles.map(r => { const v = String(d.matriks[r][m] || ''); return '<td class="center" style="white-space:nowrap">' + aksi.map(a => '<label title="' + nm[a] + '" style="display:inline-flex;align-items:center;gap:2px;margin:0 3px;font-size:12px;font-weight:600;cursor:pointer"><input type="checkbox" data-r="' + r + '" data-m="' + m + '" data-a="' + a + '"' + (v.indexOf(a) > -1 ? ' checked' : '') + (bisa && !(r === 'SUPER_ADMIN' && (m === 'pengguna' || m === 'rahasia')) ? '' : ' disabled') + ' style="accent-color:var(--primary)">' + a + '</label>').join('') + '</td>'; }).join('') + '</tr>').join('') + '</tbody></table></div>' +
        (bisa ? '<div class="row end gap-8 mt-16"><button class="btn btn-outline" data-bawaan>Kembalikan ke bawaan PRD</button><button class="btn btn-primary" data-simpan>' + ic('save', 'sm') + ' Simpan matriks</button></div>' : '<p class="small muted mt-16">Hanya Super Admin yang dapat mengubah matriks.</p>');
      const kumpul = () => { const o = {}; d.roles.forEach(r => { o[r] = {}; }); isi.querySelectorAll('[data-r]:checked').forEach(c => { o[c.dataset.r][c.dataset.m] = (o[c.dataset.r][c.dataset.m] || '') + c.dataset.a; }); return o; };
      App.klik(isi, {
        '[data-simpan]': async b => { const r = await UI.sibuk(b, () => API.call('hak.simpan', { matriks: kumpul() }, { invalidate: ['hak.', 'boot'] })); UI.hasil(r); },
        '[data-bawaan]': () => { isi.querySelectorAll('[data-r]').forEach(c => { c.checked = String((d.bawaan[c.dataset.r] || {})[c.dataset.m] || '').indexOf(c.dataset.a) > -1; }); toast('Matriks bawaan dimuat — tekan Simpan untuk menerapkan.', 'warn'); }
      });
    }, { ttl: 20000 });
  }

  /* ============================== PENGATURAN ============================== */
  let tabSet = 'umum';
  App.view('pengaturan', {
    judul: 'Pengaturan',
    render(el, p) {
      if (p[0]) tabSet = p[0];
      const sup = App.punya('rahasia', 'K');
      const tabs = [['umum', 'Umum', 'sliders'], ['jenjang', 'Jenjang & Kop', 'school'], ['ta', 'Tahun Ajaran', 'calendar']].concat(sup ? [['kunci', 'Kunci Layanan', 'key'], ['ai', 'Penyedia AI', 'sparkles'], ['arsip', 'Arsip & Cadangan', 'archive'], ['dummy', 'Data Dummy', 'database']] : []);
      if (!tabs.some(t => t[0] === tabSet)) tabSet = 'umum';
      el.innerHTML = App.kepala('Pengaturan Sistem', 'Saklar fitur, identitas lembaga per jenjang, dan kunci layanan. Rahasia hanya disimpan di Script Properties dan selalu tampil tersamar.') +
        '<div class="tabs">' + tabs.map(t => '<button class="' + (t[0] === tabSet ? 'on' : '') + '" data-tab="' + t[0] + '">' + ic(t[2], 'sm') + ' ' + t[1] + '</button>').join('') + '</div><div data-isi></div>';
      el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => App.go('#/pengaturan/' + b.dataset.tab));
      const isi = el.querySelector('[data-isi]');
      ({ umum: setUmum, jenjang: setJenjang, ta: setTa, kunci: setKunci, ai: setAi, arsip: setArsip, dummy: setDummy })[tabSet](isi);
    }
  });
  function setUmum(isi) {
    App.muat(isi, [['pengaturan.list', {}]], ([rows]) => {
      const tampil = ['NAMA_YAYASAN', 'NAMA_SINGKAT', 'APP_URL', 'PENGINGAT_JAM', 'PENGINGAT_KIRIM_KOSONG', 'SUARA_TEKS_HADIR', 'SUARA_TEKS_TERLAMBAT', 'SUARA_TEKS_GANDA', 'SUARA_NAMA_LENGKAP', 'UJIAN_SIMPAN_DETIK', 'JAM_SEKOLAH_MULAI', 'JAM_SEKOLAH_SELESAI', 'CADANGAN_MAKS'];
      const r = rows.filter(x => tampil.indexOf(x.Kunci) > -1).sort((a, b) => tampil.indexOf(a.Kunci) - tampil.indexOf(b.Kunci)), data = {};
      r.forEach(x => { data[x.Kunci] = x.Nilai; });
      isi.innerHTML = '<form class="card" novalidate data-f>' + App.formHtml(r.map(x => /KIRIM_KOSONG|NAMA_LENGKAP/.test(x.Kunci) ? { name: x.Kunci, label: x.Keterangan, type: 'checkbox', full: true } : { name: x.Kunci, label: x.Keterangan + ' (' + x.Kunci + ')', type: /JAM|DETIK|MAKS/.test(x.Kunci) ? 'number' : 'text', full: x.Kunci === 'APP_URL' }), data) +
        '<p class="xs muted mt-16">APP_URL dipakai untuk tautan di pesan WhatsApp & QR verifikasi dokumen — isi dengan alamat GitHub Pages Anda. Teks suara memakai {nama} dan {status}.</p><div class="row end mt-16"><button class="btn btn-primary">' + ic('save', 'sm') + ' Simpan</button></div></form>';
      isi.querySelector('[data-f]').onsubmit = async e => { e.preventDefault(); const x = UI.dataForm(e.target); Object.keys(x).forEach(k => { if (typeof x[k] === 'boolean') x[k] = x[k] ? 'YA' : 'TIDAK'; }); UI.hasil(await UI.sibuk(e.target.querySelector('button'), () => API.call('pengaturan.simpan', x, { invalidate: ['pengaturan.', 'boot'] }))); };
    }, { ttl: 20000 });
  }
  function setJenjang(isi) {
    App.muat(isi, [['jenjang.list', {}]], ([d]) => {
      isi.innerHTML = '<div class="grid g-3">' + d.jenjang.map(j => '<div class="card"><div class="row between mb-16"><div class="row gap-12"><span class="ic-box">' + (j.LogoUrl ? '<img src="' + esc(j.LogoUrl) + '" alt="" style="width:28px;height:28px;object-fit:contain">' : ic('school')) + '</span><div><h3>' + esc(j.NamaResmi) + '</h3><div class="xs muted">' + esc(j.Jenjang) + '</div></div></div><button class="btn btn-outline btn-sm" data-ubah="' + j.Jenjang + '">' + ic('edit', 'sm') + ' Ubah</button></div>' +
        '<div class="list small"><div class="row between"><span class="muted">Format NIS</span><b class="mono">' + esc(j.FormatNIS) + '</b></div><div class="row between"><span class="muted">Nomor surat</span><b class="mono xs">' + esc(j.FormatNomorSurat) + '</b></div><div class="row between"><span class="muted">Jam masuk / pulang</span><b>' + esc(j.JamMasuk) + ' / ' + esc(j.JamPulang) + '</b></div>' +
        '<div class="row between"><span class="muted">Akun murid otomatis</span>' + (j.AkunMuridOtomatis === 'YA' ? '<span class="badge ok">Ya</span>' : '<span class="badge">Tidak</span>') + '</div><div class="row between"><span class="muted">E-learning & ujian</span>' + (j.ElearningAktif === 'YA' ? '<span class="badge ok">Aktif</span>' : '<span class="badge">Mati</span>') + '</div><div class="row between"><span class="muted">Kepala</span><b>' + esc(j.KepalaNama || '-') + '</b></div></div></div>').join('') + '</div>';
      App.klik(isi, { '[data-ubah]': b => { const j = d.jenjang.find(x => x.Jenjang === b.dataset.ubah);
        const m = App.formModal({ judul: 'Pengaturan ' + j.Jenjang + ' (kop & format)', ukuran: 'lg', data: j, info: 'Kop surat memakai logo, nama lembaga, alamat, dan kontak di bawah. Format NIS/nomor surat: {YYYY} {YY} {URUT3} {URUT4} {BULAN_ROMAWI} {TAHUN} {JENJANG}.',
          fields: [{ name: 'Jenjang', type: 'hidden' }, { name: 'NamaResmi', label: 'Nama resmi lembaga', required: true }, { name: 'NamaSingkat', label: 'Nama singkat' }, { name: 'Alamat', label: 'Alamat', type: 'textarea', rows: 2, full: true }, { name: 'Telepon', label: 'Telepon' }, { name: 'Email', label: 'Email', type: 'email' },
            { name: 'LogoUrl', label: 'URL logo (atau unggah)' }, { type: 'html', html: '<div class="field"><label>Unggah logo</label><input class="input" type="file" accept="image/*" data-logo></div>' }, { name: 'KepalaNama', label: 'Nama kepala' }, { name: 'KepalaNIP', label: 'NIP kepala' },
            { name: 'FormatNIS', label: 'Format NIS', required: true }, { name: 'FormatNomorSurat', label: 'Format nomor surat', required: true }, { name: 'JamMasuk', label: 'Jam masuk (batas terlambat)', type: 'time' }, { name: 'JamPulang', label: 'Jam pulang', type: 'time' },
            { name: 'AkunMuridOtomatis', label: 'Buat akun murid otomatis saat diterima', type: 'checkbox', full: true }, { name: 'ElearningAktif', label: 'Aktifkan menu e-learning & ujian untuk jenjang ini', type: 'checkbox', full: true },
            { name: 'Deskripsi', label: 'Deskripsi (situs publik)', type: 'textarea', rows: 2, full: true }, { name: 'Keunggulan', label: 'Keunggulan (pisah ;)', full: true }, { name: 'Visi', label: 'Visi', type: 'textarea', rows: 2, full: true }, { name: 'Misi', label: 'Misi', type: 'textarea', rows: 3, full: true }],
          simpan: async x => { const f = m.el.querySelector('[data-logo]').files[0]; if (f) { const u = await API.call('konten.unggahGambar', { data: await UI.bacaBase64(f), mime: f.type, nama: 'logo-' + j.Jenjang }); if (!u.ok) { toast(u.message, 'err'); return false; } x.LogoUrl = u.data.url; } return API.call('jenjang.simpan', x, { invalidate: ['jenjang.', 'boot', 'publik.'] }); }, setelah: () => App.segarkan() }); } });
    }, { ttl: 20000 });
  }
  function setTa(isi) {
    App.muat(isi, [['jenjang.list', {}]], ([d]) => {
      isi.innerHTML = '<div class="row end mb-16"><button class="btn btn-primary" data-tambah>' + ic('plus', 'sm') + ' Tahun ajaran / semester</button></div>' + UI.tabel([{ l: 'Tahun ajaran', f: t => '<b>' + esc(t.Nama) + '</b>' }, { l: 'Semester', k: 'Semester' }, { l: 'Mulai', f: t => fmt.tgl(t.Mulai) }, { l: 'Selesai', f: t => fmt.tgl(t.Selesai) }, { l: 'Status', f: t => t.Aktif === 'YA' ? '<span class="badge ok">Aktif</span>' : '<span class="badge">—</span>' }, { l: '', cls: 't-act', f: t => '<button class="btn btn-ghost btn-sm" data-ubah="' + t.TAID + '">' + ic('edit', 'sm') + '</button>' }], d.ta) +
        '<p class="xs muted mt-8">Mengaktifkan tahun ajaran / semester baru memindahkan periode nilai, rapor, dan absensi berjalan. Arsipkan data tahun lama di tab Arsip.</p>';
      const form = t => App.formModal({ judul: t ? 'Ubah tahun ajaran' : 'Tambah tahun ajaran', data: t || { Semester: 'Ganjil' }, fields: [{ name: 'TAID', type: 'hidden' }, { name: 'Nama', label: 'Tahun ajaran', required: true, placeholder: '2027/2028' }, { name: 'Semester', label: 'Semester', type: 'select', options: ['Ganjil', 'Genap'] }, { name: 'Mulai', label: 'Mulai', type: 'date' }, { name: 'Selesai', label: 'Selesai', type: 'date' }, { name: 'Aktif', label: 'Jadikan aktif', type: 'checkbox' }],
        simpan: x => API.call('ta.simpan', x, { invalidate: ['jenjang.', 'boot'] }), setelah: () => location.reload() });
      App.klik(isi, { '[data-tambah]': () => form(null), '[data-ubah]': b => form(d.ta.find(t => t.TAID === b.dataset.ubah)) });
    }, { ttl: 20000 });
  }
  function setKunci(isi) {
    App.muat(isi, [['rahasia.list', {}]], ([d]) => {
      const s = d.sistem;
      isi.innerHTML = '<div class="alert warn mb-16">' + ic('lock') + '<div><b>Aturan emas</b>Token, API key, dan sandi hanya disimpan di Script Properties — tidak di kode, spreadsheet, atau browser. Setelah disimpan, nilai hanya tampil tersamar. Kosongkan kolom = tidak berubah.</div></div>' +
        '<div class="grid g-2">' + d.kunci.map(k => '<form class="card" data-k="' + k.kunci + '"><div class="row between"><b>' + esc(k.label) + '</b>' + (k.ada ? '<span class="badge ok">Tersimpan</span>' : '<span class="badge warn">Belum diisi</span>') + '</div><div class="xs muted mono mt-4">' + esc(k.kunci) + ' · kelas ' + k.kelas + '</div>' +
          (k.ada ? '<div class="stat-foot mt-12"><span>Nilai</span><span class="mono">' + esc(k.samar) + '</span></div>' : '') +
          '<div class="row gap-8 mt-12"><input class="input" name="nilai" type="' + (k.kelas === 'A' ? 'password' : 'text') + '" autocomplete="off" placeholder="' + (k.ada ? 'Isi untuk mengganti' : 'Tempel nilai…') + '"><button class="btn btn-primary">Simpan</button></div>' +
          (k.ada ? '<button type="button" class="link-btn xs mt-8" data-hapus="' + k.kunci + '" style="color:var(--err)">' + ic('trash', 'sm') + ' Hapus</button>' : '') +
          '<p class="xs muted mt-8">' + (k.kunci === 'GOOGLE_CLIENT_ID' ? 'Google Cloud Console → APIs & Services → Credentials → OAuth client ID (Web application). Authorized JavaScript origins: alamat GitHub Pages Anda.' : 'fonnte.com → Device → Token. Gunakan nomor khusus sekolah.') + '</p></form>').join('') + '</div>' +
        '<div class="card mt-24"><h3 class="mb-16">Status rahasia sistem (dibangkitkan otomatis)</h3><div class="grid g-4 small">' + [['SESSION_SECRET', s.sessionSecret], ['Akses darurat', s.darurat], ['Spreadsheet', s.spreadsheet], ['Folder Drive', s.drive]].map(x => '<div class="item"><span class="ic-box sm ' + (x[1] ? '' : 'warn') + '">' + ic(x[1] ? 'check' : 'alert', 'sm') + '</span><div><div class="t">' + x[0] + '</div><div class="s">' + (x[1] ? 'ada' : 'belum') + '</div></div></div>').join('') + '</div>' +
        '<div class="row wrap gap-8 mt-16"><button class="btn btn-outline btn-sm" data-darurat>' + ic('refresh', 'sm') + ' Reset kredensial akses darurat</button></div><p class="xs muted mt-8">Rotasi SESSION_SECRET (mengeluarkan semua pengguna) dilakukan dari editor Apps Script: jalankan fungsi <span class="mono">rotasiSecretSesi</span>.</p></div>';
      isi.querySelectorAll('[data-k]').forEach(f => f.onsubmit = async e => { e.preventDefault(); const v = f.nilai.value.trim(); if (!v) return toast('Kolom kosong — tidak ada perubahan.', 'warn'); const r = await UI.sibuk(f.querySelector('button.btn-primary'), () => API.call('rahasia.simpan', { kunci: f.dataset.k, nilai: v })); f.nilai.value = ''; if (UI.hasil(r)) App.segarkan(); });
      App.klik(isi, {
        '[data-hapus]': async b => { if (await UI.konfirmasi('Hapus <b>' + esc(b.dataset.hapus) + '</b>?', { bahaya: true, ok: 'Hapus' })) { const r = await API.call('rahasia.simpan', { kunci: b.dataset.hapus, nilai: '__HAPUS__' }); if (UI.hasil(r)) App.segarkan(); } },
        '[data-darurat]': async b => { if (!await UI.konfirmasi('Buat kredensial akses darurat baru? Kredensial lama langsung tidak berlaku.', { ok: 'Reset' })) return; const r = await UI.sibuk(b, () => API.call('rahasia.resetDarurat', {})); if (UI.hasil(r)) App.tampilKredensial([{ nama: 'Akses darurat (masuk.html?darurat=1)', jenis: 'Super Admin', username: r.data.username, sandi: r.data.sandi }], 'Kredensial darurat baru'); }
      });
    }, { fresh: true });
  }
  function setAi(isi) {
    isi.innerHTML = '<div class="alert info mb-16">' + ic('sparkles') + '<div><b>AI hanya untuk usulan jadwal</b>Data yang dikirim: nama guru, mapel, kelas, jam, ruang, aturan — tanpa data murid. Hasil AI selalu divalidasi server. Cek kebijakan data penyedia (paket gratis dapat dipakai melatih model).</div></div><div data-ai></div>';
    if (!window.AiSetup) { isi.querySelector('[data-ai]').innerHTML = UI.galat('Komponen AI belum termuat.'); return; }
    AiSetup.pasang(isi.querySelector('[data-ai]'), {
      api: (a, d, o) => API.call(a, d, Object.assign({ fresh: true }, o || {})).then(r => ({ success: r.ok, data: r.data, message: r.message })),
      toast: (m, j) => toast(m, j === 'bad' ? 'err' : j === 'warn' ? 'warn' : 'ok'),
      konfirmasi: (html, op) => UI.konfirmasi(html, { ok: op && op.ok, bahaya: op && op.bahaya }),
      ikon: n => ({ naik: ic('arrowUp', 'sm'), turun: ic('arrowDown', 'sm'), uji: ic('zap', 'sm'), ubah: ic('edit', 'sm'), hapus: ic('trash', 'sm'), tambah: ic('plus', 'sm'), muat: ic('refresh', 'sm'), tautan: ic('external', 'sm'), info: ic('info') })[n],
      saatBerubah: () => API.invalidate('jadwal.')
    });
  }
  function setArsip(isi) {
    App.muat(isi, [['jenjang.list', {}]], ([d]) => {
      const lama = d.ta.filter(t => t.Aktif !== 'YA');
      isi.innerHTML = '<div class="card mb-24"><h3>Penutupan & arsip tahun ajaran</h3><p class="small muted mt-8">Memindahkan baris absensi, percobaan ujian, nilai, riwayat, dan notifikasi tahun lama ke spreadsheet arsip terpisah agar database utama tetap ringan. Baris baru dihapus dari sumber setelah jumlahnya cocok. Rapor & dokumen tetap terverifikasi lewat QR.</p>' +
        '<div class="row wrap gap-8 mt-16"><select class="select" data-ta style="width:auto">' + UI.opsi(lama.map(t => [t.Nama, t.Nama + ' ' + t.Semester]), '', '— Pilih tahun ajaran (non-aktif) —') + '</select><button class="btn btn-outline" data-pindai>' + ic('search', 'sm') + ' Pindai (dry-run)</button><button class="btn btn-accent" data-jalan disabled>' + ic('archive', 'sm') + ' Arsipkan</button></div><div data-hasil class="mt-16"></div></div>' +
        '<div class="card"><h3>Cadangan otomatis</h3><p class="small muted mt-8">Salinan spreadsheet dibuat tiap Minggu 02.00 WIB ke folder "Cadangan" di Google Drive (jumlah dibatasi di Pengaturan Umum). Ekspor tidak memuat Script Properties.</p></div>';
      const ta = () => isi.querySelector('[data-ta]').value;
      App.klik(isi, {
        '[data-pindai]': async b => { if (!ta()) return toast('Pilih tahun ajaran.', 'warn'); const r = await UI.sibuk(b, () => API.call('arsip.pindai', { ta: ta() }, { fresh: true })); if (!r.ok) return toast(r.message, 'err'); isi.querySelector('[data-hasil]').innerHTML = UI.tabel([{ l: 'Sheet', k: 's' }, { l: 'Baris akan diarsipkan', k: 'n' }], Object.keys(r.data.ringkas).map(s => ({ s, n: r.data.ringkas[s] }))); isi.querySelector('[data-jalan]').disabled = false; },
        '[data-jalan]': async b => { if (!await UI.konfirmasi('Arsipkan data <b>' + esc(ta()) + '</b>? Proses ini memindahkan baris ke spreadsheet arsip.', { ok: 'Arsipkan', bahaya: true })) return; const r = await UI.sibuk(b, () => API.call('arsip.jalankan', { ta: ta() })); if (UI.hasil(r) && r.data.arsipUrl) isi.querySelector('[data-hasil]').insertAdjacentHTML('beforeend', '<p class="mt-8"><a href="' + esc(r.data.arsipUrl) + '" target="_blank" rel="noopener">Buka spreadsheet arsip ' + ic('external', 'sm') + '</a></p>'); }
      });
    }, { ttl: 20000 });
  }

  /** Data dummy untuk uji coba (±150 murid, 25 guru) — dapat dihapus bersih sebelum data asli diisi. */
  function setDummy(isi) {
    App.muat(isi, [['dummy.status', {}]], ([s]) => {
      const opsi = [['jadwal', 'Jadwal pelajaran (disusun otomatis)'], ['absensi', 'Absensi 10 hari sekolah terakhir + hari ini'], ['nilai', 'Nilai MI (Tugas, Kuis, PTS)'], ['ppdb', '15 pendaftar PPDB berbagai status'], ['elearning', 'Materi e-learning + 1 kuis aktif (Kelas 5)']];
      isi.innerHTML = '<div class="split"><div class="card"><div class="row gap-12 mb-16"><span class="ic-box">' + ic('database') + '</span><div><h3>Buat data dummy</h3><div class="small muted">±150 murid (PAUD 20 · RA 30 · MI 100), 25 guru, 10 kelas, mapel & penugasan, orang tua + akun portal.</div></div></div>' +
        '<div class="col gap-8">' + opsi.map(o => '<label class="check"><input type="checkbox" data-op="' + o[0] + '" checked> ' + o[1] + '</label>').join('') + '</div>' +
        '<div class="alert info mt-16">' + ic('shieldCheck') + '<div><b>Aman untuk data asli</b>Semua data dummy diberi penanda khusus di ID, NIS berawalan 99, dan nomor PPDB "PPDB-DMY". Nomor WA dummy (08990000…) & email *.test <b>tidak pernah dikirimi WhatsApp/email</b>. Penghitung NIS & nomor pendaftaran asli tidak bergeser.</div></div>' +
        '<button class="btn btn-primary mt-16" data-buat ' + (s.ada ? 'disabled' : '') + ' data-sibuk="Membuat data… (±1 menit)">' + ic('plus', 'sm') + ' Buat data dummy</button>' + (s.ada ? '<p class="small muted mt-8">Data dummy sudah ada — hapus dulu untuk membuat ulang.</p>' : '') + '</div>' +
        '<div class="card"><div class="row between mb-16"><h3>Status</h3>' + (s.ada ? '<span class="badge warn">' + fmt.angka(s.total) + ' baris dummy</span>' : '<span class="badge ok">Bersih — tidak ada data dummy</span>') + '</div>' +
        (s.ada ? UI.tabel([{ l: 'Tabel', k: 't' }, { l: 'Baris dummy', f: r => '<b class="num">' + fmt.angka(r.n) + '</b>' }], Object.keys(s.per).map(t => ({ t, n: s.per[t] }))) +
          '<div class="alert warn mt-16">' + ic('alert') + '<div><b>Hapus sebelum mengisi data asli</b>Ikut terhapus: absensi, nilai, progres, hasil ujian, antrean & kontak yang terbentuk dari data dummy selama uji coba. Data asli dan log audit tidak tersentuh.</div></div><button class="btn btn-accent mt-16" data-hapus>' + ic('trash', 'sm') + ' Hapus semua data dummy</button>' : '<p class="muted small">Gunakan data dummy untuk mencoba semua menu (kanban PPDB, absensi, rekap, jadwal, e-learning, nilai, rapor, laporan) sebelum data sekolah yang sebenarnya diimpor.</p>') + '</div></div>';
      App.klik(isi, {
        '[data-buat]': async b => {
          const op = {}; isi.querySelectorAll('[data-op]').forEach(c => { op[c.dataset.op] = c.checked; });
          const r = await UI.sibuk(b, () => API.call('dummy.buat', op));
          if (!UI.hasil(r)) return;
          API.bersihkan();
          const a = r.data.akunContoh, rk = r.data.ringkas;
          const m = UI.modal({ judul: 'Data dummy siap', ukuran: 'lg', onTutup: () => location.reload(), isi: '<div class="grid g-4 mb-16">' + [['Murid', rk.murid], ['Guru', rk.guru], ['Kelas', rk.kelas], ['Akun portal', rk.akun], ['Slot jadwal', rk.jadwal || 0], ['Absensi', rk.absensi || 0], ['Nilai', rk.nilai || 0], ['Pendaftar', rk.pendaftar || 0]].map(x => '<div class="item"><div><div class="s">' + x[0] + '</div><div class="t num">' + fmt.angka(x[1]) + '</div></div></div>').join('') + '</div>' +
            '<div class="alert warn">' + ic('key') + '<div><b>Sandi SEMUA akun murid & wali dummy (catat — tampil sekali): <span class="mono" style="font-size:16px">' + esc(a.sandi) + '</span></b>Contoh murid: ' + esc(a.murid.nama) + ' · NIS <span class="mono">' + esc(a.murid.nis) + '</span> (' + esc(a.murid.kelas) + ')<br>Contoh wali: ' + esc(a.wali.nama) + ' · WA <span class="mono">' + esc(a.wali.wa) + '</span><br>Guru dummy memakai email <span class="mono">…@guru-dummy.test</span> (tidak bisa login Google — gunakan akun Anda sendiri untuk menguji menu guru).</div></div>',
            kaki: '<button class="btn btn-primary" data-ok>Selesai</button>' });
          m.el.querySelector('[data-ok]').onclick = () => m.tutup();
        },
        '[data-hapus]': async b => {
          const k = await UI.tanya('Ketik HAPUS untuk menghapus ' + fmt.angka(s.total) + ' baris data dummy', { judul: 'Hapus data dummy', ok: 'Hapus permanen', info: 'Tindakan ini tidak dapat dibatalkan. Data asli tidak tersentuh.' });
          if (k === null) return;
          if (k !== 'HAPUS') return toast('Konfirmasi tidak cocok — tidak ada yang dihapus.', 'warn');
          const r = await UI.sibuk(b, () => API.call('dummy.hapus', { konfirmasi: k }));
          if (UI.hasil(r)) { API.bersihkan(); setTimeout(() => location.reload(), 800); }
        }
      });
    }, { fresh: true });
  }

  /* ============================== LOG AUDIT ============================== */
  App.view('audit', {
    judul: 'Log Audit',
    render(el) {
      const F = { q: '', aksi: '', hal: 1 };
      const muat = () => App.muat(el, [['audit.list', F]], ([d]) => {
        el.innerHTML = App.kepala('Log Audit Keamanan', 'Jejak perubahan: siapa, kapan, nilai lama & baru. Nilai rahasia tidak pernah dicatat (otomatis disamarkan).') +
          '<div class="toolbar"><div class="input-group">' + ic('search', 'sm') + '<input class="input" type="search" data-q value="' + esc(F.q) + '" placeholder="Cari pengguna, aksi, objek…"></div><input class="input" data-aksi value="' + esc(F.aksi) + '" placeholder="Aksi (mis. LOGIN_GAGAL)" style="width:200px"></div>' +
          UI.tabel([{ l: 'Waktu', f: r => '<span class="small nowrap">' + fmt.tglJam(r.Waktu) + '</span>' }, { l: 'Oleh', f: r => '<span class="small">' + esc(r.Oleh) + '</span><div class="xs muted">' + esc(r.Role) + '</div>' }, { l: 'Aksi', f: r => '<span class="badge ' + (/GAGAL|DITOLAK|DARURAT|TARIK|BYPASS/.test(r.Aksi) ? 'err' : /HAK|RAHASIA|SAKLAR/.test(r.Aksi) ? 'warn' : '') + '">' + esc(r.Aksi) + '</span>' }, { l: 'Objek', f: r => '<span class="small mono">' + esc(r.Objek) + '</span>' }, { l: 'Lama → Baru', f: r => '<span class="small">' + (r.Lama ? '<span class="text-err">' + esc(r.Lama) + '</span> → ' : '') + esc(r.Baru) + '</span>' }], d.rows) + UI.pager(d.total, d.hal, d.per, 'audit');
        const q = el.querySelector('[data-q]'), a = el.querySelector('[data-aksi]');
        q.addEventListener('change', () => { F.q = q.value; F.hal = 1; muat(); }); a.addEventListener('change', () => { F.aksi = a.value.trim().toUpperCase(); F.hal = 1; muat(); });
        App.klik(el, { '[data-hal]': b => { F.hal = Number(b.dataset.hal); muat(); } });
      }, { ttl: 10000 });
      muat();
    }
  });

  /* ============================== PROFIL ============================== */
  App.view('profil', {
    judul: 'Profil Saya',
    render(el) {
      App.muat(el, [['profil.get', {}]], ([u]) => {
        const b = App.boot.me, peg = b.jenis === 'PEGAWAI';
        el.innerHTML = App.kepala('Profil Saya') + '<div class="split"><div class="card"><div class="row gap-16 mb-24"><span class="avatar" style="width:64px;height:64px;font-size:20px">' + UI.inisial(b.nama) + '</span><div><h2 style="font-size:24px">' + esc(b.nama) + '</h2><div class="muted">' + esc(b.email || b.username) + '</div><div class="mt-8">' + b.roleLabel.map(r => '<span class="badge green">' + esc(r) + '</span>').join(' ') + '</div></div></div>' +
          (peg && !b.darurat ? '<form data-f class="col gap-16"><div class="field"><label>WhatsApp (untuk pengingat jadwal)</label><input class="input" name="NoWA" type="tel" value="' + esc(u.NoWA || '') + '"></div><label class="check"><input type="checkbox" name="PengingatAktif"' + (u.PengingatAktif !== 'TIDAK' ? ' checked' : '') + '><span><b>Terima pengingat jadwal mengajar tiap pagi</b><br><span class="xs muted">Dikirim lewat WhatsApp bila kanal yayasan aktif.</span></span></label><div><button class="btn btn-primary">' + ic('save', 'sm') + ' Simpan</button></div></form>'
            : peg ? '<div class="alert warn">' + ic('shield') + '<div><b>Sesi akses darurat</b>Segera daftarkan akun Google Super Admin dan isi Google Client ID, lalu gunakan login Google.</div></div>'
              : '<div class="list"><div class="item"><span class="ic-box sm">' + ic('user', 'sm') + '</span><div><div class="s">Nama pengguna</div><div class="t mono">' + esc(u.Username) + '</div></div></div>' + (u.NoWA ? '<div class="item"><span class="ic-box sm">' + ic('wa', 'sm') + '</span><div><div class="s">WhatsApp</div><div class="t">' + esc(u.NoWA) + '</div></div></div>' : '') + '</div><a class="btn btn-primary mt-16" href="masuk.html?ganti=1">' + ic('key', 'sm') + ' Ganti kata sandi</a>') + '</div>' +
          '<div class="card"><h3>Keamanan</h3><p class="small muted mt-8 mb-16">Sesi berlaku 12 jam. Jika perangkat hilang atau dipakai bergantian, keluarkan akun dari semua perangkat.</p><button class="btn btn-outline btn-block" data-semua>' + ic('logout', 'sm') + ' Keluar dari semua perangkat</button><button class="btn btn-ghost btn-block mt-8" data-keluar>Keluar dari perangkat ini</button></div></div>';
        const f = el.querySelector('[data-f]');
        if (f) f.onsubmit = async e => { e.preventDefault(); const x = UI.dataForm(f); UI.hasil(await UI.sibuk(f.querySelector('button'), () => API.call('profil.simpan', x, { invalidate: ['profil.', 'boot'] }))); };
        App.klik(el, { '[data-semua]': async () => { if (await UI.konfirmasi('Keluar dari semua perangkat, termasuk perangkat ini?')) { await API.call('auth.keluarSemua', {}); App.keluar(true); } } });
      }, { ttl: 30000 });
    }
  });
})();
