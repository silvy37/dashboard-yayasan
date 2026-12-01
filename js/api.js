/* =====================================================================
   api.js — Klien REST API ke Google Apps Script (pola gas-pro-api + gas-scale-turbo)
   - POST text/plain;charset=utf-8 (tanpa CORS preflight), token di BODY (bukan URL)
   - Cache memori + sessionStorage, stale-while-revalidate, deduplikasi in-flight,
     batcher (gabung baca dalam satu putaran event → aksi 'batch'), retry jaringan
   ===================================================================== */
(function (G) {
  'use strict';
  const TK = 'amt_token', SK = 'amt_cache_v1';
  let BACA = null; // daftar aksi baca dari server (boot.baca) — satu sumber kebenaran
  const isBaca = a => (BACA ? BACA.has(a) : /^(boot|ping|auth.config)$/.test(a));
  const API = { onSesiHabis: null, onWajibGanti: null, onJaringan: null };
  const mem = new Map(), inflight = new Map();
  let epoch = 0, antre = [], jadwalBatch = null, simpanT = null;

  /* ---------- konfigurasi ---------- */
  API.setBaca = list => { BACA = new Set(list || []); try { localStorage.setItem('amt_baca', JSON.stringify(list || [])); } catch (e) { } };
  try { const b = JSON.parse(localStorage.getItem('amt_baca') || 'null'); if (b) BACA = new Set(b); } catch (e) { }
  API.lokal = () => G.GAS_URL === 'local' && !!G.GAS_LOCAL;
  API.konfigValid = () => {
    if (API.lokal()) return true;
    const u = String(G.GAS_URL || '');
    return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,}\/exec$/.test(u) && !/GANTI_|XXXX/.test(u);
  };

  /* ---------- token sesi ---------- */
  API.token = () => {
    try { const t = JSON.parse(localStorage.getItem(TK) || 'null'); if (t && t.exp > Date.now()) return t.v; } catch (e) { }
    return '';
  };
  API.setToken = (v, exp) => localStorage.setItem(TK, JSON.stringify({ v, exp: exp || Date.now() + 12 * 3600e3 }));
  API.hapusToken = () => localStorage.removeItem(TK);

  /* ---------- cache ---------- */
  try { const s = JSON.parse(sessionStorage.getItem(SK) || '{}'); Object.keys(s).forEach(k => mem.set(k, s[k])); } catch (e) { }
  const kunci = (a, d) => a + '|' + JSON.stringify(d || {});
  function simpanCache() {
    clearTimeout(simpanT);
    simpanT = setTimeout(() => {
      try {
        const o = {}; let n = 0;
        [...mem.entries()].slice(-80).forEach(([k, v]) => { o[k] = v; n++; });
        sessionStorage.setItem(SK, JSON.stringify(o));
      } catch (e) { try { sessionStorage.removeItem(SK); } catch (x) { } }
    }, 400);
  }
  API.peek = (a, d) => { const e = mem.get(kunci(a, d)); return e ? e.data : undefined; };
  API.umur = (a, d) => { const e = mem.get(kunci(a, d)); return e ? Date.now() - e.t : Infinity; };
  API.taruh = (a, d, data) => { mem.set(kunci(a, d), { t: Date.now(), data }); simpanCache(); };
  /** Hapus cache yang aksi-nya diawali salah satu prefiks (invalidasi terarah). */
  API.invalidate = (...pref) => { [...mem.keys()].forEach(k => { if (pref.some(p => k.indexOf(p) === 0)) mem.delete(k); }); simpanCache(); };
  API.bersihkan = () => { mem.clear(); inflight.clear(); try { sessionStorage.removeItem(SK); } catch (e) { } };

  /* ---------- transport ---------- */
  const tunda = ms => new Promise(r => setTimeout(r, ms));
  async function kirim(body, coba) {
    if (API.lokal()) {
      await tunda(60 + Math.random() * 90); // tiru latensi jaringan
      return JSON.parse(G.GAS_LOCAL.post(JSON.stringify(body)));
    }
    try {
      const r = await fetch(G.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } catch (e) {
      if ((coba || 0) < 1 && isBaca(body.action)) { await tunda(900); return kirim(body, 1); }
      if (API.onJaringan) API.onJaringan(e);
      return { ok: false, data: { kode: 'JARINGAN' }, message: navigator.onLine === false ? 'Anda sedang offline. Periksa koneksi internet.' : 'Koneksi ke server bermasalah. Coba lagi.' };
    }
  }
  function tanganiStatus(res) {
    const kode = res && res.data && res.data.kode;
    if (!res.ok && kode === 'SESI_HABIS' && API.onSesiHabis) API.onSesiHabis(res);
    if (!res.ok && kode === 'WAJIB_GANTI' && API.onWajibGanti) API.onWajibGanti(res);
    return res;
  }

  /* ---------- batcher: gabungkan baca dalam satu putaran event ---------- */
  function jalankanBatch() {
    const q = antre; antre = []; jadwalBatch = null;
    if (q.length === 1) { const c = q[0]; kirim({ action: c.a, data: c.d, token: API.token() }).then(r => c.res(tanganiStatus(r))); return; }
    kirim({ action: 'batch', data: { calls: q.map(c => ({ action: c.a, data: c.d })) }, token: API.token() }).then(r => {
      if (r.ok && Array.isArray(r.data)) q.forEach((c, i) => c.res(tanganiStatus(r.data[i] || { ok: false, message: 'Tidak ada respons.' })));
      else q.forEach(c => c.res(tanganiStatus(r)));
    });
  }
  function antreBaca(a, d) {
    return new Promise(res => {
      antre.push({ a, d, res });
      if (antre.length >= 12) { clearTimeout(jadwalBatch); jalankanBatch(); }
      else if (!jadwalBatch) jadwalBatch = setTimeout(jalankanBatch, 0);
    });
  }

  /**
   * Panggil aksi. opsi: { ttl (ms, baca dari cache bila masih segar), fresh (abaikan cache), invalidate: [prefiks…] }
   * Tidak pernah melempar galat; selalu mengembalikan { ok, data, message }.
   */
  API.call = function (a, d, op) {
    op = op || {}; d = d || {};
    const baca = (op.baca || isBaca(a)) && !op.tulis;
    if (!baca) {
      epoch++;
      return kirim({ action: a, data: d, token: API.token() }).then(r => {
        tanganiStatus(r);
        if (r.ok && op.invalidate) API.invalidate(...op.invalidate);
        return r;
      });
    }
    const k = kunci(a, d);
    if (!op.fresh && op.ttl) { const e = mem.get(k); if (e && Date.now() - e.t < op.ttl) return Promise.resolve({ ok: true, data: e.data, cached: true }); }
    const ik = epoch + '|' + k;
    if (inflight.has(ik)) return inflight.get(ik);
    const p = antreBaca(a, d).then(r => { if (r.ok) { mem.set(k, { t: Date.now(), data: r.data }); simpanCache(); } return r; });
    inflight.set(ik, p);
    p.finally(() => inflight.delete(ik));
    return p;
  };
  /**
   * Stale-while-revalidate: cb(data, dariCache) dipanggil seketika bila ada cache, lalu lagi bila data server berbeda.
   * Mengembalikan Promise respons server (atau cache bila masih segar).
   */
  API.swr = function (a, d, ttl, cb, onErr) {
    const e = mem.get(kunci(a, d));
    if (e) cb(e.data, true);
    if (e && Date.now() - e.t < (ttl || 30000)) return Promise.resolve({ ok: true, data: e.data, cached: true });
    const lama = e ? JSON.stringify(e.data) : null;
    return API.call(a, d, { fresh: true }).then(r => {
      if (r.ok) { if (JSON.stringify(r.data) !== lama) cb(r.data, false); }
      else if (!e && onErr) onErr(r);
      return r;
    });
  };
  /** Prefetch saat idle / hover: muat ke cache tanpa menampilkan. */
  API.prefetch = (calls, ttl) => calls.forEach(([a, d]) => { if (API.umur(a, d) > (ttl || 30000)) API.call(a, d, { fresh: true }); });

  /** GET publik (doGet) — tanpa token, untuk halaman publik. */
  API.get = async function (a, params, ttl) {
    const d = params || {}, k = kunci(a, d), e = mem.get(k);
    if (e && Date.now() - e.t < (ttl || 60000)) return { ok: true, data: e.data, cached: true };
    let r;
    if (API.lokal()) { await tunda(80); r = JSON.parse(G.GAS_LOCAL.get(Object.assign({ action: a }, d))); }
    else {
      try {
        const q = new URLSearchParams(Object.assign({ action: a }, d)).toString();
        const res = await fetch(G.GAS_URL + '?' + q, { redirect: 'follow' });
        r = await res.json();
      } catch (err) { return { ok: false, data: { kode: 'JARINGAN' }, message: 'Koneksi ke server bermasalah. Coba lagi.' }; }
    }
    if (r.ok) { mem.set(k, { t: Date.now(), data: r.data }); simpanCache(); }
    return r;
  };
  /** Pemanasan server (cold start GAS) — dipanggil saat halaman login dibuka. */
  API.ping = () => { if (API.konfigValid()) API.get('ping', {}, 1).catch(() => { }); };

  G.API = API;
})(window);
