/* dokumen.js — Persuratan lembaga (gas-doc-engine): buat dokumen dari template Google Docs (form isian otomatis
   dari placeholder), persetujuan pejabat (Google + PIN, massal satu PIN), bypass beralasan, terbit ber-QR,
   tarik, unduh PDF/Word, kelola template & pejabat penanda tangan. */
(function () {
  'use strict';
  const { ic, esc, fmt, badge, toast } = UI;
  let tab = 'dokumen', filter = '';

  App.view('dokumen', {
    judul: 'Dokumen & Surat', prefetch: () => [['de.list', {}]],
    render(el, p) {
      if (p[0] === 'baru') { tab = 'dokumen'; setTimeout(() => formBuat(), 30); }
      else if (['template', 'pejabat', 'dokumen'].indexOf(p[0]) > -1) tab = p[0];
      const kelola = App.punya('dokumen', 'K');
      const tabs = [['dokumen', 'Dokumen', 'file']].concat(kelola ? [['template', 'Template & Kop', 'layers'], ['pejabat', 'Pejabat Penanda Tangan', 'pen']] : []);
      el.innerHTML = App.kepala('Dokumen & Surat', 'Surat resmi dengan kop per jenjang, nomor otomatis, tanda tangan elektronik (Google + PIN), dan QR verifikasi keaslian.',
        kelola ? '<button class="btn btn-primary" data-buat>' + ic('filePlus', 'sm') + ' Buat Dokumen</button>' : '') +
        '<div class="tabs">' + tabs.map(t => '<button class="' + (t[0] === tab ? 'on' : '') + '" data-tab="' + t[0] + '">' + ic(t[2], 'sm') + ' ' + t[1] + '</button>').join('') + '</div><div data-isi></div>';
      App.klik(el, { '[data-tab]': b => App.go('#/dokumen/' + b.dataset.tab), '[data-buat]': () => formBuat() });
      const isi = el.querySelector('[data-isi]');
      if (tab === 'template') daftarTemplate(isi); else if (tab === 'pejabat') daftarPejabat(isi); else daftarDok(isi);
    }
  });

  function daftarDok(isi) {
    const muat = fresh => App.muat(isi, [['de.list', {}]], ([d]) => {
      const st = [['', 'Semua'], ['MENUNGGU_TTD', 'Menunggu TTD'], ['DRAF', 'Draf'], ['TERBIT', 'Terbit'], ['DITARIK', 'Ditarik']];
      const saya = d.rows.filter(r => r.perluSaya), rows = d.rows.filter(r => !filter || r.status === filter);
      isi.innerHTML = (saya.length ? '<div class="alert warn mb-16">' + ic('pen') + '<div class="grow"><b>' + saya.length + ' dokumen menunggu tanda tangan Anda</b>Setujui sekaligus dengan satu kali PIN.</div><button class="btn btn-primary btn-sm" data-setujui-semua>' + ic('check', 'sm') + ' Setujui semua (' + saya.length + ')</button></div>' : '') +
        '<div class="toolbar"><div class="seg">' + st.map(s => '<button class="' + (s[0] === filter ? 'on' : '') + '" data-st="' + s[0] + '">' + s[1] + '</button>').join('') + '</div></div>' +
        UI.tabel([{ l: 'Nomor', f: r => r.nomor ? '<span class="mono semi">' + esc(r.nomor) + '</span>' : '<span class="muted xs">(diisi saat terbit)</span>' }, { l: 'Perihal', f: r => '<b>' + esc(r.perihal) + '</b><div class="xs muted">' + esc(r.template) + ' · ' + esc(r.jenjang) + '</div>' },
          { l: 'Penanda tangan', f: r => r.penandatangan.map(s => '<div class="xs">' + (s.status === 'DISETUJUI' ? '<span class="text-ok">' + ic('check', 'sm') + '</span>' : '<span class="muted">' + ic('clock', 'sm') + '</span>') + ' ' + esc(s.nama) + '</div>').join('') || '<span class="muted xs">—</span>' },
          { l: 'Status', f: r => badge(r.status) + (r.perluSaya ? ' <span class="badge accent">perlu TTD Anda</span>' : '') }, { l: 'Dibuat', f: r => '<span class="small">' + fmt.tgl(r.dibuat) + '</span>' },
          { l: '', cls: 't-act', f: r => (r.pdf ? '<a class="btn btn-outline btn-xs" href="' + esc(r.pdf) + '" target="_blank" rel="noopener">' + ic('download', 'sm') + ' PDF</a> ' : '') + '<button class="btn btn-ghost btn-sm" data-detail="' + r.id + '">Detail</button>' }], rows, { kosong: UI.kosong('file', 'Belum ada dokumen', 'Buat dokumen dari template yang tersedia.') });
      App.klik(isi, {
        '[data-st]': b => { filter = b.dataset.st; muat(); }, '[data-detail]': b => detail(b.dataset.detail, () => muat(true)),
        '[data-setujui-semua]': async () => { const pin = await UI.tanya('PIN tanda tangan (6 digit)', { judul: 'Setujui ' + saya.length + ' dokumen', type: 'password', pola: true, ok: 'Setujui' }); if (!pin) return; const r = await API.call('de.setujui', { ids: saya.map(s => s.id), pin }, { invalidate: ['de.', 'boot'] }); if (UI.hasil(r)) { prosesLatar(); muat(true); } }
      });
    }, { ttl: 15000, fresh });
    muat();
  }
  /** Penerbitan (render PDF) berjalan di latar belakang — klien memicu tanpa menunggu. */
  function prosesLatar() { API.call('de.proses', {}).then(r => { if (r.ok && r.data.diproses) { toast(r.data.diproses + ' dokumen terbit.', 'ok'); API.invalidate('de.'); if (App.rute.id === 'dokumen') App.segarkan(); } }); }

  function detail(id, setelah) {
    const m = UI.modal({ judul: 'Detail Dokumen', drawer: true, isi: UI.skeleton(6).replace('class="card"', 'class=""') });
    API.call('de.get', { id }, { fresh: true }).then(r => {
      if (!r.ok) { m.body.innerHTML = UI.galat(r.message); return; }
      const d = r.data, kelola = App.punya('dokumen', 'K'), sup = App.peran('SUPER_ADMIN');
      const baris = (l, v) => '<div class="row between" style="padding:9px 0;border-bottom:1px solid var(--border-2)"><span class="muted small">' + esc(l) + '</span><b class="right small wrap-any" style="max-width:65%">' + esc(v || '-') + '</b></div>';
      m.body.innerHTML = '<div class="row between mb-16"><div><h3>' + esc(d.perihal) + '</h3><div class="muted small">' + esc(d.template) + ' · ' + esc(d.jenjang) + '</div></div>' + badge(d.status) + '</div>' +
        (d.status === 'MENUNGGU_TTD' && d.penandatangan.every(s => s.status === 'DISETUJUI') ? '<div class="alert info mb-16">' + ic('refresh') + '<div><b>Sedang diterbitkan</b>PDF, nomor, dan QR sedang dibuat di latar belakang' + (d.antrean && d.antrean.galat ? ' · galat terakhir: ' + esc(d.antrean.galat) : '') + '.</div></div>' : '') +
        (d.status === 'DITARIK' ? '<div class="alert err mb-16">' + ic('xCircle') + '<div><b>Ditarik</b>' + esc(d.alasan) + '</div></div>' : '') +
        baris('Nomor', d.nomor || '(diisi server saat terbit)') + baris('Terbit', d.terbit ? fmt.tglJam(d.terbit) : '-') + (d.kode ? baris('Kode verifikasi', d.kode) : '') + baris('Dibuat oleh', d.oleh) +
        '<h4 class="mt-24 mb-8">Isian</h4>' + Object.keys(d.data).map(k => baris(k.replace(/_/g, ' '), d.data[k])).join('') +
        '<h4 class="mt-24 mb-8">Penanda tangan</h4><div class="list">' + (d.penandatangan.map(s => '<div class="item"><span class="ic-box sm ' + (s.status === 'DISETUJUI' ? '' : 'warn') + '">' + ic(s.status === 'DISETUJUI' ? 'check' : 'clock', 'sm') + '</span><div class="grow"><div class="t small">' + esc(s.nama) + '</div><div class="s">' + esc(s.jabatan) + (s.waktu ? ' · ' + fmt.tglJam(s.waktu) + ' · ' + esc(s.metode) : '') + '</div></div></div>').join('') || '<p class="muted small">Tanpa tanda tangan.</p>') + '</div>' +
        '<div class="row wrap gap-8 mt-24">' +
        (d.pdf ? '<a class="btn btn-primary btn-sm" href="' + esc(d.pdf) + '" target="_blank" rel="noopener">' + ic('download', 'sm') + ' Unduh PDF</a>' : '') + (d.docx ? '<a class="btn btn-outline btn-sm" href="' + esc(d.docx) + '" target="_blank" rel="noopener">' + ic('file', 'sm') + ' Word (.docx)</a>' : '') +
        (d.kode ? '<a class="btn btn-outline btn-sm" href="verifikasi.html?k=' + esc(d.kode) + '" target="_blank" rel="noopener">' + ic('shieldCheck', 'sm') + ' Cek verifikasi</a>' : '') +
        (d.status === 'DRAF' && kelola ? '<button class="btn btn-primary btn-sm" data-ajukan>' + ic('send', 'sm') + ' Ajukan tanda tangan</button>' : '') +
        (d.status === 'MENUNGGU_TTD' && d.penandatangan.some(s => s.status !== 'DISETUJUI') ? '<button class="btn btn-primary btn-sm" data-setujui>' + ic('pen', 'sm') + ' Setujui (PIN)</button>' + (sup ? '<button class="btn btn-outline btn-sm" data-bypass>Bypass…</button>' : '') : '') +
        (kelola && d.status !== 'DITARIK' ? '<button class="btn btn-danger btn-sm" data-tarik>' + ic('xCircle', 'sm') + ' Tarik</button>' : '') + '</div>';
      const selesai = async (res) => { if (UI.hasil(res)) { m.tutup(); API.invalidate('de.', 'boot'); prosesLatar(); setelah && setelah(); } };
      App.klik(m.body, {
        '[data-ajukan]': async b => selesai(await UI.sibuk(b, () => API.call('de.ajukan', { id }))),
        '[data-setujui]': async () => { const pin = await UI.tanya('PIN tanda tangan (6 digit)', { judul: 'Setujui dokumen', type: 'password', pola: true, ok: 'Setujui' }); if (pin) selesai(await API.call('de.setujui', { id, pin })); },
        '[data-bypass]': async () => { const a = await UI.tanya('Alasan bypass (wajib, tercatat di log audit)', { judul: 'Bypass persetujuan', textarea: true, ok: 'Bypass' }); if (a) selesai(await API.call('de.bypass', { id, alasan: a })); },
        '[data-tarik]': async () => { const a = await UI.tanya('Alasan penarikan', { judul: 'Tarik dokumen', textarea: true, ok: 'Tarik', info: 'Verifikasi QR akan menampilkan status DITARIK. Draf baru dapat dibuat untuk revisi.' }); if (a) selesai(await API.call('de.tarik', { id, alasan: a, draftBaru: d.status === 'TERBIT' })); }
      });
    });
  }

  async function formBuat() {
    const [rt, rp] = await Promise.all([API.call('de.listTemplate', {}), API.call('de.listPejabat', {})]);
    if (!rt.ok) return toast(rt.message, 'err');
    const tpl = rt.data, pj = (rp.data || []).filter(p => p.Aktif !== 'TIDAK');
    if (!tpl.length) return toast('Belum ada template. Daftarkan template Google Docs di tab Template.', 'warn');
    let pilih = tpl[0], murid = null;
    const m = UI.modal({ judul: 'Buat Dokumen', ukuran: 'lg', isi: '<div data-f></div>', kaki: '<button class="btn btn-outline" data-draf>Simpan draf</button><button class="btn btn-primary" data-ajukan>' + ic('send', 'sm') + ' Simpan & ajukan TTD</button>' });
    const gambarForm = () => {
      const bidang = pilih.Bidang, adaMurid = bidang.some(b => b.tipe === 'murid'), lain = bidang.filter(b => b.tipe !== 'murid');
      m.el.querySelector('[data-f]').innerHTML = '<form novalidate><div class="form-grid two"><div class="field"><label>Template</label><select class="select" data-tpl>' + UI.opsi(tpl.map(t => [t.TemplateID, t.Nama + ' (v' + t.Versi + ')']), pilih.TemplateID) + '</select></div>' +
        '<div class="field"><label>Jenjang (kop & format nomor)</label><select class="select" name="jenjang" required>' + App.pilihJenjang(pilih.Jenjang || 'MI') + '</select></div>' +
        '<div class="field full"><label>Perihal / judul arsip</label><input class="input" name="perihal" value="' + esc(pilih.Nama) + '"></div>' +
        (adaMurid ? '<div class="field full"><label>Murid (isian data murid otomatis)</label><div class="row gap-8"><input class="input" data-cari-murid placeholder="Ketik nama / NIS lalu pilih…" value="' + esc(murid ? murid.Nama + ' · ' + murid.NIS : '') + '"><span class="badge ' + (murid ? 'ok' : '') + '" data-mrd>' + (murid ? 'terpilih' : 'belum') + '</span></div><div class="list mt-8" data-hasil-murid></div></div>' : '') +
        '</div>' + App.formHtml(lain.map(b => ({ name: 'f_' + b.kunci, label: b.label, type: b.tipe === 'date' ? 'date' : b.tipe === 'number' ? 'number' : b.tipe === 'textarea' ? 'textarea' : 'text', required: b.wajib, value: b.bawaan, full: b.tipe === 'textarea' }))) +
        (pilih.SlotTtd.length ? '<h4 class="mt-24 mb-8">Penanda tangan</h4><div class="form-grid two">' + pilih.SlotTtd.map(s => '<div class="field"><label>' + esc(s.label) + '</label><select class="select" name="ttd_' + s.slot + '" required>' + UI.opsi(pj.map(p => [p.PejabatID, p.Nama + ' — ' + p.Jabatan + (p.PinAda ? '' : ' (PIN belum diatur)')]), '', '— Pilih pejabat —') + '</select></div>').join('') + '</div>' : '') +
        '<p class="xs muted mt-16">Nomor surat, tanggal terbit, kode verifikasi, dan QR diisi server saat dokumen terbit. Field baru cukup ditambahkan di Google Docs lalu "Pindai ulang".</p></form>';
      const s = m.el.querySelector('[data-tpl]'); s.onchange = () => { pilih = tpl.find(t => t.TemplateID === s.value); gambarForm(); };
      const cm = m.el.querySelector('[data-cari-murid]');
      if (cm) cm.addEventListener('input', UI.debounce(async () => {
        const q = cm.value.trim(); if (q.length < 2) return;
        const r = await API.call('murid.list', { status: 'Aktif' }, { ttl: 60000 });
        const hasil = (r.data || []).filter(x => (x.Nama + ' ' + x.NIS).toLowerCase().indexOf(q.toLowerCase()) > -1).slice(0, 6);
        m.el.querySelector('[data-hasil-murid]').innerHTML = hasil.map(x => '<button type="button" class="item white" data-mid="' + x.MuridID + '" style="cursor:pointer;text-align:left;border:1px solid var(--border)"><b class="small">' + esc(x.Nama) + '</b><span class="xs muted">' + esc(x.NIS) + ' · ' + esc(x.Kelas) + '</span></button>').join('');
        m.el.querySelectorAll('[data-mid]').forEach(b => b.onclick = () => { murid = hasil.find(x => x.MuridID === b.dataset.mid); gambarForm(); });
      }, 250));
    };
    gambarForm();
    const kirim = async (ajukan, b) => {
      const f = m.el.querySelector('form'); if (!UI.validasi(f)) return;
      if (pilih.Bidang.some(x => x.tipe === 'murid') && !murid) return toast('Pilih murid terlebih dahulu.', 'warn');
      const raw = UI.dataForm(f), data = {}; Object.keys(raw).forEach(k => { if (k.indexOf('f_') === 0) data[k.slice(2)] = raw[k]; });
      const ttd = pilih.SlotTtd.map(s => raw['ttd_' + s.slot]);
      const r = await UI.sibuk(b, () => API.call('de.buat', { templateId: pilih.TemplateID, jenjang: raw.jenjang, perihal: raw.perihal, data, muridId: murid ? murid.MuridID : '', penandatangan: ttd, ajukan }, { invalidate: ['de.', 'boot'] }));
      if (UI.hasil(r)) { m.tutup(); if (location.hash.indexOf('/baru') > -1) history.replaceState(null, '', '#/dokumen'); if (r.data && r.data.proses) prosesLatar(); App.segarkan(); }
    };
    m.el.querySelector('[data-draf]').onclick = e => kirim(false, e.currentTarget);
    m.el.querySelector('[data-ajukan]').onclick = e => kirim(true, e.currentTarget);
  }

  function daftarTemplate(isi) {
    const muat = fresh => App.muat(isi, [['de.listTemplate', {}]], ([rows]) => {
      isi.innerHTML = '<div class="alert info mb-16">' + ic('info') + '<div><b>Template = Google Docs dengan placeholder {{...}}</b>Kop otomatis: {{INSTITUSI_YAYASAN}}, {{INSTITUSI_NAMA}}, {{INSTITUSI_ALAMAT}}, {{LOGO}} (diambil dari Pengaturan Jenjang). Sistem: {{NOMOR}}, {{TANGGAL}}, {{QR}}, {{KODE_VERIFIKASI}}. Penanda tangan: {{NAMA_PEJABAT_1}}, {{JABATAN_1}}, {{NIP_1}}, {{QR_1}}. Data murid: {{NAMA_MURID}}, {{NIS}}, {{KELAS}}, {{TTL}}. Pengubah: |kapital, |tanggal:dd MMMM yyyy, |bawaan:teks, |terbilang.</div></div>' +
        '<div class="row end mb-16"><button class="btn btn-primary" data-daftar>' + ic('plus', 'sm') + ' Daftarkan template Google Docs</button></div>' +
        UI.tabel([{ l: 'Template', f: t => '<b>' + esc(t.Nama) + '</b><div class="xs muted">Kode ' + esc(t.Kode) + ' · versi ' + esc(t.Versi) + '</div>' }, { l: 'Isian form', f: t => t.Bidang.map(b => '<span class="badge mb-8">' + esc(b.label) + '</span>').join(' ') || '—' }, { l: 'Slot TTD', f: t => t.SlotTtd.length }, { l: 'Diperbarui', f: t => fmt.tgl(t.DiperbaruiPada) },
          { l: '', cls: 't-act', f: t => (t.Url ? '<a class="btn btn-outline btn-xs" href="' + esc(t.Url) + '" target="_blank" rel="noopener">' + ic('edit', 'sm') + ' Edit di Docs</a> ' : '') + '<button class="btn btn-ghost btn-xs" data-pindai="' + t.TemplateID + '">' + ic('refresh', 'sm') + ' Pindai ulang</button>' }], rows,
          { kosong: UI.kosong('layers', 'Belum ada template', 'Template bawaan dibuat otomatis saat setup di Google Apps Script. Anda juga bisa mendaftarkan Google Docs sendiri.') });
      App.klik(isi, {
        '[data-pindai]': async b => { const r = await UI.sibuk(b, () => API.call('de.pindai', { id: b.dataset.pindai }, { invalidate: ['de.'] })); if (UI.hasil(r)) muat(true); },
        '[data-daftar]': () => App.formModal({ judul: 'Daftarkan template', fields: [{ name: 'url', label: 'Tautan Google Docs', required: true, full: true, placeholder: 'https://docs.google.com/document/d/…' }, { name: 'nama', label: 'Nama template', required: true }, { name: 'kode', label: 'Kode (mis. SKA, UND)' }, { name: 'jenjang', label: 'Jenjang bawaan', type: 'select', options: (App.boot.jenjang || []).map(j => [j.kode, j.kode]), kosong: 'Semua' }],
          simpan: x => API.call('de.daftarTemplate', x, { invalidate: ['de.'] }), setelah: () => muat(true) })
      });
    }, { ttl: 30000, fresh });
    muat();
  }
  function daftarPejabat(isi) {
    const muat = fresh => App.muat(isi, [['de.listPejabat', {}]], ([rows]) => {
      isi.innerHTML = '<div class="row end gap-8 mb-16"><button class="btn btn-outline" data-pin>' + ic('key', 'sm') + ' Atur PIN saya</button><button class="btn btn-primary" data-tambah>' + ic('plus', 'sm') + ' Tambah pejabat</button></div>' +
        UI.tabel([{ l: 'Nama', f: p => '<b>' + esc(p.Nama) + '</b><div class="xs muted">NIP ' + esc(p.NIP || '-') + '</div>' }, { l: 'Jabatan', k: 'Jabatan' }, { l: 'Jenjang', k: 'Jenjang' }, { l: 'Email Google', k: 'Email' }, { l: 'PIN', f: p => p.PinAda ? '<span class="badge ok">Diatur</span>' : '<span class="badge warn">Belum</span>' }, { l: 'Status', f: p => badge(p.Aktif === 'TIDAK' ? 'Nonaktif' : 'Aktif') }, { l: '', cls: 't-act', f: p => '<button class="btn btn-ghost btn-sm" data-ubah="' + p.PejabatID + '">' + ic('edit', 'sm') + '</button>' }], rows,
          { kosong: UI.kosong('pen', 'Belum ada pejabat', 'Tambahkan kepala madrasah/RA/PAUD dan ketua yayasan sebagai penanda tangan.') });
      const form = p => App.formModal({ judul: p ? 'Ubah pejabat' : 'Tambah pejabat', data: p || { Aktif: 'YA' }, info: 'Pejabat menandatangani dengan akun Google (email di bawah) + PIN 6 digit. PIN awal dapat diatur di sini lalu diganti sendiri oleh pejabat.',
        fields: [{ name: 'PejabatID', type: 'hidden' }, { name: 'Nama', label: 'Nama & gelar', required: true }, { name: 'NIP', label: 'NIP' }, { name: 'Jabatan', label: 'Jabatan', required: true, placeholder: 'Kepala Madrasah' }, { name: 'Jenjang', label: 'Jenjang', type: 'select', options: (App.boot.jenjang || []).map(j => [j.kode, j.kode]), kosong: 'Yayasan' }, { name: 'Email', label: 'Email Google', type: 'email', required: true }, { name: 'PinAwal', label: p ? 'Reset PIN (kosongkan bila tidak)' : 'PIN awal (6 digit)', type: 'password', attr: 'inputmode="numeric" maxlength="6" autocomplete="off"' }, { name: 'Aktif', label: 'Aktif', type: 'checkbox' }],
        simpan: x => API.call('de.simpanPejabat', x, { invalidate: ['de.'] }), setelah: () => muat(true) });
      App.klik(isi, {
        '[data-tambah]': () => form(null), '[data-ubah]': b => form(rows.find(p => p.PejabatID === b.dataset.ubah)),
        '[data-pin]': () => App.formModal({ judul: 'Atur PIN tanda tangan saya', ukuran: 'sm', kolom: 'one', fields: [{ name: 'lama', label: 'PIN lama (bila sudah ada)', type: 'password', attr: 'inputmode="numeric" maxlength="6"' }, { name: 'baru', label: 'PIN baru (6 digit)', type: 'password', required: true, attr: 'inputmode="numeric" maxlength="6" pattern="\\d{6}"' }],
          simpan: x => API.call('de.pinSaya', x), setelah: () => muat(true) })
      });
    }, { ttl: 30000, fresh });
    muat();
  }
})();
