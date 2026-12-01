/* =====================================================================
   ui.js — Ikon garis (gaya Lucide, stroke 1.75), format Indonesia, toast, modal, drawer,
   konfirmasi, tabel, grafik SVG ringan, CSV, QR. Tanpa pustaka (QR memakai qrcode-generator bila termuat).
   ===================================================================== */
(function (G) {
  'use strict';
  const P = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
    userPlus: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1"/><path d="M19 8v6M22 11h-6"/>',
    userCheck: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1"/><path d="m16 11 2 2 4-4"/>',
    grad: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2.5 9 2.5 12 0v-5"/><path d="M22 10v6"/>',
    book: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h6"/>',
    filePlus: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M12 18v-6M9 15h6"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
    scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    shieldCheck: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    unlock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
    login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5M15 12H3"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    plusCircle: '<circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    xCircle: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    chevR: '<path d="m9 18 6-6-6-6"/>', chevL: '<path d="m15 18-6-6 6-6"/>', chevD: '<path d="m6 9 6 6 6-6"/>', chevU: '<path d="m18 15-6-6-6 6"/>',
    arrowR: '<path d="M5 12h14M12 5l7 7-7 7"/>', arrowL: '<path d="M19 12H5M12 19l-7-7 7-7"/>', arrowUp: '<path d="M12 19V5M5 12l7-7 7 7"/>', arrowDown: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    more: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
    printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    wa: '<path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M9.9 4.2A10 10 0 0 1 12 4c7 0 10 8 10 8a13 13 0 0 1-1.7 2.7M6.6 6.6A13.5 13.5 0 0 0 2 12s3 8 10 8a9.7 9.7 0 0 0 5.4-1.6"/><path d="m2 2 20 20M14.1 14.1a3 3 0 1 1-4.2-4.2"/>',
    refresh: '<path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/>',
    filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 16v-4M12 16V8M17 16v-7"/>',
    pie: '<path d="M21.2 15.9A10 10 0 1 1 8 2.8"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
    trend: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
    grid: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h6"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.5 13 17 22l-5-3-5 3 1.5-9"/>',
    star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    news: '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2zm0 0a2 2 0 0 1-2-2v-9h4"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    video: '<rect x="2" y="5" width="15" height="14" rx="2"/><path d="m22 8-5 4 5 4z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    external: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
    sparkles: '<path d="M12 3l1.9 5.8L20 10.7l-5.8 1.9L12 18.4l-1.9-5.8L4.3 10.7l5.8-1.9z"/><path d="M5 3v4M3 5h4M19 17v4M17 19h4"/>',
    volume: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
    volumeX: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6M16 9l6 6"/>',
    wifiOff: '<path d="m2 2 20 20M8.5 16.4a5 5 0 0 1 7 0M2 8.8a15 15 0 0 1 4.2-2.6M10.7 5.1A15 15 0 0 1 22 8.8M5 12.9a10 10 0 0 1 5.2-2.7M16.8 13.5A10 10 0 0 0 19 12.9M12 20h.01"/>',
    idCard: '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2"/><path d="M14 10h4M14 14h4M5.5 16a3 3 0 0 1 5 0"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    archive: '<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/>',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.7 2.7L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/>',
    pen: '<path d="m12 19 7-7 3 3-7 7z"/><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18z"/><path d="m2 2 7.6 7.6"/><circle cx="11" cy="11" r="2"/>',
    building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
    school: '<path d="M14 22v-4a2 2 0 1 0-4 0v4"/><path d="m18 10 4 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8l4-2"/><path d="M18 5v17M4 6l8-4 8 4M6 5v17"/><circle cx="12" cy="9" r="2"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
    kanban: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 7v7M12 7v4M16 7v9"/>',
    smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
    heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9z"/>',
    megaphone: '<path d="m3 11 18-5v12L3 14z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    tag: '<path d="M12 2H2v10l9.3 9.3a1 1 0 0 0 1.4 0l8.6-8.6a1 1 0 0 0 0-1.4z"/><circle cx="7" cy="7" r="1.5"/>',
    merge: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 21V9a9 9 0 0 0 9 9"/>'
  };
  const ic = (n, cls) => '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || P.info) + '</svg>';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ---------- format ---------- */
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const BLNP = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const keDate = v => { if (!v) return null; if (v instanceof Date) return v; const s = String(v); const d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(s + 'T00:00:00') : new Date(s); return isNaN(d) ? null : d; };
  const fmt = {
    tgl: v => { const d = keDate(v); return d ? d.getDate() + ' ' + BLN[d.getMonth()] + ' ' + d.getFullYear() : (v || '-'); },
    tglP: v => { const d = keDate(v); return d ? d.getDate() + ' ' + BLNP[d.getMonth()] + ' ' + d.getFullYear() : (v || '-'); },
    hariTgl: v => { const d = keDate(v); return d ? HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BLNP[d.getMonth()] + ' ' + d.getFullYear() : '-'; },
    jam: v => { const d = keDate(v); return d ? String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0') : '-'; },
    tglJam: v => { const d = keDate(v); return d ? fmt.tgl(d) + ', ' + fmt.jam(d) : '-'; },
    angka: v => Number(v || 0).toLocaleString('id-ID'),
    des: (v, n) => Number(v || 0).toLocaleString('id-ID', { minimumFractionDigits: n == null ? 1 : n, maximumFractionDigits: n == null ? 1 : n }),
    rel: v => {
      const d = keDate(v); if (!d) return '-'; const s = (Date.now() - d.getTime()) / 1000;
      if (s < 60) return 'baru saja'; if (s < 3600) return Math.floor(s / 60) + ' menit lalu'; if (s < 86400) return Math.floor(s / 3600) + ' jam lalu';
      if (s < 172800) return 'kemarin'; return fmt.tgl(d);
    },
    hari: n => ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'][Number(n)] || '-',
    isoHariIni: () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
    bulanNama: m => BLNP[Number(m) - 1] || ''
  };
  const inisial = n => String(n || '?').trim().split(/\s+/).filter(w => !/^(ust|ustadz|ustadzah|bapak|ibu|h\.|hj\.)\.?$/i.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';

  /* ---------- toast ---------- */
  function toast(msg, jenis, ms) {
    let w = document.getElementById('toasts');
    if (!w) { w = document.createElement('div'); w.id = 'toasts'; w.setAttribute('role', 'status'); w.setAttribute('aria-live', 'polite'); document.body.appendChild(w); }
    const t = document.createElement('div');
    t.className = 'toast ' + (jenis || '');
    const ik = { ok: 'checkCircle', err: 'xCircle', warn: 'alert' }[jenis] || 'info';
    t.innerHTML = ic(ik, 'sm') + '<div>' + esc(msg) + '</div><button class="x" aria-label="Tutup">' + ic('x', 'sm') + '</button>';
    t.querySelector('.x').onclick = () => t.remove();
    w.appendChild(t);
    setTimeout(() => t.remove(), ms || (jenis === 'err' ? 6000 : 3500));
  }
  const hasil = (r, okMsg) => { toast(r && r.ok ? (r.message || okMsg || 'Tersimpan.') : ((r && r.message) || 'Gagal.'), r && r.ok ? 'ok' : 'err'); return !!(r && r.ok); };

  /* ---------- modal / drawer / konfirmasi ---------- */
  let tumpuk = 0;
  function modal({ judul, isi, kaki, ukuran, drawer, onTutup }) {
    const ov = document.createElement('div');
    ov.className = 'overlay' + (drawer ? ' kanan' : '');
    ov.innerHTML = '<div class="' + (drawer ? 'drawer' : 'modal ' + (ukuran || '')) + '" role="dialog" aria-modal="true" aria-label="' + esc(judul) + '">' +
      '<div class="modal-head"><h3>' + esc(judul) + '</h3><button class="btn btn-ghost btn-icon btn-sm" data-tutup aria-label="Tutup">' + ic('x') + '</button></div>' +
      '<div class="modal-body" style="' + (drawer ? 'flex:1' : '') + '">' + (isi || '') + '</div>' + (kaki ? '<div class="modal-foot">' + kaki + '</div>' : '') + '</div>';
    document.body.appendChild(ov); tumpuk++;
    document.body.style.overflow = 'hidden';
    const fokusLama = document.activeElement;
    const tutup = () => { if (!ov.isConnected) return; ov.remove(); tumpuk--; if (!tumpuk) document.body.style.overflow = ''; document.removeEventListener('keydown', esc_); if (fokusLama && fokusLama.focus) fokusLama.focus(); if (onTutup) onTutup(); };
    const esc_ = e => { if (e.key === 'Escape') tutup(); };
    document.addEventListener('keydown', esc_);
    ov.addEventListener('mousedown', e => { if (e.target === ov) tutup(); });
    ov.querySelector('[data-tutup]').onclick = tutup;
    setTimeout(() => { const f = ov.querySelector('input:not([type=hidden]),select,textarea,button.btn-primary'); if (f) f.focus(); }, 50);
    return { el: ov, body: ov.querySelector('.modal-body'), tutup };
  }
  function konfirmasi(html, op) {
    op = op || {};
    return new Promise(res => {
      let jawab = false;
      const m = modal({ judul: op.judul || 'Konfirmasi', ukuran: 'sm', isi: '<div style="line-height:1.6">' + html + '</div>', onTutup: () => res(jawab),
        kaki: '<button class="btn btn-outline" data-batal>Batal</button><button class="btn ' + (op.bahaya ? 'btn-accent' : 'btn-primary') + '" data-ya>' + esc(op.ok || 'Ya, lanjutkan') + '</button>' });
      m.el.querySelector('[data-batal]').onclick = () => m.tutup();
      m.el.querySelector('[data-ya]').onclick = () => { jawab = true; m.tutup(); };
    });
  }
  /** Tanya teks / PIN. */
  function tanya(label, op) {
    op = op || {};
    return new Promise(res => {
      let nilai = null;
      const m = modal({ judul: op.judul || 'Masukkan data', ukuran: 'sm', onTutup: () => res(nilai),
        isi: (op.info ? '<p class="muted small mb-16">' + op.info + '</p>' : '') + '<div class="field"><label>' + esc(label) + '</label>' +
          (op.textarea ? '<textarea class="textarea" data-in></textarea>' : '<input class="input" data-in type="' + (op.type || 'text') + '" ' + (op.pola ? 'inputmode="numeric" maxlength="6" autocomplete="one-time-code"' : '') + ' autocomplete="off">') + '</div>',
        kaki: '<button class="btn btn-outline" data-batal>Batal</button><button class="btn btn-primary" data-ya>' + esc(op.ok || 'Simpan') + '</button>' });
      const inp = m.el.querySelector('[data-in]');
      const ok = () => { if (op.wajib !== false && !inp.value.trim()) { inp.focus(); return; } nilai = inp.value.trim(); m.tutup(); };
      m.el.querySelector('[data-batal]').onclick = () => m.tutup();
      m.el.querySelector('[data-ya]').onclick = ok;
      inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !op.textarea) ok(); });
    });
  }
  async function sibuk(btn, fn) {
    if (!btn) return fn();
    const h = btn.innerHTML; btn.classList.add('loading'); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>' + (btn.dataset.sibuk || 'Memproses…');
    try { return await fn(); } finally { btn.classList.remove('loading'); btn.disabled = false; btn.innerHTML = h; }
  }

  /* ---------- form ---------- */
  function dataForm(f) {
    const o = {};
    $$('input,select,textarea', f).forEach(el => {
      if (!el.name) return;
      if (el.type === 'checkbox') o[el.name] = el.checked;
      else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
      else o[el.name] = el.value.trim();
    });
    return o;
  }
  function isiForm(f, o) { $$('input,select,textarea', f).forEach(el => { if (!el.name || o[el.name] === undefined) return; if (el.type === 'checkbox') el.checked = o[el.name] === true || /^(ya|true|1|aktif)$/i.test(o[el.name]); else el.value = o[el.name]; }); }
  /** Validasi sederhana: atribut required/pattern + pesan di bawah kolom. */
  function validasi(f) {
    let ok = true, pertama = null;
    $$('.field', f).forEach(fd => {
      const el = fd.querySelector('input,select,textarea'); if (!el) return;
      const valid = el.checkValidity();
      fd.classList.toggle('invalid', !valid);
      let m = fd.querySelector('.err-msg');
      if (!valid) { if (!m) { m = document.createElement('div'); m.className = 'err-msg'; fd.appendChild(m); } m.textContent = el.dataset.pesan || el.validationMessage; ok = false; if (!pertama) pertama = el; }
    });
    if (pertama) pertama.focus();
    return ok;
  }
  const opsi = (list, pilih, kosong) => (kosong !== undefined ? '<option value="">' + esc(kosong) + '</option>' : '') + list.map(o => { const v = Array.isArray(o) ? o[0] : (o.v !== undefined ? o.v : o); const l = Array.isArray(o) ? o[1] : (o.l !== undefined ? o.l : o); return '<option value="' + esc(v) + '"' + (String(v) === String(pilih) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('');

  /* ---------- komponen HTML ---------- */
  const STATUS_BADGE = {
    MASUK: 'info', VERIFIKASI: 'warn', PERBAIKAN: 'accent', DITERIMA: 'ok', DITOLAK: 'err', TUNGGU: '',
    HADIR: 'ok', TERLAMBAT: 'warn', SAKIT: 'info', IZIN: '', ALPA: 'err',
    Aktif: 'ok', Nonaktif: '', Antri: 'warn', Terkirim: 'ok', Gagal: 'err', Batal: '', Kedaluwarsa: '',
    DRAF: '', MENUNGGU_TTD: 'warn', TERBIT: 'ok', DITARIK: 'err', USULAN: 'info', DITERAPKAN: 'ok', DIBUANG: '', PROSES: 'warn', ANTRI: 'warn', GAGAL: 'err',
    AKTIF: 'ok', SELESAI: '', BERJALAN: 'warn', Berjalan: 'warn', Selesai: 'ok', Dihentikan: 'err'
  };
  const LABEL = { MASUK: 'Masuk', VERIFIKASI: 'Verifikasi', PERBAIKAN: 'Perlu Perbaikan', DITERIMA: 'Diterima', DITOLAK: 'Ditolak', TUNGGU: 'Daftar Tunggu', MENUNGGU_TTD: 'Menunggu TTD', DRAF: 'Draf', TERBIT: 'Terbit', DITARIK: 'Ditarik', HADIR: 'Hadir', TERLAMBAT: 'Terlambat', SAKIT: 'Sakit', IZIN: 'Izin', ALPA: 'Alpa' };
  const badge = (s, label) => '<span class="badge ' + (STATUS_BADGE[s] || '') + '">' + esc(label || LABEL[s] || s || '-') + '</span>';
  const skeleton = (n, tinggi) => '<div class="card">' + '<div class="skeleton sk-title"></div>' + Array.from({ length: n || 4 }, () => '<div class="skeleton sk-line" style="' + (tinggi ? 'height:' + tinggi + 'px' : '') + '"></div>').join('') + '</div>';
  const kosong = (ikon, judul, sub, aksi) => '<div class="empty"><div class="ic-box">' + ic(ikon || 'info', 'lg') + '</div><h4>' + esc(judul) + '</h4>' + (sub ? '<p class="small">' + esc(sub) + '</p>' : '') + (aksi ? '<div class="mt-16">' + aksi + '</div>' : '') + '</div>';
  const galat = (pesan, ulang) => '<div class="card"><div class="empty"><div class="ic-box accent">' + ic('wifiOff', 'lg') + '</div><h4>Data belum dapat dimuat</h4><p class="small">' + esc(pesan || 'Periksa koneksi lalu coba lagi.') + '</p>' + (ulang ? '<button class="btn btn-outline mt-16" data-ulang>' + ic('refresh', 'sm') + ' Coba lagi</button>' : '') + '</div></div>';
  /** Tabel: cols [{k, l, f(row,i) → html, cls, num}] */
  function tabel(cols, rows, op) {
    op = op || {};
    if (!rows || !rows.length) return op.kosong || kosong('list', 'Belum ada data', op.sub || '');
    return '<div class="table-wrap"><table class="table"><thead><tr>' + cols.map(c => '<th class="' + (c.cls || '') + '">' + esc(c.l) + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map((r, i) => '<tr' + (op.rowAttr ? ' ' + op.rowAttr(r) : '') + '>' + cols.map(c => '<td class="' + (c.cls || '') + '">' + (c.f ? c.f(r, i) : esc(r[c.k])) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  }
  function pager(total, hal, per, id) {
    const n = Math.max(1, Math.ceil(total / per));
    return '<div class="pager"><span>Menampilkan ' + Math.min(total, (hal - 1) * per + 1) + '–' + Math.min(total, hal * per) + ' dari ' + fmt.angka(total) + '</span><div class="row gap-8">' +
      '<button class="btn btn-outline btn-sm" data-hal="' + (hal - 1) + '" ' + (hal <= 1 ? 'disabled' : '') + ' data-pager="' + (id || '') + '">' + ic('chevL', 'sm') + '</button><span class="semi">' + hal + ' / ' + n + '</span>' +
      '<button class="btn btn-outline btn-sm" data-hal="' + (hal + 1) + '" ' + (hal >= n ? 'disabled' : '') + ' data-pager="' + (id || '') + '">' + ic('chevR', 'sm') + '</button></div></div>';
  }

  /* ---------- grafik SVG (selalu disertai angka) ---------- */
  function grafikBatang(data, op) {
    op = op || {}; const W = 560, H = op.tinggi || 220, pad = 28, max = Math.max(op.max || 0, ...data.map(d => d.v), 1), bw = (W - pad) / Math.max(data.length, 1);
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + (H + 40) + '" role="img" aria-label="' + esc(op.label || 'Grafik') + '">' +
      data.map((d, i) => {
        const h = Math.max(2, (d.v / max) * H), x = pad / 2 + i * bw + bw * .18, w = bw * .64, y = H - h + 18;
        return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="' + (d.c || 'var(--primary)') + '"><title>' + esc(d.l + ': ' + d.v + (op.suffix || '')) + '</title></rect>' +
          '<text x="' + (x + w / 2) + '" y="' + (y - 6) + '" text-anchor="middle" style="font-weight:600;fill:var(--text)">' + esc(op.fmt ? op.fmt(d.v) : d.v + (op.suffix || '')) + '</text>' +
          '<text x="' + (x + w / 2) + '" y="' + (H + 36) + '" text-anchor="middle">' + esc(d.l) + '</text>';
      }).join('') + '</svg>';
  }
  function grafikDonat(data, op) {
    op = op || {}; const tot = data.reduce((s, d) => s + d.v, 0) || 1, R = 42, C = 2 * Math.PI * R; let off = 0;
    const segs = data.map(d => { const len = d.v / tot * C, s = '<circle r="' + R + '" cx="60" cy="60" fill="none" stroke="' + d.c + '" stroke-width="16" stroke-dasharray="' + len + ' ' + (C - len) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 60 60)"><title>' + esc(d.l + ': ' + d.v) + '</title></circle>'; off += len; return s; }).join('');
    return '<div class="row gap-24 wrap"><svg viewBox="0 0 120 120" width="' + (op.ukuran || 140) + '" height="' + (op.ukuran || 140) + '" role="img" aria-label="' + esc(op.label || 'Grafik donat') + '"><circle r="' + R + '" cx="60" cy="60" fill="none" stroke="var(--border-2)" stroke-width="16"/>' + segs +
      '<text x="60" y="58" text-anchor="middle" style="font-size:20px;font-weight:700;fill:var(--text)">' + esc(op.tengah != null ? op.tengah : tot) + '</text><text x="60" y="74" text-anchor="middle" style="font-size:9px;fill:var(--text-2)">' + esc(op.sub || 'TOTAL') + '</text></svg>' +
      '<div class="legend grow">' + data.map(d => '<div class="li"><span class="sw" style="background:' + d.c + '"></span>' + esc(d.l) + '<span class="v">' + d.v + ' <span class="muted xs">(' + Math.round(d.v / tot * 100) + '%)</span></span></div>').join('') + '</div></div>';
  }
  function grafikGaris(nilai, op) {
    op = op || {}; const W = 560, H = 160, n = nilai.length; if (!n) return '';
    const min = Math.min(...nilai.map(p => p.v), op.min != null ? op.min : Infinity), max = Math.max(...nilai.map(p => p.v), 1), rg = max - min || 1;
    const pts = nilai.map((p, i) => [n === 1 ? W / 2 : i * (W / (n - 1)), H - ((p.v - min) / rg) * (H - 20) - 10]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + (H + 4) + '" role="img" aria-label="' + esc(op.label || 'Tren') + '"><defs><linearGradient id="gg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0B7A2B" stop-opacity=".25"/><stop offset="1" stop-color="#0B7A2B" stop-opacity="0"/></linearGradient></defs>' +
      [0.25, 0.5, 0.75].map(f => '<line x1="0" x2="' + W + '" y1="' + H * f + '" y2="' + H * f + '" stroke="var(--border)" stroke-dasharray="4 4"/>').join('') +
      '<path d="' + d + ' L' + pts[n - 1][0] + ' ' + H + ' L' + pts[0][0] + ' ' + H + ' Z" fill="url(#gg)"/><path d="' + d + '" fill="none" stroke="var(--primary)" stroke-width="3" stroke-linejoin="round"/>' +
      pts.map((p, i) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i === n - 1 ? 5 : 0) + '" fill="var(--primary)"><title>' + esc(nilai[i].l + ': ' + nilai[i].v) + '</title></circle>').join('') + '</svg>';
  }

  /* ---------- unduh & cetak ---------- */
  function unduhCsv(nama, cols, rows) {
    const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const isi = [cols.map(c => q(c.l)).join(';')].concat(rows.map(r => cols.map(c => q(c.csv ? c.csv(r) : r[c.k])).join(';'))).join('\r\n');
    unduhBlob(nama.replace(/[^\w.-]+/g, '_') + '.csv', new Blob(['﻿' + isi], { type: 'text/csv;charset=utf-8' }));
  }
  function unduhBlob(nama, blob) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  /** QR SVG (pustaka qrcode-generator, dimuat dari jsDelivr dengan versi dipin). */
  function qrSvg(teks, sel) {
    if (typeof G.qrcode !== 'function') return '<div class="muted xs center" style="padding:8px">QR memuat…</div>';
    const q = G.qrcode(0, 'M'); q.addData(String(teks)); q.make();
    return q.createSvgTag({ cellSize: sel || 3, margin: 0, scalable: true });
  }
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms || 250); }; };
  /** Baca berkas sebagai base64 tanpa prefiks data:. */
  const bacaBase64 = file => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(file); });
  const bacaTeks = file => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsText(file); });
  /** Pengurai CSV (koma / titik koma, tanda kutip). */
  function parseCsv(teks) {
    teks = teks.replace(/^﻿/, '');
    const baris1 = teks.split(/\r?\n/)[0] || '', pemisah = (baris1.match(/;/g) || []).length > (baris1.match(/,/g) || []).length ? ';' : (baris1.indexOf('\t') > -1 ? '\t' : ',');
    const rows = []; let row = [], cell = '', kutip = false;
    for (let i = 0; i < teks.length; i++) {
      const c = teks[i];
      if (kutip) { if (c === '"') { if (teks[i + 1] === '"') { cell += '"'; i++; } else kutip = false; } else cell += c; }
      else if (c === '"') kutip = true;
      else if (c === pemisah) { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(x => String(x).trim() !== ''));
  }

  G.UI = { ic, esc, $, $$, fmt, inisial, toast, hasil, modal, konfirmasi, tanya, sibuk, dataForm, isiForm, validasi, opsi, badge, LABEL, skeleton, kosong, galat, tabel, pager, grafikBatang, grafikDonat, grafikGaris, unduhCsv, unduhBlob, qrSvg, debounce, bacaBase64, bacaTeks, parseCsv };
})(window);
