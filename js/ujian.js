/* ujian.js — Layar ujian murid (CBT anti-contek, pencegah bukan jaminan mutlak):
   layar penuh wajib, tombol Back diblokir, pindah tab / keluar layar penuh dicatat (batas → kumpul otomatis),
   klik kanan & salin dimatikan, waktu dari server, soal & pilihan sudah diacak server (tanpa kunci),
   jawaban disimpan berkala per batch (bukan per klik) + cadangan di perangkat, jeda acak saat mulai & kumpul. */
(function () {
  'use strict';
  const { ic, esc, toast } = UI;
  const root = document.getElementById('uj'), id = new URLSearchParams(location.search).get('id');
  const S = { p: null, jawab: {}, kini: 0, offset: 0, kotor: false, selesai: false, tSimpan: null, tWaktu: null, kirimPel: false };
  if (!API.konfigValid()) { root.innerHTML = '<div class="uj-wrap">' + UI.galat('Konfigurasi aplikasi belum lengkap.') + '</div>'; return; }
  if (!API.token()) { location.replace('masuk.html?tab=murid&lanjut=' + encodeURIComponent('/ujian')); return; }
  API.onSesiHabis = () => { toast('Sesi berakhir. Jawaban tersimpan di perangkat — masuk kembali untuk melanjutkan.', 'err', 8000); };
  const KJ = () => 'amt_uj_' + (S.p ? S.p.percobaanId : id);
  const tunda = ms => new Promise(r => setTimeout(r, ms));

  function layarAwal() {
    root.innerHTML = '<div class="uj-wrap" style="padding-top:48px"><div class="card"><span class="ic-box mb-16">' + ic('clipboard', 'lg') + '</span><h1 style="font-size:28px">Siap mengerjakan ujian?</h1>' +
      '<ul class="mt-16" style="line-height:1.9;padding-left:20px"><li>Ujian berjalan dalam <b>layar penuh</b>. Jangan keluar dari layar penuh atau berpindah tab/aplikasi — setiap pelanggaran dicatat dan bisa membuat ujian <b>dikumpulkan otomatis</b>.</li>' +
      '<li>Waktu dihitung oleh server. Bila waktu habis, jawaban dikumpulkan otomatis meskipun perangkat mati.</li><li>Jawaban tersimpan otomatis secara berkala. Jika sinyal putus, lanjutkan saja — jawaban disimpan di perangkat.</li></ul>' +
      '<div class="row wrap gap-8 mt-24"><button class="btn btn-primary btn-lg" id="mulai">' + ic('play', 'sm') + ' Mulai ujian (layar penuh)</button><a class="btn btn-outline btn-lg" href="app.html#/ujian">Kembali</a></div></div></div>';
    document.getElementById('mulai').onclick = mulai;
  }
  async function mulai(e) {
    const b = e.currentTarget;
    masukLayarPenuh();
    b.disabled = true; b.innerHTML = '<span class="spin"></span> Menyiapkan soal…';
    await tunda(Math.random() * (navigator.onLine ? 6000 : 0)); // jeda acak agar tidak semua murid menekan server bersamaan
    const r = await API.call('ujian.mulai', { id });
    if (!r.ok) { keluarLayarPenuh(); root.innerHTML = '<div class="uj-wrap" style="padding-top:48px"><div class="card center"><div class="ic-box accent" style="margin:0 auto 16px">' + ic('alert', 'lg') + '</div><h2>' + esc(r.message) + '</h2><a class="btn btn-primary mt-24" href="app.html#/ujian">Kembali ke daftar ujian</a></div></div>'; return; }
    S.p = r.data; S.offset = new Date(S.p.server).getTime() - Date.now();
    const lokal = JSON.parse(localStorage.getItem(KJ()) || 'null');
    S.jawab = Object.assign({}, S.p.jawaban || {}, lokal || {});
    S.kini = 0; pasangPengaman(); gambar(); detak();
    S.tSimpan = setInterval(simpan, Math.max(15, S.p.simpanDetik || 30) * 1000);
  }
  const sisaMs = () => new Date(S.p.batas).getTime() - (Date.now() + S.offset);
  function detak() {
    clearInterval(S.tWaktu);
    S.tWaktu = setInterval(() => {
      const ms = sisaMs(), el = document.getElementById('timer'); if (!el) return;
      const t = Math.max(0, Math.floor(ms / 1000)); el.textContent = String(Math.floor(t / 3600)).padStart(2, '0') + ':' + String(Math.floor(t % 3600 / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
      el.classList.toggle('hampir', t < 300);
      if (t <= 0 && !S.selesai) kumpul(true);
    }, 500);
  }
  function gambar() {
    const p = S.p, s = p.soal[S.kini], jml = Object.keys(S.jawab).filter(k => S.jawab[k] !== '' && S.jawab[k] != null).length;
    root.innerHTML = '<div class="uj-top"><div class="grow"><b>' + esc(p.judul) + '</b><div class="xs muted">' + esc(p.mapel || '') + ' · ' + jml + '/' + p.soal.length + ' terjawab · pelanggaran <span id="pel">' + p.pelanggaran + '</span>/' + p.batasPelanggaran + '</div></div><span class="uj-timer" id="timer">--:--:--</span><button class="btn btn-accent btn-sm" id="kumpul">' + ic('send', 'sm') + ' Kumpulkan</button></div>' +
      '<div class="uj-wrap"><div class="card"><div class="row between mb-16"><span class="badge dark">Soal ' + (S.kini + 1) + ' dari ' + p.soal.length + '</span><span class="xs muted">' + (s.tipe === 'ESAI' ? 'Esai' : 'Pilihan ganda') + ' · bobot ' + s.bobot + '</span></div>' +
      '<div style="font-size:18px;line-height:1.6;white-space:pre-wrap">' + esc(s.teks) + '</div>' + (s.gambar ? '<img src="' + esc(s.gambar) + '" alt="Gambar soal" class="mt-16" style="max-height:320px;border-radius:12px" draggable="false">' : '') +
      (s.tipe === 'PG' ? '<div class="mt-16" role="radiogroup">' + s.opsi.map((o, i) => '<div class="opsi ' + (String(S.jawab[s.id]) === String(o.i) ? 'pilih' : '') + '" role="radio" tabindex="0" aria-checked="' + (String(S.jawab[s.id]) === String(o.i)) + '" data-o="' + o.i + '"><span class="hrf">' + 'ABCDE'[i] + '</span><span style="padding-top:3px">' + esc(o.t) + '</span></div>').join('') + '</div>'
        : '<textarea class="textarea mt-16" id="esai" rows="8" placeholder="Tulis jawaban Anda…">' + esc(S.jawab[s.id] || '') + '</textarea>') +
      '<div class="row between mt-24"><button class="btn btn-outline" id="prev" ' + (S.kini ? '' : 'disabled') + '>' + ic('chevL', 'sm') + ' Sebelumnya</button><button class="btn btn-primary" id="next">' + (S.kini < p.soal.length - 1 ? 'Berikutnya ' + ic('chevR', 'sm') : ic('send', 'sm') + ' Selesai & kumpulkan') + '</button></div></div>' +
      '<div class="card mt-16"><div class="small semi mb-8">Navigasi soal</div><div class="nav-soal">' + p.soal.map((x, i) => '<button class="' + (S.jawab[x.id] !== undefined && S.jawab[x.id] !== '' ? 'isi ' : '') + (i === S.kini ? 'kini' : '') + '" data-n="' + i + '">' + (i + 1) + '</button>').join('') + '</div><p class="xs muted mt-8" id="status-simpan">Jawaban disimpan otomatis.</p></div></div>';
    root.querySelectorAll('[data-o]').forEach(o => { const pilih = () => { S.jawab[s.id] = o.dataset.o; ubah(); gambar(); }; o.onclick = pilih; o.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pilih(); } }; });
    const es = document.getElementById('esai'); if (es) es.addEventListener('input', () => { S.jawab[s.id] = es.value; ubah(); });
    root.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { S.kini = Number(b.dataset.n); gambar(); });
    document.getElementById('prev').onclick = () => { S.kini--; gambar(); };
    document.getElementById('next').onclick = () => { if (S.kini < p.soal.length - 1) { S.kini++; gambar(); } else kumpul(false); };
    document.getElementById('kumpul').onclick = () => kumpul(false);
    detak();
  }
  function ubah() { S.kotor = true; try { localStorage.setItem(KJ(), JSON.stringify(S.jawab)); } catch (e) { } }
  async function simpan() {
    if (!S.kotor || S.selesai || !navigator.onLine) return;
    S.kotor = false;
    const r = await API.call('ujian.simpanJawaban', { percobaanId: S.p.percobaanId, jawaban: S.jawab });
    const st = document.getElementById('status-simpan');
    if (r.ok) { if (st) st.textContent = 'Tersimpan ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }); }
    else { S.kotor = true; if (r.data && (r.data.kode === 'WAKTU_HABIS' || r.data.kode === 'SUDAH')) kumpul(true); else if (st) st.textContent = 'Belum tersimpan ke server (disimpan di perangkat).'; }
  }
  async function kumpul(otomatis) {
    if (S.selesai) return;
    if (!otomatis) {
      const kosong = S.p.soal.filter(s => S.jawab[s.id] === undefined || S.jawab[s.id] === '').length;
      const ok = await UI.konfirmasi(kosong ? '<b>' + kosong + ' soal belum dijawab.</b> Tetap kumpulkan?' : 'Kumpulkan jawaban sekarang? Setelah dikumpulkan, jawaban tidak dapat diubah.', { ok: 'Kumpulkan' });
      if (!ok) { masukLayarPenuh(); return; }
    }
    S.selesai = true; clearInterval(S.tSimpan); clearInterval(S.tWaktu);
    root.innerHTML = '<div class="uj-wrap" style="padding-top:64px"><div class="card center"><span class="spin" style="width:32px;height:32px;display:inline-block;border:3px solid var(--primary);border-right-color:transparent;border-radius:50%;animation:putar .8s linear infinite"></span><h2 class="mt-16">Mengumpulkan jawaban…</h2></div></div>';
    await tunda(Math.random() * 4000);
    let r = await API.call('ujian.kumpul', { percobaanId: S.p.percobaanId, jawaban: S.jawab, otomatis: !!otomatis });
    if (!r.ok && r.data && r.data.kode === 'JARINGAN') { await tunda(3000); r = await API.call('ujian.kumpul', { percobaanId: S.p.percobaanId, jawaban: S.jawab, otomatis: !!otomatis }); }
    lepasPengaman(); keluarLayarPenuh();
    if (r.ok) localStorage.removeItem(KJ());
    root.innerHTML = '<div class="uj-wrap" style="padding-top:64px"><div class="card center"><div class="ic-box" style="margin:0 auto;width:72px;height:72px;border-radius:50%">' + ic(r.ok ? 'checkCircle' : 'alert', 'xl') + '</div><h1 class="mt-16" style="font-size:28px">' + (r.ok ? 'Jawaban terkumpul' : 'Belum terkirim') + '</h1><p class="muted mt-8">' + esc(r.message || '') + '</p>' +
      (r.ok && r.data.nilai !== '' && r.data.nilai != null ? '<div class="card soft mt-24"><div class="small muted">Nilai</div><div style="font-size:44px;font-weight:700;color:var(--primary-dark)">' + esc(r.data.nilai) + '</div></div>' : '') +
      (!r.ok ? '<p class="small mt-16">Jawaban tetap tersimpan di perangkat dan di server secara berkala. Bila waktu habis, server mengumpulkan otomatis.</p><button class="btn btn-primary mt-16" onclick="location.reload()">Coba lagi</button>' : '') +
      '<a class="btn btn-outline mt-24" href="app.html#/ujian">Kembali ke portal</a></div></div>';
  }

  /* ----------------------- Pengaman anti-contek ----------------------- */
  function masukLayarPenuh() { const d = document.documentElement; const f = d.requestFullscreen || d.webkitRequestFullscreen; if (f && !document.fullscreenElement) { try { f.call(d, { navigationUI: 'hide' }); } catch (e) { } } }
  function keluarLayarPenuh() { try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { } }
  const blok = e => { e.preventDefault(); return false; };
  let terakhirPel = 0;
  async function pelanggaran(jenis) {
    if (S.selesai || !S.p || Date.now() - terakhirPel < 3000) return;
    terakhirPel = Date.now();
    const r = await API.call('ujian.pelanggaran', { percobaanId: S.p.percobaanId, jenis, jawaban: S.jawab });
    if (r.ok) {
      S.p.pelanggaran = r.data.jumlah; const el = document.getElementById('pel'); if (el) el.textContent = r.data.jumlah;
      if (r.data.dikumpulkan) { S.selesai = true; clearInterval(S.tSimpan); clearInterval(S.tWaktu); lepasPengaman(); keluarLayarPenuh(); localStorage.removeItem(KJ());
        root.innerHTML = '<div class="uj-wrap" style="padding-top:64px"><div class="card center"><div class="ic-box accent" style="margin:0 auto;width:72px;height:72px;border-radius:50%">' + ic('alert', 'xl') + '</div><h1 class="mt-16" style="font-size:26px">Ujian dikumpulkan otomatis</h1><p class="muted mt-8">Batas pelanggaran tercapai (keluar layar / pindah tab). Hubungi guru bila ada kendala.</p><a class="btn btn-outline mt-24" href="app.html#/ujian">Kembali ke portal</a></div></div>'; return; }
      peringatan(r.message);
    }
  }
  function peringatan(pesan) {
    const m = UI.modal({ judul: 'Peringatan', ukuran: 'sm', isi: '<div class="alert err">' + ic('alert') + '<div><b>' + esc(pesan) + '</b>Tetap di layar ujian sampai selesai.</div></div>', kaki: '<button class="btn btn-primary" data-ok>Kembali ke ujian (layar penuh)</button>' });
    m.el.querySelector('[data-ok]').onclick = () => { m.tutup(); masukLayarPenuh(); };
  }
  const onVis = () => { if (document.visibilityState === 'hidden') pelanggaran('PINDAH_TAB'); };
  const onFs = () => { if (!document.fullscreenElement && !S.selesai) pelanggaran('KELUAR_LAYAR_PENUH'); };
  const onBlur = () => setTimeout(() => { if (!document.hasFocus() && document.visibilityState === 'visible') pelanggaran('PINDAH_JENDELA'); }, 400);
  const onPop = () => { history.pushState(null, '', location.href); toast('Tombol Kembali dinonaktifkan selama ujian.', 'warn'); };
  const onKey = e => { if (e.key === 'F12' || (e.ctrlKey || e.metaKey) && /^[cvxupas]$/i.test(e.key) || (e.ctrlKey && e.shiftKey && /^[ijc]$/i.test(e.key)) || e.key === 'PrintScreen') { e.preventDefault(); } };
  const onUnload = e => { if (!S.selesai) { e.preventDefault(); e.returnValue = ''; } };
  function pasangPengaman() {
    history.pushState(null, '', location.href); window.addEventListener('popstate', onPop);
    document.addEventListener('visibilitychange', onVis); document.addEventListener('fullscreenchange', onFs); window.addEventListener('blur', onBlur);
    ['contextmenu', 'copy', 'cut', 'paste', 'dragstart', 'selectstart'].forEach(ev => document.addEventListener(ev, e => { if (!e.target.closest || !e.target.closest('textarea')) blok(e); else if (ev !== 'selectstart' && ev !== 'contextmenu') blok(e); }));
    document.addEventListener('keydown', onKey); window.addEventListener('beforeunload', onUnload);
    window.addEventListener('online', simpan);
  }
  function lepasPengaman() {
    window.removeEventListener('popstate', onPop); document.removeEventListener('visibilitychange', onVis); document.removeEventListener('fullscreenchange', onFs);
    window.removeEventListener('blur', onBlur); document.removeEventListener('keydown', onKey); window.removeEventListener('beforeunload', onUnload);
  }
  layarAwal();
})();
