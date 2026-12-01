/* =====================================================================
   app.js — Kerangka SPA dashboard: boot (satu panggilan), router hash, sidebar & navigasi bawah,
   header (cari, jam server, lencana), prefetch saat hover/idle, polling adaptif, sesi.
   Modul tampilan mendaftar lewat App.view(id, { judul, menu, prefetch(), render(el, params, q) }).
   ===================================================================== */
(function (G) {
  'use strict';
  const { ic, esc, $, $$, toast } = UI;
  const MENU = {
    beranda: ['Beranda', 'home', ''], ppdb: ['PPDB', 'kanban', 'Layanan'], murid: ['Data Murid', 'users', 'Akademik'], akademik: ['Kelas & Mapel', 'school', 'Akademik'],
    impor: ['Impor Data', 'upload', 'Akademik'], kartu: ['Kartu Siswa', 'idCard', 'Akademik'], absensi: ['Absensi QR & Rekap', 'scan', 'Kegiatan'], kehadiran: ['Kehadiran', 'checkCircle', 'Kegiatan'],
    jadwal: ['Jadwal', 'calendar', 'Kegiatan'], elearning: ['E-Learning', 'book', 'Belajar'], ujian: ['Ujian & Kuis', 'clipboard', 'Belajar'], nilai: ['Nilai', 'award', 'Belajar'], rapor: ['Rapor', 'star', 'Belajar'],
    dokumen: ['Dokumen & Surat', 'file', 'Administrasi'], notifikasi: ['Notifikasi', 'mail', 'Administrasi'], crm: ['CRM Kontak', 'phone', 'Administrasi'], laporan: ['Laporan', 'chart', 'Administrasi'],
    konten: ['Konten Situs', 'news', 'Administrasi'], pengguna: ['Pengguna & Hak', 'shield', 'Sistem'], pengaturan: ['Pengaturan', 'sliders', 'Sistem'], audit: ['Log Audit', 'history', 'Sistem'], profil: ['Profil Saya', 'user', 'Sistem']
  };
  const VIEWS = {};
  const App = { boot: null, MENU, VIEWS, _rid: 0, offset: 0 };
  G.App = App;

  App.view = (id, def) => { VIEWS[id] = def; };
  App.punya = (m, a) => { const h = ((App.boot || {}).hak || {})[m] || ''; if (!h) return false; if (h.indexOf('K') > -1) return true; if (!a || a === 'L') return true; return h.indexOf(a) > -1; };
  App.peran = (...r) => ((App.boot || {}).me || { roles: [] }).roles.some(x => r.indexOf(x) > -1);
  App.admin = () => App.peran('SUPER_ADMIN', 'ADMIN_TU');
  App.pegawai = () => App.boot && App.boot.me.jenis === 'PEGAWAI';
  App.kelas = id => (App.boot.kelas || []).find(k => k.id === id) || { id, nama: id || '-', jenjang: '' };
  App.go = h => { if (location.hash === h) App.render(); else location.hash = h; };
  App.kini = () => new Date(Date.now() + App.offset);
  App.hariIni = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(App.kini());

  /**
   * Muat data dengan stale-while-revalidate. gambar(dataArr, dariCache) dipanggil seketika dari cache (bila ada),
   * lalu lagi saat data server berbeda. Skeleton hanya bila belum ada cache sama sekali.
   */
  App.muat = function (el, calls, gambar, op) {
    op = op || {};
    const id = App._rid, hasil = calls.map(c => API.peek(c[0], c[1])), semua = hasil.every(x => x !== undefined);
    let terakhir = null;
    const tampil = dc => { if (id !== App._rid) return; const s = JSON.stringify(hasil); if (s === terakhir) return; terakhir = s; try { gambar(hasil.slice(), dc); } catch (e) { console.error(e); el.innerHTML = UI.galat('Terjadi kesalahan tampilan: ' + e.message); } };
    if (semua && !op.fresh) tampil(true); else if (!op.diam) el.innerHTML = op.skeleton || UI.skeleton(5);
    if (semua && !op.fresh && calls.every(c => API.umur(c[0], c[1]) < (op.ttl || 30000))) return Promise.resolve(hasil);
    return Promise.all(calls.map(c => API.call(c[0], c[1], { fresh: true }))).then(rs => {
      if (id !== App._rid) return null;
      const gagal = rs.find(r => !r.ok);
      if (gagal) {
        if (gagal.data && gagal.data.kode === 'SESI_HABIS') return null;
        if (!semua || op.fresh) { el.innerHTML = UI.galat(gagal.message, true); const u = el.querySelector('[data-ulang]'); if (u) u.onclick = () => App.muat(el, calls, gambar, Object.assign({}, op, { fresh: true })); }
        else toast(gagal.message, 'err');
        return null;
      }
      rs.forEach((r, i) => { hasil[i] = r.data; });
      tampil(false);
      return hasil;
    });
  };
  /** Kepala halaman standar. */
  App.kepala = (judul, sub, aksi, crumb) => '<div class="page-head"><div>' + (crumb ? '<div class="crumb">' + crumb + '</div>' : '') + '<h1>' + esc(judul) + '</h1>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div>' + (aksi ? '<div class="row wrap gap-8">' + aksi + '</div>' : '') + '</div>';

  /* ============================ BOOT ============================ */
  App.mulai = async function () {
    if (!API.konfigValid()) { $('#bootLayar').innerHTML = '<div class="card" style="max-width:480px;margin:16px"><h3>Konfigurasi belum lengkap</h3><p class="muted mt-8">Isi URL /exec Apps Script di <span class="mono">js/config.js</span>.</p></div>'; return; }
    if (!API.token()) { location.replace('masuk.html?lanjut=' + encodeURIComponent(location.hash.slice(1))); return; }
    API.onSesiHabis = () => { toast('Sesi berakhir. Silakan masuk kembali.', 'warn'); setTimeout(() => App.keluar(true), 1200); };
    API.onWajibGanti = () => location.replace('masuk.html?ganti=1');
    const awal = API.peek('boot', {});
    if (awal) pasangBoot(awal);
    const r = await API.call('boot', {}, { fresh: true });
    if (!r.ok) {
      if (r.data && (r.data.kode === 'SESI_HABIS' || r.data.kode === 'WAJIB_GANTI')) return;
      if (!awal) { $('#bootLayar').innerHTML = '<div style="max-width:440px;margin:16px">' + UI.galat(r.message, true) + '</div>'; const u = $('#bootLayar [data-ulang]'); if (u) u.onclick = () => location.reload(); }
      return;
    }
    if (!awal || JSON.stringify(awal.menu) !== JSON.stringify(r.data.menu) || JSON.stringify(awal.me) !== JSON.stringify(r.data.me)) pasangBoot(r.data);
    else { App.boot = r.data; perbaruiLencana(); }
    if (r.data.me.wajibGanti) { location.replace('masuk.html?ganti=1'); return; }
    jadwalkanPolling();
    (G.requestIdleCallback || (f => setTimeout(f, 1500)))(() => r.data.menu.slice(0, 5).forEach(id => { const v = VIEWS[id]; if (v && v.prefetch) API.prefetch(v.prefetch()); }));
  };
  function pasangBoot(b) {
    App.boot = b;
    API.setBaca(b.baca);
    App.offset = new Date(b.server.waktu).getTime() - Date.now();
    $('#bootLayar').hidden = true; $('#app').hidden = false;
    $('#sideLogo').innerHTML = ic('grad', 'lg');
    $('#sideNama').textContent = b.pengaturan.NAMA_SINGKAT ? 'Al-Muhtarom' : 'Yayasan';
    $('#sideSub').textContent = b.me.jenis === 'PEGAWAI' ? (App.admin() ? 'PANEL ADMINISTRASI' : 'PORTAL AKADEMIK') : (b.me.jenis === 'WALI' ? 'PORTAL WALI MURID' : 'PORTAL SANTRI');
    $('#sideRole').innerHTML = '<span>Peran aktif</span><b>' + esc(b.me.roleLabel.join(' & ')) + '</b>';
    $('#taChip').textContent = b.ta.nama ? b.ta.nama + ' ' + b.ta.semester : '-';
    $('#avatar').textContent = UI.inisial(b.me.nama);
    $('#akunNama').textContent = b.me.nama;
    $('#akunRole').textContent = b.me.roleLabel.join(' · ') + (b.anak.length && b.me.jenis === 'WALI' ? ' · ' + b.anak.length + ' anak' : '');
    $('#menuBtn').innerHTML = ic('menu'); $('#bellBtn').innerHTML = ic('bell') + '<span class="dot" hidden></span>'; $('#cariIc').innerHTML = ic('search', 'sm');
    $('#cariWrap').hidden = !App.punya('murid') || b.me.jenis !== 'PEGAWAI';
    gambarNav();
    if (!App._router) { App._router = true; G.addEventListener('hashchange', App.render); }
    App.render();
    perbaruiLencana();
  }
  function gambarNav() {
    const b = App.boot; let grup = null, h = '';
    b.menu.filter(id => MENU[id] && id !== 'profil').forEach(id => {
      const m = MENU[id];
      if (m[2] !== grup) { grup = m[2]; if (grup) h += '<div class="nav-grup">' + esc(grup) + '</div>'; }
      h += '<a href="#/' + id + '" data-nav="' + id + '">' + ic(m[1]) + '<span>' + esc(m[0]) + '</span><span class="count" data-lenc="' + id + '" hidden></span></a>';
    });
    $('#nav').innerHTML = h + '<div class="nav-grup">Akun</div><a href="#/profil" data-nav="profil">' + ic('user') + '<span>Profil Saya</span></a><a href="#" data-keluar>' + ic('logout') + '<span>Keluar</span></a>';
    const utama = b.menu.filter(id => MENU[id] && id !== 'profil').slice(0, 4);
    $('#bawah').innerHTML = utama.map(id => '<a href="#/' + id + '" data-nav="' + id + '">' + ic(MENU[id][1]) + '<span>' + esc(MENU[id][0].split(' ')[0]) + '</span></a>').join('') + '<a href="#" data-bukamenu>' + ic('menu') + '<span>Menu</span></a>';
  }
  function perbaruiLencana() {
    const l = (App.boot && App.boot.lencana) || {}; let ada = false;
    $$('[data-lenc]').forEach(e => { const n = l[e.dataset.lenc]; e.hidden = !n; e.textContent = n || ''; if (n) ada = true; });
    const dot = $('#bellBtn .dot'); if (dot) dot.hidden = !ada;
  }

  /* ============================ ROUTER ============================ */
  function parseHash() {
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, '')), [p, qs] = h.split('?'), seg = p.split('/').filter(Boolean), q = {};
    new URLSearchParams(qs || '').forEach((v, k) => { q[k] = v; });
    return { id: seg[0] || 'beranda', params: seg.slice(1), q };
  }
  App.render = function () {
    if (!App.boot) return;
    const r = parseHash();
    let id = r.id, v = VIEWS[id];
    const induk = v && v.menu ? v.menu : id;
    if (!v || (App.boot.menu.indexOf(induk) < 0 && induk !== 'profil')) { if (id !== 'beranda') toast('Menu tidak tersedia untuk akun Anda.', 'warn'); id = 'beranda'; v = VIEWS.beranda; }
    App._rid++;
    App.rute = { id, params: r.params, q: r.q };
    $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === (v.menu || id)));
    document.title = (v.judul || (MENU[id] || ['Dashboard'])[0]) + ' — Al-Muhtarom';
    tutupSide();
    const lama = $('#konten'), el = lama.cloneNode(false); // elemen baru per rute → tidak ada event listener tertinggal
    lama.replaceWith(el);
    try { v.render(el, r.params, r.q); } catch (e) { console.error(e); el.innerHTML = UI.galat('Halaman gagal ditampilkan: ' + e.message); }
    G.scrollTo({ top: 0 });
  };
  App.segarkan = () => App.render();

  /* ============================ HEADER & INTERAKSI ============================ */
  const bukaSide = () => { $('#side').classList.add('buka'); if (!$('.scrim')) { const s = document.createElement('div'); s.className = 'scrim'; s.onclick = tutupSide; document.body.appendChild(s); } };
  function tutupSide() { $('#side').classList.remove('buka'); const s = $('.scrim'); if (s) s.remove(); }
  document.addEventListener('click', e => {
    if (e.target.closest('#menuBtn') || e.target.closest('[data-bukamenu]')) { e.preventDefault(); bukaSide(); return; }
    if (e.target.closest('[data-keluar]')) { e.preventDefault(); App.keluar(); return; }
    if (e.target.closest('#akunBtn')) { e.preventDefault(); menuAkun(); return; }
    if (e.target.closest('#bellBtn')) { e.preventDefault(); menuLonceng(); return; }
    const pop = $('.menu-pop'); if (pop && !e.target.closest('.menu-pop')) pop.remove();
  });
  document.addEventListener('mouseover', e => {
    const a = e.target.closest('[data-nav]'); if (!a || a._pf) return; a._pf = 1;
    const v = VIEWS[a.dataset.nav]; if (v && v.prefetch) API.prefetch(v.prefetch());
  });
  function menuAkun() {
    if ($('.menu-pop')) { $('.menu-pop').remove(); return; }
    const b = App.boot, d = document.createElement('div');
    d.className = 'menu-pop'; d.setAttribute('role', 'menu');
    d.innerHTML = '<div style="padding:10px 12px 12px;border-bottom:1px solid var(--border-2);margin-bottom:6px"><b>' + esc(b.me.nama) + '</b><div class="muted xs">' + esc(b.me.email || b.me.username || '') + '</div></div>' +
      '<a href="#/profil">' + ic('user', 'sm') + ' Profil saya</a>' + (b.me.jenis !== 'PEGAWAI' ? '<a href="masuk.html?ganti=1">' + ic('key', 'sm') + ' Ganti kata sandi</a>' : '') +
      '<a href="index.html" target="_blank" rel="noopener">' + ic('external', 'sm') + ' Lihat situs publik</a>' +
      '<button data-semua>' + ic('shield', 'sm') + ' Keluar dari semua perangkat</button><button data-keluar style="color:var(--accent)">' + ic('logout', 'sm') + ' Keluar</button>';
    document.querySelector('.head').appendChild(d);
    d.querySelector('[data-semua]').onclick = async () => { if (await UI.konfirmasi('Keluarkan akun ini dari <b>semua perangkat</b>, termasuk perangkat ini?')) { await API.call('auth.keluarSemua', {}); App.keluar(true); } };
  }
  function menuLonceng() {
    if ($('.menu-pop')) { $('.menu-pop').remove(); return; }
    const l = App.boot.lencana || {}, d = document.createElement('div'), it = [];
    if (l.ppdb) it.push('<a href="#/ppdb">' + ic('kanban', 'sm') + ' <span class="grow">Pendaftar PPDB perlu diproses</span><span class="count">' + l.ppdb + '</span></a>');
    if (l.dokumen) it.push('<a href="#/dokumen">' + ic('pen', 'sm') + ' <span class="grow">Dokumen menunggu tanda tangan</span><span class="count">' + l.dokumen + '</span></a>');
    d.className = 'menu-pop'; d.style.right = '120px';
    d.innerHTML = '<div class="semi small" style="padding:8px 12px">Pemberitahuan</div>' + (it.join('') || '<p class="muted small" style="padding:8px 12px 12px">Tidak ada pemberitahuan baru.</p>');
    document.querySelector('.head').appendChild(d);
  }
  $('#cari') && $('#cari').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.value.trim()) App.go('#/murid?q=' + encodeURIComponent(e.target.value.trim())); });

  App.keluar = function (diam) {
    if (!diam) API.call('auth.keluar', {});
    API.hapusToken(); API.bersihkan();
    ['amt_qr_kelas', 'amt_absen_antre', 'amt_baca'].forEach(k => localStorage.removeItem(k)); // data murid di perangkat dibersihkan saat keluar
    location.replace('masuk.html');
  };

  /* ===================== JAM SERVER & POLLING ADAPTIF ===================== */
  const fJam = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' });
  const fTgl = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
  setInterval(() => { const j = $('#jam'); if (j && App.boot) j.innerHTML = ic('clock', 'sm') + fTgl.format(App.kini()) + ' · ' + fJam.format(App.kini()).replace(':', '.') + ' WIB'; }, 1000);
  let aktifTerakhir = Date.now(), tPoll = null;
  ['mousemove', 'keydown', 'touchstart', 'scroll'].forEach(ev => document.addEventListener(ev, () => { aktifTerakhir = Date.now(); }, { passive: true }));
  function jadwalkanPolling() {
    clearTimeout(tPoll);
    const diam = Date.now() - aktifTerakhir > 120000;
    tPoll = setTimeout(async () => {
      if (document.visibilityState === 'visible' && Date.now() - aktifTerakhir < 600000) {
        const r = await API.call('boot', {}, { fresh: true });
        if (r.ok) { App.boot.lencana = r.data.lencana; perbaruiLencana(); }
      }
      jadwalkanPolling();
    }, diam ? 120000 : 60000);
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && App.boot) jadwalkanPolling(); });
  G.addEventListener('online', () => { const b = $('.offline-bar'); if (b) b.remove(); toast('Koneksi kembali.', 'ok'); });
  G.addEventListener('offline', () => { if (!$('.offline-bar')) document.body.insertAdjacentHTML('afterbegin', '<div class="offline-bar">Anda sedang offline — data tersimpan di perangkat akan disinkronkan saat sinyal kembali.</div>'); });

  /* ===================== PEMBANTU UMUM MODUL ===================== */
  App.pilihKelas = (pilih, opsi) => UI.opsi((App.boot.kelas || []).filter(k => !opsi || !opsi.jenjang || k.jenjang === opsi.jenjang).map(k => [k.id, k.nama + (k.jenjang ? ' · ' + k.jenjang : '')]), pilih, opsi && opsi.kosong !== undefined ? opsi.kosong : undefined);
  App.pilihJenjang = (pilih, kosong) => UI.opsi((App.boot.jenjang || []).map(j => [j.kode, j.nama]), pilih, kosong);
  /** Delegasi klik sederhana: peta { 'selector': fn(el, e) }. */
  App.klik = (el, peta) => {
    el._peta = peta; // panggilan ulang hanya mengganti peta (tidak menumpuk listener)
    if (el._klik) return;
    el._klik = true;
    el.addEventListener('click', e => { const p = el._peta; for (const s in p) { const t = e.target.closest(s); if (t && el.contains(t)) { p[s](t, e); return; } } });
  };

  /**
   * Pembangun formulir: fields [{ name, label, type(text|email|tel|number|date|time|select|textarea|checkbox|password|hidden|html), options, required, full, hint, attr }]
   */
  App.formHtml = (fields, data, kolom) => '<div class="form-grid ' + (kolom || 'two') + '">' + fields.map(f => {
    const v = data && data[f.name] != null ? data[f.name] : (f.value != null ? f.value : ''), req = f.required ? ' required' : '', at = (f.attr || '') + req;
    if (f.type === 'hidden') return '<input type="hidden" name="' + f.name + '" value="' + esc(v) + '">';
    if (f.type === 'html') return '<div class="' + (f.full ? 'full' : '') + '">' + f.html + '</div>';
    if (f.type === 'checkbox') return '<label class="check ' + (f.full ? 'full' : '') + '"><input type="checkbox" name="' + f.name + '"' + (v === true || /^(ya|true|1|aktif)$/i.test(v) ? ' checked' : '') + ' ' + at + '><span>' + esc(f.label) + (f.hint ? '<br><span class="xs muted">' + esc(f.hint) + '</span>' : '') + '</span></label>';
    let input;
    if (f.type === 'select') input = '<select class="select" name="' + f.name + '" ' + at + '>' + UI.opsi(f.options || [], v, f.kosong) + '</select>';
    else if (f.type === 'textarea') input = '<textarea class="textarea" name="' + f.name + '" rows="' + (f.rows || 4) + '" ' + at + '>' + esc(v) + '</textarea>';
    else input = '<input class="input" name="' + f.name + '" type="' + (f.type || 'text') + '" value="' + esc(v) + '" ' + (f.placeholder ? 'placeholder="' + esc(f.placeholder) + '" ' : '') + at + '>';
    return '<div class="field ' + (f.full ? 'full' : '') + '"><label>' + esc(f.label) + (f.required ? ' <span class="text-accent">*</span>' : '') + '</label>' + input + (f.hint ? '<span class="hint">' + esc(f.hint) + '</span>' : '') + '</div>';
  }).join('') + '</div>';
  /** Modal berisi formulir; simpan(data) → Promise<respons>. Tutup otomatis bila ok. */
  App.formModal = ({ judul, fields, data, simpan, ok, ukuran, info, kolom, setelah }) => {
    const m = UI.modal({ judul, ukuran: ukuran || '', isi: (info ? '<div class="alert info mb-16">' + ic('info') + '<div>' + info + '</div></div>' : '') + '<form novalidate>' + App.formHtml(fields, data, kolom) + '<button hidden></button></form>',
      kaki: '<button class="btn btn-outline" data-batal>Batal</button><button class="btn btn-primary" data-simpan data-sibuk="Menyimpan…">' + ic('save', 'sm') + ' ' + esc(ok || 'Simpan') + '</button>' });
    const f = m.el.querySelector('form');
    const kirim = async () => { if (!UI.validasi(f)) return; const r = await UI.sibuk(m.el.querySelector('[data-simpan]'), () => simpan(UI.dataForm(f), m)); if (r === false) return; if (r && UI.hasil(r)) { m.tutup(); if (setelah) setelah(r); } };
    m.el.querySelector('[data-batal]').onclick = () => m.tutup();
    m.el.querySelector('[data-simpan]').onclick = kirim;
    f.onsubmit = e => { e.preventDefault(); kirim(); };
    return m;
  };
  /** Tampilkan kredensial akun baru SEKALI (bisa disalin / dicetak). */
  App.tampilKredensial = (akun, judul) => {
    if (!akun || !akun.length) return;
    const teks = akun.map(a => (a.nama ? a.nama + ' — ' : '') + a.jenis + ': ' + a.username + ' / ' + a.sandi).join('\n');
    const m = UI.modal({ judul: judul || 'Akun baru dibuat', ukuran: 'lg', isi: '<div class="alert warn mb-16">' + ic('alert') + '<div><b>Catat sekarang — sandi hanya ditampilkan sekali.</b>Sandi awal wajib diganti saat masuk pertama. Bila WhatsApp aktif, sandi juga dikirim ke nomor orang tua.</div></div>' +
      UI.tabel([{ l: 'Nama', f: a => esc(a.nama || '-') }, { l: 'Jenis', k: 'jenis' }, { l: 'Pengguna', f: a => '<span class="mono">' + esc(a.username) + '</span>' }, { l: 'Sandi awal', f: a => '<span class="mono semi">' + esc(a.sandi) + '</span>' }], akun),
      kaki: '<button class="btn btn-outline" data-salin>' + ic('copy', 'sm') + ' Salin</button><button class="btn btn-outline" data-cetak>' + ic('printer', 'sm') + ' Cetak</button><button class="btn btn-primary" data-ok>Sudah saya catat</button>' });
    m.el.querySelector('[data-salin]').onclick = () => navigator.clipboard.writeText(teks).then(() => toast('Disalin ke papan klip.', 'ok'));
    m.el.querySelector('[data-cetak]').onclick = () => { const w = open('', '_blank'); w.document.write('<pre style="font:14px monospace">' + esc(teks) + '</pre>'); w.print(); };
    m.el.querySelector('[data-ok]').onclick = () => m.tutup();
  };
})(window);
