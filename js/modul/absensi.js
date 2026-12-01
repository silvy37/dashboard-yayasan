/* absensi.js — Pemindai QR absensi dengan SUARA NAMA MURID (Web Speech API, di perangkat), mode offline
   (validasi lokal + antrean sinkron sekaligus), input manual sakit/izin/alpa, rekap bulanan (unduh & cetak),
   dan riwayat kehadiran untuk murid / wali murid. */
(function () {
  'use strict';
  const { ic, esc, fmt, badge, toast } = UI;
  const KQ = 'amt_qr_kelas', KA = 'amt_absen_antre', KS = 'amt_suara';
  let tab = 'pindai';

  App.view('absensi', {
    judul: 'Absensi QR & Rekap',
    render(el, p) {
      tab = p[0] || (App.admin() ? 'rekap' : 'pindai');
      const tabs = [['pindai', 'Pindai QR', 'scan'], ['manual', 'Input Manual', 'edit'], ['rekap', 'Rekap Bulanan', 'chart']];
      el.innerHTML = App.kepala('Absensi QR & Rekap', 'Pindai kartu siswa — nama murid diucapkan otomatis. Tetap bekerja saat sinyal hilang.', '', '<b>Absensi</b> ' + ic('chevR', 'sm') + ' ' + tabs.find(t => t[0] === tab)[1]) +
        '<div class="tabs">' + tabs.map(t => '<button class="' + (t[0] === tab ? 'on' : '') + '" data-tab="' + t[0] + '">' + ic(t[2], 'sm') + ' ' + t[1] + '</button>').join('') + '</div><div data-isi></div>';
      el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => App.go('#/absensi/' + b.dataset.tab));
      const isi = el.querySelector('[data-isi]');
      if (tab === 'pindai') Pemindai.pasang(isi); else if (tab === 'manual') manual(isi, p[1]); else rekap(isi);
    }
  });

  /* ===================== SUARA & NADA ===================== */
  const Suara = {
    set: Object.assign({ aktif: true, volume: 1, suara: '', namaLengkap: false }, JSON.parse(localStorage.getItem(KS) || '{}')),
    siap: false, antre: 0, ctx: null, adaIndo: true,
    simpan() { localStorage.setItem(KS, JSON.stringify(this.set)); },
    aktifkan() {
      try { this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)(); this.ctx.resume(); } catch (e) { }
      if ('speechSynthesis' in window) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }
      this.siap = true; this.cekIndo();
    },
    cekIndo() { if (!('speechSynthesis' in window)) { this.adaIndo = false; return; } const v = speechSynthesis.getVoices(); if (v.length) this.adaIndo = v.some(x => /^id|indones/i.test(x.lang + x.name)); },
    suaraId() { const v = speechSynthesis.getVoices(); return v.find(x => x.voiceURI === this.set.suara) || v.find(x => /^id/i.test(x.lang)) || null; },
    nada(jenis) {
      if (!this.ctx) return;
      const pola = { ok: [[880, 0, .12]], ganda: [[660, 0, .09], [660, .14, .09]], galat: [[220, 0, .32]] }[jenis] || [[880, 0, .1]];
      pola.forEach(([f, t, d]) => { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.frequency.value = f; o.type = 'sine'; g.gain.value = .25 * this.set.volume; o.connect(g); g.connect(this.ctx.destination); const s = this.ctx.currentTime + t; o.start(s); o.stop(s + d); });
    },
    /** Antre maksimal 3 ucapan; kelebihan hanya nada agar suara tidak tertinggal jauh dari kejadian. */
    ucap(teks, nada) {
      this.nada(nada || 'ok');
      if (!this.set.aktif || !teks || !('speechSynthesis' in window) || !this.adaIndo) return;
      if (this.antre >= 3) return;
      const u = new SpeechSynthesisUtterance(teks); u.lang = 'id-ID'; u.volume = this.set.volume; u.rate = 1.02;
      const v = this.suaraId(); if (v) u.voice = v;
      this.antre++; u.onend = u.onerror = () => { this.antre = Math.max(0, this.antre - 1); };
      setTimeout(() => speechSynthesis.speak(u), 140);
    }
  };
  if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => Suara.cekIndo();

  /* ===================== PEMINDAI ===================== */
  const Pemindai = {
    jenis: 'MASUK', data: null, stream: null, loop: null, terakhir: {}, riwayat: [], detektor: null,
    async pasang(isi) {
      this.isi = isi; this.berhenti();
      isi.innerHTML = '<div class="pindai-wrap"><div class="col gap-16"><div class="card" style="padding:12px"><div class="kamera" data-kam><div class="pesan" data-pesan><div><div class="ic-box dark" style="margin:0 auto 12px;width:56px;height:56px">' + ic('camera', 'lg') + '</div><b>Kamera belum aktif</b><p class="small mt-4" style="opacity:.8">Tekan tombol di bawah. Kamera memerlukan HTTPS.</p></div></div></div>' +
        '<div class="row wrap gap-8 mt-12"><button class="btn btn-primary grow" data-mulai>' + ic('camera', 'sm') + ' Mulai pindai & aktifkan suara</button><div class="seg" role="group" aria-label="Jenis absensi"><button data-jenis="MASUK" class="on">Masuk</button><button data-jenis="PULANG">Pulang</button></div></div>' +
        '<form class="row gap-8 mt-12" data-manual><input class="input" name="t" placeholder="Atau ketik/pindai token (pemindai USB)…" autocomplete="off"><button class="btn btn-outline">' + ic('check', 'sm') + '</button></form></div>' +
        '<div data-hasil></div><div class="card"><div class="card-head"><h3>Pindaian terakhir</h3><span class="badge" data-hit>0</span></div><div class="list" data-riwayat><p class="muted small">Belum ada pindaian.</p></div></div></div>' +
        '<div class="col gap-16"><div class="card"><div class="card-head"><div><h3>Status perangkat</h3><div class="sub" data-kelas>Memuat daftar murid…</div></div></div><div class="list">' +
        '<div class="item"><span class="ic-box sm" data-ik-jar>' + ic('cloud', 'sm') + '</span><div class="grow"><div class="t small" data-jar>Online</div><div class="s" data-antre>Antrean offline: 0</div></div><button class="btn btn-outline btn-xs" data-sinkron>Sinkron</button></div>' +
        '<div class="item"><span class="ic-box sm" data-ik-suara>' + ic('volume', 'sm') + '</span><div class="grow"><div class="t small" data-st-suara>Suara belum diaktifkan</div><div class="s">Ketuk "Mulai pindai" sekali di awal sesi</div></div></div></div></div>' +
        '<div class="card"><h3 class="mb-16">' + ic('volume', 'sm') + ' Pengaturan suara (perangkat ini)</h3>' +
        '<div class="row between"><span>Ucapkan nama murid</span><label class="switch"><input type="checkbox" data-s="aktif"' + (Suara.set.aktif ? ' checked' : '') + '><span></span></label></div>' +
        '<div class="field mt-16"><label>Volume</label><input type="range" min="0" max="1" step="0.1" value="' + Suara.set.volume + '" data-s="volume"></div>' +
        '<div class="field mt-16"><label>Pilihan suara</label><select class="select" data-s="suara"></select></div>' +
        '<button class="btn btn-outline btn-block mt-16" data-tes>' + ic('play', 'sm') + ' Tes suara</button><p class="xs muted mt-8">Privasi: nama diucapkan di area pemindaian. Matikan saklar untuk mode senyap (hanya nada).</p></div></div></div>';
      this.isiSuara();
      this.muatData();
      this.perbaruiAntre();
      const q = s => isi.querySelector(s);
      q('[data-mulai]').onclick = () => this.mulai();
      isi.querySelectorAll('[data-jenis]').forEach(b => b.onclick = () => { this.jenis = b.dataset.jenis; isi.querySelectorAll('[data-jenis]').forEach(x => x.classList.toggle('on', x === b)); });
      q('[data-manual]').onsubmit = e => { e.preventDefault(); const v = e.target.t.value.trim(); e.target.t.value = ''; if (!Suara.siap) Suara.aktifkan(); if (v) this.proses(v); };
      q('[data-sinkron]').onclick = () => this.sinkron(true);
      q('[data-tes]').onclick = () => { Suara.aktifkan(); Suara.ucap(isiTeks(this.teks('hadir'), 'Fatimah', 'hadir')); };
      isi.querySelectorAll('[data-s]').forEach(i => i.addEventListener('change', () => { Suara.set[i.dataset.s] = i.type === 'checkbox' ? i.checked : i.type === 'range' ? Number(i.value) : i.value; Suara.simpan(); }));
      window.addEventListener('online', this._on = () => this.sinkron(false));
      window.addEventListener('hashchange', this._hc = () => { if (!/^#\/absensi\/?(pindai)?$/.test(location.hash)) this.berhenti(); });
    },
    isiSuara() {
      const s = this.isi.querySelector('[data-s="suara"]'); if (!s || !('speechSynthesis' in window)) return;
      const isi = () => { const v = speechSynthesis.getVoices().filter(x => /^id|^ms|^en/i.test(x.lang)); s.innerHTML = '<option value="">Otomatis (Bahasa Indonesia)</option>' + v.map(x => '<option value="' + esc(x.voiceURI) + '"' + (x.voiceURI === Suara.set.suara ? ' selected' : '') + '>' + esc(x.name + ' · ' + x.lang) + '</option>').join(''); };
      isi(); setTimeout(isi, 800);
    },
    teks(k) { return (this.data && this.data.teks && this.data.teks[k]) || { hadir: '{nama}, hadir', terlambat: '{nama}, terlambat', ganda: '{nama}, sudah tercatat' }[k]; },
    async muatData() {
      let d = JSON.parse(localStorage.getItem(KQ) || 'null');
      if (d && d.tanggal === App.hariIni()) this.data = d;
      const r = await API.call('absensi.tokenKelas', {}, { fresh: true });
      if (r.ok) { this.data = r.data; try { localStorage.setItem(KQ, JSON.stringify(r.data)); } catch (e) { } }
      else if (!this.data) { toast('Daftar murid belum termuat: ' + r.message, 'err'); return; }
      this.indeks = {}; this.data.murid.forEach(m => { this.indeks[m.t] = m; });
      const el = this.isi.querySelector('[data-kelas]'); if (el) el.textContent = this.data.murid.length + ' murid siap dipindai' + (r.ok ? '' : ' (data tersimpan di perangkat)');
      this.hitung();
    },
    hitung() { const h = this.data ? this.data.murid.filter(m => this.jenis === 'PULANG' ? m.sp : m.s).length : 0, el = this.isi.querySelector('[data-hit]'); if (el) el.textContent = h + ' / ' + (this.data ? this.data.murid.length : 0); },
    async mulai() {
      Suara.aktifkan();
      const st = this.isi.querySelector('[data-st-suara]'); if (st) st.textContent = !('speechSynthesis' in window) || !Suara.adaIndo ? 'Suara Indonesia tidak tersedia — memakai nada saja' : (Suara.set.aktif ? 'Suara aktif' : 'Mode senyap (nada saja)');
      if (!('speechSynthesis' in window) || !Suara.adaIndo) toast('Perangkat tidak punya suara Bahasa Indonesia — konfirmasi memakai nada.', 'warn');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('Kamera tidak tersedia. Gunakan kolom token / pemindai USB.', 'warn'); return; }
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
      } catch (e) { toast('Izin kamera ditolak atau kamera dipakai aplikasi lain (' + e.name + ').', 'err'); return; }
      const kam = this.isi.querySelector('[data-kam]');
      kam.innerHTML = '<video playsinline muted></video><div class="bingkai"></div><div class="garis"></div>';
      const v = kam.querySelector('video'); v.srcObject = this.stream; await v.play();
      this.isi.querySelector('[data-mulai]').innerHTML = ic('x', 'sm') + ' Hentikan kamera';
      this.isi.querySelector('[data-mulai]').onclick = () => { this.berhenti(); this.pasang(this.isi); };
      if ('BarcodeDetector' in window) { try { this.detektor = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { this.detektor = null; } }
      if (!this.detektor && !window.jsQR) await muatSkrip('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js');
      const kanvas = document.createElement('canvas'), c2 = kanvas.getContext('2d', { willReadFrequently: true });
      const pindai = async () => {
        if (!this.stream) return;
        if (v.readyState >= 2) {
          try {
            let teks = null;
            if (this.detektor) { const h = await this.detektor.detect(v); if (h[0]) teks = h[0].rawValue; }
            else if (window.jsQR) { const w = 480, hh = Math.round(v.videoHeight / v.videoWidth * w) || 360; kanvas.width = w; kanvas.height = hh; c2.drawImage(v, 0, 0, w, hh); const q = window.jsQR(c2.getImageData(0, 0, w, hh).data, w, hh, { inversionAttempts: 'dontInvert' }); if (q) teks = q.data; }
            if (teks) this.proses(teks);
          } catch (e) { }
        }
        this.loop = setTimeout(pindai, 180);
      };
      pindai();
    },
    berhenti() { clearTimeout(this.loop); if (this.stream) { this.stream.getTracks().forEach(t => t.stop()); this.stream = null; } if (this._on) window.removeEventListener('online', this._on); if (this._hc) window.removeEventListener('hashchange', this._hc); },
    /** Umpan balik seketika (optimistic, < 300 ms) lalu konfirmasi server di latar belakang / antre offline. */
    proses(raw) {
      const token = String(raw).trim().replace(/^.*[?&#]t=/, ''), kini = Date.now();
      if (this.terakhir[token] && kini - this.terakhir[token] < 3500) return;
      this.terakhir[token] = kini;
      const m = this.indeks && this.indeks[token], jenis = this.jenis;
      if (!m) { Suara.nada('galat'); this.tampil({ hasil: 'gagal', judul: 'QR tidak dikenal', sub: 'Kartu tidak terdaftar / sudah ditarik' }); return; }
      const nama = Suara.set.namaLengkap ? m.nm : m.n, sudah = jenis === 'PULANG' ? m.sp : m.s;
      if (sudah) { Suara.ucap(isiTeks(this.teks('ganda'), nama, ''), 'ganda'); this.tampil({ hasil: 'ganda', judul: m.nm, sub: 'Sudah tercatat (' + (UI.LABEL[sudah] || sudah) + ') · ' + m.k }); return; }
      const jam = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }).format(App.kini()), jm = (this.data.jam[m.j] || {}).masuk || '07:00';
      const status = jenis === 'MASUK' && jam > jm ? 'TERLAMBAT' : 'HADIR';
      if (jenis === 'PULANG') m.sp = 'HADIR'; else m.s = status;
      try { localStorage.setItem(KQ, JSON.stringify(this.data)); } catch (e) { }
      Suara.ucap(jenis === 'PULANG' ? m.n + ', hati-hati di jalan' : isiTeks(this.teks(status === 'TERLAMBAT' ? 'terlambat' : 'hadir'), nama, status.toLowerCase()), 'ok');
      this.tampil({ hasil: status === 'TERLAMBAT' ? 'telat' : 'ok', judul: m.nm, sub: (jenis === 'PULANG' ? 'Pulang' : UI.LABEL[status]) + ' · ' + jam + ' WIB · ' + m.k });
      this.riwayat.unshift({ nama: m.nm, kelas: m.k, status: jenis === 'PULANG' ? 'PULANG' : status, jam }); this.riwayat = this.riwayat.slice(0, 12); this.gambarRiwayat(); this.hitung();
      const item = { id: kini + '-' + token.slice(0, 6), token, jenis, waktu: new Date().toISOString() };
      if (!navigator.onLine) { this.antrekan(item); return; }
      API.call('absensi.pindai', item).then(r => {
        if (!r.ok) { if (r.data && r.data.kode === 'JARINGAN') this.antrekan(item); else toast(r.message, 'err'); return; }
        if (r.data.hasil === 'TIDAK_DIKENAL' || r.data.hasil === 'TIDAK_BERHAK') { if (jenis === 'PULANG') m.sp = ''; else m.s = ''; toast(r.data.pesan, 'err'); this.hitung(); }
      });
    },
    antrekan(item) { const q = JSON.parse(localStorage.getItem(KA) || '[]'); q.push(item); localStorage.setItem(KA, JSON.stringify(q)); this.perbaruiAntre(); },
    perbaruiAntre() {
      const q = JSON.parse(localStorage.getItem(KA) || '[]'), el = this.isi && this.isi.querySelector('[data-antre]'), jar = this.isi && this.isi.querySelector('[data-jar]');
      if (el) el.textContent = 'Antrean offline: ' + q.length + ' pindaian';
      if (jar) jar.textContent = navigator.onLine ? 'Online' : 'Offline — pindaian disimpan di perangkat';
    },
    /** Semua pindaian offline dikirim SEKALIGUS dalam satu panggilan. */
    async sinkron(manual) {
      const q = JSON.parse(localStorage.getItem(KA) || '[]');
      if (!q.length) { if (manual) toast('Tidak ada antrean offline.', 'ok'); return; }
      const r = await API.call('absensi.sinkron', { items: q });
      if (!r.ok) { if (manual) toast(r.message, 'err'); return; }
      const selesai = new Set(r.data.filter(h => h.hasil !== 'GAGAL').map(h => h.id));
      localStorage.setItem(KA, JSON.stringify(q.filter(i => !selesai.has(i.id))));
      this.perbaruiAntre(); toast(selesai.size + ' pindaian offline tersinkron.', 'ok');
    },
    tampil(h) {
      const el = this.isi.querySelector('[data-hasil]'); if (!el) return;
      const ik = { ok: 'checkCircle', telat: 'clock', ganda: 'info', gagal: 'xCircle' }[h.hasil];
      el.innerHTML = '<div class="hasil-pindai ' + h.hasil + '" role="status" aria-live="assertive"><span class="ic-box" style="background:rgba(255,255,255,.6)">' + ic(ik, 'lg') + '</span><div><div class="nm">' + esc(h.judul) + '</div><div class="semi">' + esc(h.sub) + '</div></div></div>';
    },
    gambarRiwayat() {
      const el = this.isi.querySelector('[data-riwayat]'); if (!el) return;
      el.innerHTML = this.riwayat.map(r => '<div class="item"><span class="avatar sm soft">' + UI.inisial(r.nama) + '</span><div class="grow"><div class="t small">' + esc(r.nama) + '</div><div class="s">' + esc(r.kelas) + '</div></div>' + (r.status === 'PULANG' ? '<span class="badge info">Pulang</span>' : badge(r.status)) + '<span class="xs muted num">' + esc(r.jam) + '</span></div>').join('');
    }
  };
  const isiTeks = (tpl, nama, status) => String(tpl).replace(/\{nama\}/g, nama).replace(/\{status\}/g, status);
  const muatSkrip = src => new Promise(res => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = res; document.head.appendChild(s); });
  setInterval(() => { if (navigator.onLine && JSON.parse(localStorage.getItem(KA) || '[]').length && App.boot) Pemindai.sinkron(false); }, 60000);

  /* ===================== INPUT MANUAL ===================== */
  function manual(isi, kelasId) {
    const kelas = App.boot.kelas || []; kelasId = kelasId || (kelas.find(k => k.wali) || kelas.find(k => k.jenjang === 'MI') || kelas[0] || {}).id;
    let tgl = App.hariIni();
    const muat = () => App.muat(isi, [['absensi.harian', { kelasId, tanggal: tgl }]], ([d]) => {
      isi.innerHTML = '<div class="toolbar"><select class="select" data-kelas>' + App.pilihKelas(kelasId) + '</select><input class="input" type="date" data-tgl value="' + tgl + '" max="' + App.hariIni() + '" style="width:auto">' +
        '<div class="grow"></div><button class="btn btn-outline btn-sm" data-semua="HADIR">Tandai belum = Hadir</button><button class="btn btn-primary" data-simpan>' + ic('save', 'sm') + ' Simpan</button></div>' +
        UI.tabel([{ l: 'No', f: (m, i) => i + 1 }, { l: 'Nama', f: m => '<b>' + esc(m.nama) + '</b><div class="xs muted mono">' + esc(m.nis) + '</div>' },
          { l: 'Status', f: m => '<div class="seg" data-murid="' + esc(m.id) + '">' + ['HADIR', 'TERLAMBAT', 'SAKIT', 'IZIN', 'ALPA'].map(s => '<button type="button" data-st="' + s + '" class="' + (m.status === s ? 'on' : '') + '">' + UI.LABEL[s] + '</button>').join('') + '</div>' },
          { l: 'Jam', f: m => '<span class="num">' + esc(m.jam || '—') + '</span>' + (m.pulang ? '<div class="xs muted">pulang ' + esc(m.pulang) + '</div>' : '') },
          { l: 'Catatan', f: m => '<input class="input input-sm" data-cat="' + esc(m.id) + '" value="' + esc(m.catatan) + '" placeholder="mis. surat dokter">' }], d.murid, { kosong: UI.kosong('users', 'Tidak ada murid di kelas ini') }) +
        '<p class="xs muted mt-8">Status sakit/izin/alpa yang diinput manual tidak memicu suara. Perubahan tercatat di log audit.</p>';
      const ubah = {};
      isi.querySelectorAll('[data-murid]').forEach(g => g.addEventListener('click', e => { const b = e.target.closest('[data-st]'); if (!b) return; g.querySelectorAll('[data-st]').forEach(x => x.classList.toggle('on', x === b)); ubah[g.dataset.murid] = b.dataset.st; }));
      isi.querySelector('[data-kelas]').onchange = e => { kelasId = e.target.value; history.replaceState(null, '', '#/absensi/manual/' + kelasId); muat(); };
      isi.querySelector('[data-tgl]').onchange = e => { tgl = e.target.value; muat(); };
      isi.querySelector('[data-semua]').onclick = () => isi.querySelectorAll('[data-murid]').forEach(g => { if (!g.querySelector('.on')) { g.querySelector('[data-st="HADIR"]').classList.add('on'); ubah[g.dataset.murid] = 'HADIR'; } });
      isi.querySelector('[data-simpan]').onclick = async e => {
        const entri = d.murid.map(m => ({ muridId: m.id, status: ubah[m.id] || m.status, catatan: (isi.querySelector('[data-cat="' + m.id + '"]') || {}).value || '' })).filter(x => x.status && (ubah[x.muridId] || x.catatan !== (d.murid.find(m => m.id === x.muridId) || {}).catatan));
        if (!entri.length) return toast('Tidak ada perubahan.', 'warn');
        const r = await UI.sibuk(e.currentTarget, () => API.call('absensi.ubahManual', { kelasId, tanggal: tgl, entri }, { invalidate: ['absensi.', 'laporan.'] }));
        if (UI.hasil(r)) muat();
      };
    }, { fresh: true });
    muat();
  }

  /* ===================== REKAP BULANAN ===================== */
  function rekap(isi) {
    let bulan = App.hariIni().slice(0, 7), kelasId = '';
    const muat = () => App.muat(isi, [['absensi.rekap', { bulan, kelasId }]], ([d]) => {
      const kode = { HADIR: 'H', TERLAMBAT: 'T', SAKIT: 'S', IZIN: 'I', ALPA: 'A' }, warna = { H: 'var(--ok)', T: 'var(--warn)', S: 'var(--info)', I: 'var(--neu)', A: 'var(--err)' };
      isi.innerHTML = '<div class="toolbar"><input class="input" type="month" data-bulan value="' + bulan + '" style="width:auto"><select class="select" data-kelas>' + App.pilihKelas(kelasId, { kosong: 'Semua kelas' }) + '</select><div class="grow"></div>' +
        '<button class="btn btn-outline" data-csv>' + ic('download', 'sm') + ' Excel (CSV)</button><button class="btn btn-outline" onclick="print()">' + ic('printer', 'sm') + ' PDF / Cetak</button></div>' +
        '<div class="card mb-16"><div class="row wrap gap-16 small"><span><b>' + d.tanggal.length + '</b> hari sekolah tercatat</span>' + Object.keys(kode).map(k => '<span><b style="color:' + warna[kode[k]] + '">' + kode[k] + '</b> = ' + UI.LABEL[k] + '</span>').join('') + '</div></div>' +
        (d.murid.length ? '<div class="table-wrap"><table class="table" style="font-size:13px"><thead><tr><th>Nama</th><th>Kelas</th>' + d.tanggal.map(t => '<th class="center" style="padding:10px 6px">' + Number(t.slice(8)) + '</th>').join('') + '<th>H</th><th>T</th><th>S</th><th>I</th><th>A</th><th>%</th></tr></thead><tbody>' +
          d.murid.map(m => '<tr><td class="nowrap"><b>' + esc(m.nama) + '</b></td><td class="nowrap">' + esc(m.kelas) + '</td>' + d.tanggal.map(t => { const s = kode[m.harian[t]] || ''; return '<td class="center" style="padding:8px 4px;font-weight:700;color:' + (warna[s] || 'var(--text-3)') + '">' + (s || '·') + '</td>'; }).join('') +
            ['HADIR', 'TERLAMBAT', 'SAKIT', 'IZIN', 'ALPA'].map(s => '<td class="num center">' + m.rekap[s] + '</td>').join('') + '<td class="num semi">' + fmt.des(m.persen) + '</td></tr>').join('') + '</tbody></table></div>' : UI.kosong('chart', 'Belum ada data absensi bulan ini'));
      isi.querySelector('[data-bulan]').onchange = e => { bulan = e.target.value; muat(); };
      isi.querySelector('[data-kelas]').onchange = e => { kelasId = e.target.value; muat(); };
      isi.querySelector('[data-csv]').onclick = () => UI.unduhCsv('Rekap-Absensi-' + bulan, [{ l: 'NIS', k: 'nis' }, { l: 'Nama', k: 'nama' }, { l: 'Kelas', k: 'kelas' }].concat(d.tanggal.map(t => ({ l: t, csv: m => kode[m.harian[t]] || '' }))).concat(['HADIR', 'TERLAMBAT', 'SAKIT', 'IZIN', 'ALPA'].map(s => ({ l: UI.LABEL[s], csv: m => m.rekap[s] }))).concat([{ l: '% Hadir', k: 'persen' }]), d.murid);
    }, { ttl: 20000 });
    muat();
  }

  /* ===================== KEHADIRAN (murid & wali) ===================== */
  App.view('kehadiran', {
    judul: 'Kehadiran',
    render(el) {
      let bulan = App.hariIni().slice(0, 7);
      const muat = () => App.muat(el, [['absensi.saya', { bulan }]], ([d]) => {
        el.innerHTML = App.kepala('Riwayat Kehadiran', 'Data dari pemindaian kartu siswa dan input guru.', '<input class="input" type="month" data-bulan value="' + bulan + '" style="width:auto">') +
          d.anak.map(a => '<div class="card mb-24"><div class="row between wrap mb-16"><div><h3>' + esc(a.nama) + '</h3><div class="muted small">' + esc(a.kelas) + '</div></div><div class="row wrap gap-8">' + ['HADIR', 'TERLAMBAT', 'SAKIT', 'IZIN', 'ALPA'].map(s => badge(s, UI.LABEL[s] + ' ' + a.rekap[s])).join('') + '</div></div>' +
            UI.tabel([{ l: 'Tanggal', f: r => fmt.hariTgl(r.tanggal) }, { l: 'Jenis', f: r => r.jenis === 'PULANG' ? 'Pulang' : 'Masuk' }, { l: 'Status', f: r => badge(r.status) }, { l: 'Jam', f: r => '<span class="num">' + esc(r.jam || '-') + '</span>' }, { l: 'Catatan', f: r => esc(r.catatan || '') }], a.riwayat.slice().reverse(), { kosong: UI.kosong('calendar', 'Belum ada catatan kehadiran bulan ini') }) + '</div>').join('');
        el.querySelector('[data-bulan]').onchange = e => { bulan = e.target.value; muat(); };
      }, { ttl: 30000 });
      muat();
    }
  });
})();
