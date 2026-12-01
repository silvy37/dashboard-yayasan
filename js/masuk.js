/* masuk.js — Halaman login tersembunyi: Google (pegawai), NIS (murid), WA (wali), OTP lupa sandi,
   ganti sandi awal, dan akses darurat (?darurat=1, tidak ditautkan di mana pun). */
(function () {
  'use strict';
  const { ic, esc, $, toast, sibuk } = UI;
  const kotak = $('#kotak');
  $('#thn').textContent = new Date().getFullYear();
  $('#logoSide').innerHTML = ic('grad', 'lg'); $('#logoBoot').innerHTML = ic('grad', 'xl');
  const qs = new URLSearchParams(location.search);
  let tab = qs.get('tab') || 'pegawai', clientId = '';

  if (!API.konfigValid()) {
    kotak.innerHTML = '<div class="card"><div class="ic-box warn mb-16">' + ic('alert', 'lg') + '</div><h2 style="font-size:24px">Konfigurasi belum lengkap</h2><p class="muted mt-8">Isi URL Web App Apps Script (berakhiran <span class="mono">/exec</span>) di berkas <span class="mono">js/config.js</span>, lalu unggah ulang ke GitHub.</p></div>';
    return;
  }
  API.ping(); // pemanasan server saat pengguna masih mengisi form
  if (API.token() && !qs.get('ganti')) { location.replace('app.html' + (qs.get('lanjut') ? '#' + qs.get('lanjut') : '')); return; }

  const kepala = (judul, sub) => '<a href="index.html" class="link-btn mb-24" style="margin-bottom:24px">' + ic('arrowL', 'sm') + ' Kembali ke situs</a><h1>' + judul + '</h1><p class="muted mt-8 mb-24">' + sub + '</p>';
  const mataSandi = () => '<button type="button" class="btn btn-ghost btn-icon btn-sm" data-mata aria-label="Tampilkan sandi" style="position:absolute;right:4px;top:50%;transform:translateY(-50%)">' + ic('eye', 'sm') + '</button>';
  const kolomSandi = (name, label, ac) => '<div class="field"><label for="f-' + name + '">' + label + '</label><div style="position:relative"><input class="input" id="f-' + name + '" name="' + name + '" type="password" required autocomplete="' + (ac || 'current-password') + '" style="padding-right:48px">' + mataSandi() + '</div></div>';

  function sukses(r) {
    API.setToken(r.data.token, r.data.exp);
    API.bersihkan();
    if (r.data.wajibGanti) { formGanti(); return; }
    location.replace('app.html' + (qs.get('lanjut') ? '#' + qs.get('lanjut') : ''));
  }

  function render() {
    if (qs.get('darurat') === '1') return formDarurat();
    if (qs.get('ganti') === '1' && API.token()) return formGanti();
    const tabs = [['pegawai', 'Pegawai', 'shieldCheck'], ['murid', 'Murid', 'grad'], ['wali', 'Wali Murid', 'users'], ['ppdb', 'Cek PPDB', 'search']];
    kotak.innerHTML = kepala('Masuk ke Portal', 'Pilih jenis akun Anda, atau cek status pendaftaran PPDB.') +
      '<div class="seg mb-24" role="tablist" style="display:flex">' + tabs.map(t => '<button role="tab" class="grow ' + (tab === t[0] ? 'on' : '') + '" data-tab="' + t[0] + '">' + ic(t[2], 'sm') + ' ' + t[1] + '</button>').join('') + '</div><div id="isiTab"></div>';
    kotak.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); });
    if (tab === 'pegawai') tabPegawai(); else if (tab === 'ppdb') tabCekPpdb(); else tabSandi(tab);
  }

  /** Cek status PPDB tanpa akun: nomor pendaftaran + tanggal lahir anak (data salah ditolak tanpa membocorkan apa pun). */
  function tabCekPpdb() {
    const el = $('#isiTab');
    el.innerHTML = '<form class="card col gap-16" id="fp" novalidate><p class="muted small">Untuk orang tua yang sudah mendaftar PPDB online dan belum memiliki akun portal.</p>' +
      '<div class="field"><label for="f-nd">Nomor pendaftaran</label><input class="input mono" id="f-nd" name="noDaftar" required placeholder="PPDB-2027-0001" autocomplete="off" style="text-transform:uppercase"></div>' +
      '<div class="field"><label for="f-tl">Tanggal lahir anak</label><input class="input" id="f-tl" name="tglLahir" type="date" required></div>' +
      '<button class="btn btn-primary btn-block btn-lg" data-sibuk="Memeriksa…">' + ic('search', 'sm') + ' Cek status pendaftaran</button></form><div id="hasilPpdb" class="mt-16"></div>' +
      '<p class="small muted center mt-16">Belum mendaftar? <a href="index.html#/daftar">Daftar PPDB online</a></p>';
    const f = $('#fp');
    f.onsubmit = async e => {
      e.preventDefault(); if (!UI.validasi(f)) return;
      const r = await sibuk(e.submitter, () => API.get('publik.cekStatusPpdb', { noDaftar: f.noDaftar.value.trim().toUpperCase(), tglLahir: f.tglLahir.value }, 1));
      const box = $('#hasilPpdb');
      if (!r.ok) { box.innerHTML = '<div class="alert err">' + ic('xCircle') + '<div>' + esc(r.message) + '</div></div>'; return; }
      const d = r.data, L = ['Masuk', 'Verifikasi', 'Diterima'], neg = ['PERBAIKAN', 'DITOLAK', 'TUNGGU'].indexOf(d.status) > -1;
      box.innerHTML = '<div class="card"><div class="row between wrap gap-8"><div><div class="xs muted mono">' + esc(d.noDaftar) + '</div><h3>' + esc(d.nama) + '</h3><div class="small muted">' + esc(d.jenjang) + ' · Tahun ajaran ' + esc(d.ta) + '</div></div>' + UI.badge(d.status) + '</div>' +
        (neg ? '' : '<div class="stepper mt-16" style="margin-bottom:0">' + L.map((l, i) => (i ? '<span class="gar" style="' + (i <= d.langkah ? 'background:var(--primary)' : '') + '"></span>' : '') + '<span class="st ' + (i === d.langkah ? 'on' : i < d.langkah ? 'done' : '') + '"><span class="n">' + (i < d.langkah ? ic('check', 'sm') : i + 1) + '</span>' + l + '</span>').join('') + '</div>') +
        (d.catatan ? '<div class="alert ' + (d.status === 'DITOLAK' ? 'err' : 'warn') + ' mt-16">' + ic('info') + '<div><b>Catatan dari sekolah</b>' + esc(d.catatan) + '</div></div>' : '') +
        (d.status === 'TUNGGU' ? '<div class="alert info mt-16">' + ic('info') + '<div>Kuota penuh — ananda berada di daftar tunggu.</div></div>' : '') +
        (d.status === 'DITERIMA' ? '<div class="alert ok mt-16">' + ic('checkCircle') + '<div><b>Selamat, ananda diterima!</b>Akun wali murid memakai nomor WhatsApp yang didaftarkan; sandi awal dikirim lewat email/WhatsApp atau minta ke admin sekolah.</div></div><button class="btn btn-primary btn-block mt-16" data-ke-wali>' + ic('login', 'sm') + ' Masuk sebagai wali murid</button>' : '') +
        '<p class="xs muted mt-16">Terakhir diperbarui ' + UI.fmt.tglJam(d.diperbarui) + '</p></div>';
      const b = box.querySelector('[data-ke-wali]'); if (b) b.onclick = () => { tab = 'wali'; render(); };
    };
  }

  async function tabPegawai() {
    const el = $('#isiTab');
    el.innerHTML = '<div class="card"><p class="muted small mb-16">Guru, wali kelas, Admin TU, dan Super Admin masuk memakai akun Google yang terdaftar di yayasan.</p><div id="gbtn" style="min-height:44px">' + UI.skeleton(1).replace('class="card"', 'class=""') + '</div><div id="gdev"></div></div>' +
      '<p class="muted xs mt-16 center">' + ic('lock', 'sm') + ' Email yang belum didaftarkan admin akan ditolak.</p>';
    if (API.lokal()) {
      $('#gbtn').innerHTML = '';
      $('#gdev').innerHTML = '<div class="alert info mb-16">' + ic('info') + '<div><b>Mode uji lokal (emulator)</b>Login Google disimulasikan. Pilih/ketik email pegawai demo.</div></div>' +
        '<form id="fdev" class="col"><div class="field"><label>Email Google (simulasi)</label><input class="input" name="email" list="dl" value="admin@contoh.sch.id" required></div>' +
        '<datalist id="dl"><option value="admin@contoh.sch.id"><option value="tu@contoh.sch.id"><option value="imron@contoh.sch.id"><option value="halimah@contoh.sch.id"></datalist>' +
        '<button class="btn btn-primary btn-block">' + ic('login', 'sm') + ' Masuk dengan Google (simulasi)</button></form>';
      $('#fdev').onsubmit = async e => {
        e.preventDefault();
        const r = await sibuk(e.submitter, () => API.call('auth.loginGoogle', { credential: 'dev:' + e.target.email.value.trim() }));
        if (r.ok) sukses(r); else toast(r.message, 'err');
      };
      return;
    }
    const cfg = await API.call('auth.config', {});
    clientId = cfg.ok ? cfg.data.clientId : '';
    if (!clientId) { $('#gbtn').innerHTML = '<div class="alert warn">' + ic('alert') + '<div><b>Login Google belum dikonfigurasi</b>Super Admin perlu mengisi Google OAuth Client ID di Pengaturan → Kunci Layanan.</div></div>'; return; }
    const pasang = () => {
      google.accounts.id.initialize({ client_id: clientId, callback: async resp => {
        $('#gbtn').insertAdjacentHTML('afterend', '<p class="muted small mt-8" id="gproses">Memverifikasi akun…</p>');
        const r = await API.call('auth.loginGoogle', { credential: resp.credential });
        const p = $('#gproses'); if (p) p.remove();
        if (r.ok) sukses(r); else toast(r.message, 'err');
      }, ux_mode: 'popup', auto_select: false });
      $('#gbtn').innerHTML = '';
      google.accounts.id.renderButton($('#gbtn'), { theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', width: Math.min(380, $('#gbtn').clientWidth || 320), locale: 'id' });
    };
    if (window.google && google.accounts) pasang();
    else { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = pasang; s.onerror = () => { $('#gbtn').innerHTML = '<div class="alert err">' + ic('wifiOff') + '<div>Layanan Google tidak dapat dimuat. Periksa koneksi.</div></div>'; }; document.head.appendChild(s); }
  }

  function tabSandi(jenis) {
    const wali = jenis === 'wali', el = $('#isiTab'), demo = window.__demoAkun;
    el.innerHTML = '<form class="card col gap-16" id="fs" novalidate>' +
      '<div class="field"><label for="f-u">' + (wali ? 'Nomor WhatsApp terdaftar' : 'NIS (Nomor Induk Siswa)') + '</label><input class="input" id="f-u" name="username" required ' + (wali ? 'inputmode="tel" placeholder="08…" autocomplete="tel"' : 'inputmode="numeric" placeholder="Contoh: 20260001" autocomplete="username"') + '></div>' +
      kolomSandi('sandi', 'Kata sandi') +
      '<button class="btn btn-primary btn-block btn-lg" data-sibuk="Memeriksa…">' + ic('login', 'sm') + ' Masuk</button>' +
      '<button type="button" class="link-btn" data-lupa style="align-self:center">Lupa kata sandi?</button></form>' +
      (API.lokal() && demo ? '<div class="alert info mt-16">' + ic('info') + '<div><b>Akun demo (emulator)</b>' + (wali ? 'WA: <span class="mono">' + demo.wali.wa + '</span> · sandi <span class="mono">' + demo.wali.sandi + '</span>' : 'NIS: <span class="mono">' + demo.murid.nis + '</span> · sandi <span class="mono">' + demo.murid.sandi + '</span>') + '</div></div>' : '');
    const f = $('#fs');
    f.onsubmit = async e => {
      e.preventDefault();
      if (!UI.validasi(f)) return;
      const r = await sibuk(e.submitter, () => API.call(wali ? 'auth.loginWali' : 'auth.loginMurid', { username: f.username.value.trim(), sandi: f.sandi.value }));
      if (r.ok) sukses(r); else { toast(r.message, 'err'); f.sandi.value = ''; f.sandi.focus(); }
    };
    f.querySelector('[data-lupa]').onclick = () => formLupa(wali ? 'WALI' : 'MURID', f.username.value.trim());
  }

  function formLupa(jenis, isiAwal) {
    const wali = jenis === 'WALI';
    kotak.innerHTML = kepala('Lupa kata sandi', 'Kode OTP 6 digit dikirim ke email orang tua / WhatsApp terdaftar. Berlaku 5 menit, maksimal 3 permintaan per jam.') +
      '<form class="card col gap-16" id="f1" novalidate><div class="field"><label>' + (wali ? 'Nomor WhatsApp terdaftar' : 'NIS') + '</label><input class="input" name="username" required value="' + esc(isiAwal || '') + '"></div>' +
      '<button class="btn btn-primary btn-block" data-sibuk="Mengirim…">' + ic('wa', 'sm') + ' Kirim kode OTP</button></form>' +
      '<form class="card col gap-16 mt-16" id="f2" novalidate hidden><div class="field"><label>Kode OTP</label><input class="input mono" name="otp" required inputmode="numeric" maxlength="6" pattern="\\d{6}" autocomplete="one-time-code" data-pesan="Masukkan 6 digit kode OTP."></div>' +
      kolomSandi('baru', 'Kata sandi baru (min. 8 karakter, huruf & angka)', 'new-password') + '<button class="btn btn-primary btn-block" data-sibuk="Menyimpan…">Simpan sandi baru</button></form>' +
      '<p class="muted small mt-16 center">Tidak menerima kode? Hubungi admin sekolah untuk reset dari dashboard.</p><div class="center mt-8"><button class="link-btn" data-balik>' + ic('arrowL', 'sm') + ' Kembali ke login</button></div>';
    const f1 = $('#f1'), f2 = $('#f2');
    f1.onsubmit = async e => {
      e.preventDefault(); if (!UI.validasi(f1)) return;
      const r = await sibuk(e.submitter, () => API.call('auth.lupaSandiOtp', { jenis, username: f1.username.value.trim() }));
      UI.hasil(r); if (r.ok) { f2.hidden = false; f2.otp.focus(); }
    };
    f2.onsubmit = async e => {
      e.preventDefault(); if (!UI.validasi(f2)) return;
      const r = await sibuk(e.submitter, () => API.call('auth.resetSandiOtp', { jenis, username: f1.username.value.trim(), otp: f2.otp.value.trim(), baru: f2.baru.value }));
      if (UI.hasil(r)) { tab = wali ? 'wali' : 'murid'; render(); }
    };
    kotak.querySelector('[data-balik]').onclick = () => render();
  }

  function formGanti() {
    kotak.innerHTML = '<div class="ic-box mb-16">' + ic('key', 'lg') + '</div><h1>Ganti kata sandi awal</h1><p class="muted mt-8 mb-24">Demi keamanan, sandi awal dari sekolah wajib diganti sebelum memakai portal.</p>' +
      '<form class="card col gap-16" id="fg" novalidate>' + kolomSandi('lama', 'Kata sandi awal / lama') + kolomSandi('baru', 'Kata sandi baru (min. 8 karakter, huruf & angka)', 'new-password') + kolomSandi('ulang', 'Ulangi kata sandi baru', 'new-password') +
      '<ul class="small muted" style="margin:0;padding-left:18px"><li>Gunakan kombinasi huruf dan angka</li><li>Jangan memakai tanggal lahir atau NIS</li></ul>' +
      '<button class="btn btn-primary btn-block btn-lg" data-sibuk="Menyimpan…">Simpan & lanjutkan</button></form>';
    const f = $('#fg');
    f.onsubmit = async e => {
      e.preventDefault(); if (!UI.validasi(f)) return;
      if (f.baru.value !== f.ulang.value) { toast('Ulangan kata sandi tidak sama.', 'err'); f.ulang.focus(); return; }
      const r = await sibuk(e.submitter, () => API.call('auth.gantiSandi', { lama: f.lama.value, baru: f.baru.value }));
      if (r.ok) { API.setToken(r.data.token, r.data.exp); toast(r.message, 'ok'); setTimeout(() => location.replace('app.html'), 600); } else toast(r.message, 'err');
    };
  }

  function formDarurat() {
    kotak.innerHTML = '<div class="ic-box accent mb-16">' + ic('shield', 'lg') + '</div><h1>Akses darurat</h1><p class="muted mt-8 mb-24">Hanya untuk Super Admin saat login Google tidak tersedia. Semua percobaan dicatat; 5 kali gagal mengunci 15 menit.</p>' +
      '<form class="card col gap-16" id="fd" novalidate><div class="field"><label>Pengguna</label><input class="input" name="username" required autocomplete="off"></div>' + kolomSandi('sandi', 'Kata sandi', 'off') +
      '<button class="btn btn-accent btn-block" data-sibuk="Memeriksa…">' + ic('unlock', 'sm') + ' Masuk darurat</button></form>';
    const f = $('#fd');
    f.onsubmit = async e => {
      e.preventDefault(); if (!UI.validasi(f)) return;
      const r = await sibuk(e.submitter, () => API.call('auth.darurat', { username: f.username.value.trim(), sandi: f.sandi.value }));
      if (r.ok) sukses(r); else { toast(r.message, 'err'); f.sandi.value = ''; }
    };
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-mata]'); if (!b) return;
    const inp = b.parentElement.querySelector('input'); const lihat = inp.type === 'password';
    inp.type = lihat ? 'text' : 'password'; b.innerHTML = ic(lihat ? 'eyeOff' : 'eye', 'sm');
  });
  render();
})();
