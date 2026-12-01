/* notif.js — Pusat notifikasi WhatsApp (Fonnte) & email: saklar ON/OFF, batas harian (bawaan 150/hari),
   batch & jeda anti-blokir, antrean, templat per kejadian, blast ber-batch, uji kirim; serta CRM kontak
   (sinkron, segmen, tag, opt-out, interaksi, gabung duplikat, validasi nomor WA). */
(function () {
  'use strict';
  const { ic, esc, fmt, badge, toast } = UI;
  let tab = 'antrean';

  App.view('notifikasi', {
    judul: 'Notifikasi', prefetch: () => [['notif.ringkasan', {}]],
    render(el, p) {
      if (p[0]) tab = p[0];
      const muat = fresh => App.muat(el, [['notif.ringkasan', {}]], ([s]) => gambar(el, s, muat), { ttl: 10000, fresh });
      muat();
    }
  });

  function gambar(el, s, muat) {
    const pakai = s.batasHarian ? Math.round(s.terpakaiHariIni / s.batasHarian * 100) : 0;
    const emBatas = Math.min(s.emailBatas || 0, (s.emailTerpakaiHariIni || 0) + (s.emailSisaKuota || 0)), pakaiEm = emBatas ? Math.round((s.emailTerpakaiHariIni || 0) / emBatas * 100) : 0;
    const emSemua = s.emailKejadianAktif >= s.emailKejadianTotal;
    el.innerHTML = App.kepala('Pusat Notifikasi', '<b>Email</b> adalah kanal utama (gratis, tanpa nomor khusus). <b>WhatsApp</b> opsional — nyalakan atau matikan kapan saja. Semua pesan masuk antrean lalu dikirim bertahap tiap menit.',
      '<button class="btn btn-outline" data-uji>' + ic('send', 'sm') + ' Kirim pesan uji</button><button class="btn btn-primary" data-proses>' + ic('zap', 'sm') + ' Proses antrean sekarang</button>') +
      '<div class="grid g-3 mb-24">' +
      '<div class="card" style="border:2px solid ' + (s.emailAktif ? 'var(--primary)' : 'var(--accent)') + '"><div class="row between"><div class="row gap-12"><span class="ic-box ' + (s.emailAktif ? 'dark' : 'accent') + '">' + ic('mail') + '</span><div><b>Email Google</b> <span class="badge green">Kanal utama</span><div class="small ' + (s.emailAktif ? 'text-ok' : 'text-err') + '">' + (s.emailAktif ? 'AKTIF — dikirim dari akun Google yayasan' : 'MATI — notifikasi utama tidak terkirim') + '</div></div></div>' +
        '<label class="switch" title="Nyalakan / matikan email"><input type="checkbox" data-saklar="NOTIF_EMAIL_AKTIF"' + (s.emailAktif ? ' checked' : '') + '><span></span></label></div>' +
        '<div class="row between small mt-16"><span>Kuota email hari ini</span><b class="num">' + (s.emailTerpakaiHariIni || 0) + ' / ' + emBatas + '</b></div><div class="progress mt-8 ' + (pakaiEm >= 90 ? 'accent' : '') + '"><span style="width:' + Math.min(100, pakaiEm) + '%"></span></div>' +
        '<div class="xs muted mt-8">Pesan ke alamat yang sama digabung jadi satu email agar hemat kuota. Sisa kuota Google: ' + (s.emailSisaKuota || 0) + '.</div>' +
        (!emSemua || !s.emailAktif ? '<button class="btn btn-soft btn-sm mt-12" data-email-utama>' + ic('mail', 'sm') + ' Aktifkan email untuk semua kejadian (' + s.emailKejadianAktif + '/' + s.emailKejadianTotal + ')</button>' : '<div class="badge ok mt-12">' + ic('check', 'sm') + ' Email aktif untuk semua ' + s.emailKejadianTotal + ' kejadian</div>') + '</div>' +
      '<div class="card" style="border:2px solid ' + (s.waAktif ? 'var(--primary)' : 'var(--border)') + '"><div class="row between"><div class="row gap-12"><span class="ic-box ' + (s.waAktif ? 'dark' : 'neu') + '">' + ic('wa') + '</span><div><b>WhatsApp</b> <span class="badge">Opsional</span><div class="small ' + (s.waAktif ? 'text-ok' : 'muted') + '">' + (s.waAktif ? 'ON — pesan WA ikut dikirim' : 'OFF — hanya email yang dikirim') + '</div></div></div>' +
        '<label class="switch" title="' + (s.tokenAda ? 'Nyalakan / matikan WhatsApp' : 'Isi token Fonnte dulu') + '"><input type="checkbox" data-saklar="NOTIF_WA_AKTIF"' + (s.waAktif ? ' checked' : '') + (s.tokenAda ? '' : ' disabled') + '><span></span></label></div>' +
        '<div class="row between small mt-16"><span>Kuota WA hari ini</span><b class="num">' + s.terpakaiHariIni + ' / ' + s.batasHarian + '</b></div><div class="progress mt-8 ' + (pakai >= 90 ? 'accent' : '') + '"><span style="width:' + Math.min(100, pakai) + '%"></span></div>' +
        '<div class="stat-foot mt-12"><span>Token Fonnte</span><b>' + (s.tokenAda ? '<span class="mono">' + esc(s.tokenSamar) + '</span>' : '<a href="#/pengaturan/kunci">Belum diisi →</a>') + '</b></div>' + (s.tokenAda ? '<button class="link-btn small mt-8" data-fonnte>' + ic('refresh', 'sm') + ' Cek status perangkat Fonnte</button><div class="small mt-4" data-info-fonnte></div>' : '') + '</div>' +
      '<div class="card"><b>Pengaturan pengiriman</b><form class="col gap-8 mt-16" data-atur>' +
        '<div class="row between small"><label for="eb">Batas email / hari</label><input id="eb" class="input input-sm num" type="number" min="0" max="1500" name="EMAIL_BATAS_HARIAN" value="' + s.emailBatas + '" style="width:90px"></div>' +
        '<div class="row between small"><label for="bh">Batas WA / hari</label><input id="bh" class="input input-sm num" type="number" min="10" max="1000" name="WA_BATAS_HARIAN" value="' + s.batasHarian + '" style="width:90px"></div>' +
        '<div class="row between small"><label for="ub">Batch WA / menit</label><select id="ub" class="select input-sm" name="WA_UKURAN_BATCH" style="width:90px">' + UI.opsi([10, 20, 50].map(x => [x, x]), s.ukuranBatch) + '</select></div>' +
        '<div class="row between small"><label>Jeda acak WA (detik)</label><span class="row gap-4"><input class="input input-sm num" type="number" min="1" max="60" name="WA_JEDA_MIN" value="' + s.jedaMin + '" style="width:60px">–<input class="input input-sm num" type="number" min="1" max="120" name="WA_JEDA_MAKS" value="' + s.jedaMaks + '" style="width:60px"></span></div>' +
        '<div class="row between small"><span>Kabari saat murid pulang</span><label class="switch"><input type="checkbox" name="ABSEN_PESAN_PULANG"' + (s.pesanPulang ? ' checked' : '') + '><span></span></label></div>' +
        '<button class="btn btn-soft btn-sm mt-8">' + ic('save', 'sm') + ' Simpan pengaturan</button></form></div></div>' +
      '<div class="alert info mb-24">' + ic('info') + '<div><b>Kuota email Google</b>Akun Gmail gratis ±100 email/hari; <b>Google Workspace for Education</b> (gratis untuk sekolah/yayasan terdaftar) ±1.500 email/hari. Naikkan "Batas email / hari" sesuai jenis akun yang menjalankan backend. Orang tua tanpa email tetap bisa dikabari lewat WhatsApp bila saklarnya ON.</div></div>' +
      '<div class="tabs">' + [['antrean', 'Antrean', 'list'], ['templat', 'Templat per Kejadian', 'message'], ['blast', 'Broadcast / Blast', 'megaphone']].map(t => '<button class="' + (t[0] === tab ? 'on' : '') + '" data-tab="' + t[0] + '">' + ic(t[2], 'sm') + ' ' + t[1] + '</button>').join('') + '</div><div data-isi></div>';
    const isi = el.querySelector('[data-isi]');
    if (tab === 'antrean') antrean(isi); else if (tab === 'templat') templat(isi); else blast(isi);
    el.querySelectorAll('[data-saklar]').forEach(c => c.addEventListener('change', async () => {
      const r = await API.call('notif.saklar', { [c.dataset.saklar]: c.checked }, { invalidate: ['notif.', 'laporan.', 'boot'] });
      if (!UI.hasil(r)) c.checked = !c.checked; else muat(true);
    }));
    el.querySelector('[data-atur]').onsubmit = async e => {
      e.preventDefault(); const x = UI.dataForm(e.target);
      const r = await UI.sibuk(e.target.querySelector('button'), () => API.call('notif.saklar', x, { invalidate: ['notif.'] })); if (UI.hasil(r)) muat(true);
    };
    App.klik(el, {
      '[data-tab]': b => { tab = b.dataset.tab; history.replaceState(null, '', '#/notifikasi/' + tab); gambar(el, s, muat); },
      '[data-proses]': async b => { const r = await UI.sibuk(b, () => API.call('notif.proses', {}, { invalidate: ['notif.'] })); if (r.ok) toast(r.data.dikirim != null ? 'Dikirim ' + r.data.dikirim + ', gagal ' + (r.data.gagal || 0) + ', sisa ' + (r.data.sisa || 0) + (r.data.alasan ? ' — ' + r.data.alasan : '') : (r.data.alasan || 'Selesai'), r.data.dikirim ? 'ok' : 'warn', 6000); else toast(r.message, 'err'); muat(true); },
      '[data-uji]': () => App.formModal({ judul: 'Kirim pesan uji', ukuran: 'sm', kolom: 'one', data: { kanal: 'EMAIL', email: App.boot.me.email || '' },
        fields: [{ name: 'kanal', label: 'Kanal', type: 'select', options: [['EMAIL', 'Email (kanal utama)'], ['WA', 'WhatsApp']] }, { name: 'email', label: 'Email tujuan (untuk kanal email)', type: 'email' }, { name: 'hp', label: 'Nomor WhatsApp (untuk kanal WA)', type: 'tel', placeholder: '08…' }],
        simpan: x => API.call('notif.uji', x, { invalidate: ['notif.'] }), setelah: () => muat(true) }),
      '[data-email-utama]': async b => { const r = await UI.sibuk(b, () => API.call('notif.emailUtama', {}, { invalidate: ['notif.', 'laporan.', 'boot'] })); if (UI.hasil(r)) muat(true); },
      '[data-fonnte]': async b => { const r = await UI.sibuk(b, () => API.call('notif.fonnte', {})); el.querySelector('[data-info-fonnte]').innerHTML = r.ok ? 'Perangkat: <b>' + esc(r.data.perangkat) + '</b> · ' + (r.data.status === 'connect' ? '<span class="text-ok">tersambung</span>' : '<span class="text-err">' + esc(r.data.status) + '</span>') + ' · kuota ' + esc(r.data.kuota) + ' · ' + esc(r.data.paket) : '<span class="text-err">' + esc(r.message) + '</span>'; }
    });
  }
  function antrean(isi) {
    let st = '';
    const muat = fresh => App.muat(isi, [['notif.antrean', { status: st }]], ([rows]) => {
      isi.innerHTML = '<div class="toolbar"><div class="seg">' + [['', 'Semua'], ['Antri', 'Antri'], ['Terkirim', 'Terkirim'], ['Gagal', 'Gagal'], ['Kedaluwarsa', 'Kedaluwarsa']].map(s => '<button class="' + (s[0] === st ? 'on' : '') + '" data-st="' + s[0] + '">' + s[1] + '</button>').join('') + '</div><div class="grow"></div><button class="btn btn-outline btn-sm" data-batal>' + ic('x', 'sm') + ' Batalkan terpilih</button></div>' +
        UI.tabel([{ l: '', f: r => r.Status === 'Antri' ? '<input type="checkbox" data-pilih="' + r.AntrianID + '">' : '' }, { l: 'Waktu', f: r => '<span class="small nowrap">' + fmt.tglJam(r.DibuatPada) + '</span>' }, { l: 'Kanal', f: r => '<span class="badge">' + esc(r.Kanal) + '</span>' }, { l: 'Penerima', f: r => esc(r.NamaPenerima || '-') + '<div class="xs muted mono">' + esc(r.Tujuan) + '</div>' },
          { l: 'Kejadian', f: r => '<span class="small">' + esc(r.Event) + '</span>' }, { l: 'Pesan', f: r => '<span class="small" title="' + esc(r.Pesan) + '">' + esc(String(r.Pesan).slice(0, 70)) + (String(r.Pesan).length > 70 ? '…' : '') + '</span>' }, { l: 'Status', f: r => badge(r.Status) + (r.Percobaan > 0 && r.Status !== 'Terkirim' ? '<div class="xs muted">' + r.Percobaan + '× · ' + esc(r.Respon || '') + '</div>' : '') }], rows, { kosong: UI.kosong('wa', 'Antrean kosong') });
      App.klik(isi, { '[data-st]': b => { st = b.dataset.st; muat(true); }, '[data-batal]': async b => { const ids = [...isi.querySelectorAll('[data-pilih]:checked')].map(c => c.dataset.pilih); if (!ids.length) return toast('Centang pesan yang akan dibatalkan.', 'warn'); const r = await UI.sibuk(b, () => API.call('notif.batal', { ids }, { invalidate: ['notif.'] })); if (UI.hasil(r)) muat(true); } });
    }, { ttl: 8000, fresh });
    muat();
  }
  function templat(isi) {
    App.muat(isi, [['notif.template', {}]], ([rows]) => {
      isi.innerHTML = '<p class="small muted mb-16">Matikan WA/Email per kejadian sesuai kebutuhan. Pesan <b>akademik</b> tetap terkirim walau kontak memilih berhenti menerima broadcast.</p>' +
        UI.tabel([{ l: 'Kejadian', f: r => '<b>' + esc(r.Label) + '</b><div class="xs muted mono">' + esc(r.Event) + '</div>' }, { l: 'WA', f: r => '<label class="switch"><input type="checkbox" data-tg="WA" data-ev="' + r.Event + '"' + (r.WA === 'YA' ? ' checked' : '') + '><span></span></label>' }, { l: 'Email', f: r => '<label class="switch"><input type="checkbox" data-tg="Email" data-ev="' + r.Event + '"' + (r.Email === 'YA' ? ' checked' : '') + '><span></span></label>' },
          { l: 'Isi pesan', f: r => '<span class="small" style="white-space:pre-wrap">' + esc(String(r.Pesan).slice(0, 120)) + (String(r.Pesan).length > 120 ? '…' : '') + '</span>' }, { l: '', cls: 't-act', f: r => '<button class="btn btn-ghost btn-sm" data-edit="' + r.Event + '">' + ic('edit', 'sm') + '</button>' }], rows);
      const simpan = (r, ubah) => API.call('notif.simpanTemplate', Object.assign({ Event: r.Event, WA: r.WA, Email: r.Email, Subjek: r.Subjek, Pesan: r.Pesan }, ubah), { invalidate: ['notif.'] });
      isi.querySelectorAll('[data-tg]').forEach(c => c.addEventListener('change', async () => { const r = rows.find(x => x.Event === c.dataset.ev); const res = await simpan(r, { [c.dataset.tg]: c.checked ? 'YA' : 'TIDAK' }); if (UI.hasil(res)) r[c.dataset.tg] = c.checked ? 'YA' : 'TIDAK'; else c.checked = !c.checked; }));
      App.klik(isi, { '[data-edit]': b => { const r = rows.find(x => x.Event === b.dataset.edit);
        App.formModal({ judul: 'Templat: ' + r.Label, kolom: 'one', data: r, info: 'Placeholder: ' + r.placeholder.map(p => '{' + p + '}').join(' '), fields: [{ name: 'Subjek', label: 'Subjek (email)' }, { name: 'Pesan', label: 'Isi pesan', type: 'textarea', rows: 7, required: true }],
          simpan: x => simpan(r, x), setelah: () => App.segarkan() }); } });
    }, { ttl: 30000 });
  }
  function blast(isi) {
    const muat = fresh => App.muat(isi, [['notif.blastList', {}], ['crm.list', {}]], ([rows, crm]) => {
      isi.innerHTML = '<div class="split"><div class="card"><h3>' + ic('megaphone', 'sm') + ' Riwayat broadcast</h3><div class="list mt-16">' + (rows.length ? rows.map(b => '<div class="item white" style="flex-direction:column;align-items:stretch"><div class="row between"><b>' + esc(b.Judul) + '</b>' + badge(b.Status) + '</div><div class="xs muted">' + fmt.tglJam(b.Tanggal) + ' · ' + esc(b.Sasaran) + ' · batch ' + esc(b.UkuranBatch) + ', jeda ' + esc(b.JedaDetik) + ' dtk</div>' +
        '<div class="progress mt-8"><span style="width:' + (b.Total ? (Number(b.Terkirim) + Number(b.Gagal)) / b.Total * 100 : 0) + '%"></span></div><div class="row between xs mt-4"><span>Terkirim ' + b.Terkirim + ' · gagal ' + b.Gagal + ' / ' + b.Total + '</span>' + (b.Status === 'Berjalan' ? '<button class="btn btn-danger btn-xs" data-stop="' + b.BlastID + '">Hentikan</button>' : '') + '</div></div>').join('') : '<p class="muted small">Belum ada broadcast.</p>') + '</div></div>' +
        '<form class="card" data-blast novalidate><h3>Kirim broadcast baru</h3><p class="small muted mt-4 mb-16">Kontak yang memilih berhenti (opt-out) dan nomor tidak terdaftar WA otomatis dikecualikan. Pengiriman mengikuti batas harian.</p>' +
        App.formHtml([{ name: 'judul', label: 'Judul', required: true, full: true }, { name: 'segmen', label: 'Segmen penerima', type: 'select', options: [['', 'Semua kontak']].concat(Object.keys(crm.segmen).map(s => [s, s + ' (' + crm.segmen[s] + ')'])), full: true }, { name: 'tag', label: 'Hanya tag (opsional)', full: true }, { name: 'pesan', label: 'Isi pesan ({nama} = nama kontak)', type: 'textarea', rows: 6, required: true, full: true }], {}, 'one') +
        '<button class="btn btn-primary btn-block mt-16">' + ic('send', 'sm') + ' Jadwalkan broadcast</button></form></div>';
      isi.querySelector('[data-blast]').onsubmit = async e => {
        e.preventDefault(); if (!UI.validasi(e.target)) return; const x = UI.dataForm(e.target);
        if (!await UI.konfirmasi('Kirim broadcast <b>' + esc(x.judul) + '</b>' + (x.segmen ? ' ke segmen <b>' + esc(x.segmen) + '</b>' : ' ke semua kontak') + '?', { ok: 'Kirim' })) return;
        const r = await API.call('notif.blast', { judul: x.judul, pesan: x.pesan, segmen: x.segmen ? [x.segmen] : [], tag: x.tag }, { invalidate: ['notif.'] }); if (UI.hasil(r)) muat(true);
      };
      App.klik(isi, { '[data-stop]': async b => { const r = await UI.sibuk(b, () => API.call('notif.blastStop', { id: b.dataset.stop }, { invalidate: ['notif.'] })); if (UI.hasil(r)) muat(true); } });
    }, { ttl: 15000, fresh });
    muat();
  }

  /* ============================== CRM ============================== */
  App.view('crm', {
    judul: 'CRM Kontak',
    render(el) {
      const F = { q: '', segmen: '' };
      const muat = fresh => App.muat(el, [['crm.list', {}]], ([d]) => gambarCrm(el, d, F, muat), { ttl: 20000, fresh });
      muat();
    }
  });
  function gambarCrm(el, d, F, muat) {
    const rows = d.rows.filter(k => (!F.segmen || k.Segmen === F.segmen) && (!F.q || (k.Nama + ' ' + k.NoWA + ' ' + k.Email + ' ' + k.Tag).toLowerCase().indexOf(F.q.toLowerCase()) > -1));
    el.innerHTML = App.kepala('CRM Kontak', 'Kontak dari pendaftar, wali murid, dan guru. Sinkron tidak menimpa tag & catatan buatan admin.',
      '<button class="btn btn-outline" data-validasi>' + ic('checkCircle', 'sm') + ' Validasi nomor WA</button><button class="btn btn-outline" data-sync>' + ic('refresh', 'sm') + ' Sinkron kontak</button><button class="btn btn-primary" data-tambah>' + ic('plus', 'sm') + ' Kontak</button>') +
      '<div class="toolbar"><div class="input-group">' + ic('search', 'sm') + '<input class="input" type="search" data-q placeholder="Cari nama, nomor, tag…" value="' + esc(F.q) + '"></div><select class="select" data-seg>' + UI.opsi(Object.keys(d.segmen).map(s => [s, s + ' (' + d.segmen[s] + ')']), F.segmen, 'Semua segmen') + '</select><span class="small muted">' + rows.length + ' kontak</span></div>' +
      UI.tabel([{ l: 'Nama', f: k => '<b>' + esc(k.Nama) + '</b>' + (k.Duplikat ? ' <span class="badge warn">' + ic('copy', 'sm') + ' duplikat</span>' : '') + '<div class="xs muted">' + esc(k.Sumber) + '</div>' }, { l: 'WhatsApp', f: k => '<span class="mono small">' + esc(k.NoWA || '-') + '</span>' + (k.StatusWA ? '<div class="xs ' + (k.StatusWA === 'Terdaftar' ? 'text-ok' : 'text-err') + '">' + esc(k.StatusWA) + '</div>' : '') },
        { l: 'Segmen', f: k => '<span class="badge">' + esc(k.Segmen) + '</span>' }, { l: 'Tag', f: k => String(k.Tag || '').split(',').filter(t => t.trim()).map(t => '<span class="badge info mb-8">#' + esc(t.trim()) + '</span>').join(' ') }, { l: 'Broadcast', f: k => k.OptOut === 'YA' ? '<span class="badge err">Berhenti</span>' : '<span class="badge ok">Menerima</span>' },
        { l: '', cls: 't-act', f: k => '<button class="btn btn-ghost btn-sm" data-int="' + k.KontakID + '">' + ic('history', 'sm') + '</button><button class="btn btn-ghost btn-sm" data-ubah="' + k.KontakID + '">' + ic('edit', 'sm') + '</button>' + (k.Duplikat ? '<button class="btn btn-ghost btn-sm" data-gabung="' + k.KontakID + '" title="Gabungkan duplikat">' + ic('merge', 'sm') + '</button>' : '') }], rows.slice(0, 300), { kosong: UI.kosong('phone', 'Belum ada kontak', 'Tekan "Sinkron kontak" untuk mengambil data pendaftar, wali, dan guru.') });
    const q = el.querySelector('[data-q]');
    q.addEventListener('input', UI.debounce(() => { F.q = q.value; gambarCrm(el, d, F, muat); const n = el.querySelector('[data-q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250));
    el.querySelector('[data-seg]').onchange = e => { F.segmen = e.target.value; gambarCrm(el, d, F, muat); };
    const cari = id => d.rows.find(k => k.KontakID === id);
    App.klik(el, {
      '[data-sync]': async b => { const r = await UI.sibuk(b, () => API.call('crm.sync', {}, { invalidate: ['crm.'] })); if (UI.hasil(r)) muat(true); },
      '[data-validasi]': async b => { const r = await UI.sibuk(b, () => API.call('crm.validasiWA', {}, { invalidate: ['crm.'] })); if (UI.hasil(r)) muat(true); },
      '[data-tambah]': () => App.formModal({ judul: 'Tambah kontak', fields: [{ name: 'Nama', label: 'Nama', required: true }, { name: 'NoWA', label: 'WhatsApp', type: 'tel' }, { name: 'Email', label: 'Email', type: 'email' }, { name: 'Segmen', label: 'Segmen', value: 'Lainnya' }, { name: 'Tag', label: 'Tag (pisah koma)', full: true }], simpan: x => API.call('crm.simpan', x, { invalidate: ['crm.'] }), setelah: () => muat(true) }),
      '[data-ubah]': b => { const k = cari(b.dataset.ubah); App.formModal({ judul: k.Nama, data: k, fields: [{ name: 'KontakID', type: 'hidden' }, { name: 'Nama', label: 'Nama' }, { name: 'Tag', label: 'Tag (pisah koma)' }, { name: 'Catatan', label: 'Catatan', type: 'textarea', rows: 3, full: true }, { name: 'OptOut', label: 'Berhenti menerima broadcast (pesan akademik tetap terkirim)', type: 'checkbox', full: true }], simpan: x => API.call('crm.simpan', x, { invalidate: ['crm.'] }), setelah: () => muat(true) }); },
      '[data-gabung]': async b => { const k = cari(b.dataset.gabung), lain = d.rows.filter(x => x.NoWA === k.NoWA && x.KontakID !== k.KontakID); if (!lain.length) return; if (!await UI.konfirmasi('Gabungkan <b>' + esc(lain[0].Nama) + '</b> ke <b>' + esc(k.Nama) + '</b>? Tag, catatan, dan riwayat interaksi digabung.', { ok: 'Gabungkan' })) return; const r = await API.call('crm.gabung', { utama: k.KontakID, lain: lain[0].KontakID }, { invalidate: ['crm.'] }); if (UI.hasil(r)) muat(true); },
      '[data-int]': async b => {
        const k = cari(b.dataset.int), m = UI.modal({ judul: 'Interaksi · ' + k.Nama, drawer: true, isi: UI.skeleton(4).replace('class="card"', 'class=""') });
        const isiDrawer = async () => { const r = await API.call('crm.interaksi', { id: k.KontakID }, { fresh: true });
          m.body.innerHTML = '<form class="card flat tight mb-16" data-f><div class="row gap-8"><select class="select input-sm" name="Kanal" style="width:auto">' + UI.opsi(['Telepon', 'WA', 'Kunjungan', 'Email']) + '</select><input class="input input-sm" name="Ringkasan" placeholder="Ringkasan interaksi…" required><button class="btn btn-primary btn-sm">' + ic('plus', 'sm') + '</button></div></form>' +
            ((r.data || []).length ? '<div class="list">' + r.data.map(i => '<div class="item"><span class="ic-box sm">' + ic(i.Kanal === 'WA' ? 'wa' : i.Kanal === 'EMAIL' ? 'mail' : 'phone', 'sm') + '</span><div class="grow"><div class="small">' + esc(i.Ringkasan) + '</div><div class="xs muted">' + esc(i.Arah) + ' · ' + esc(i.Oleh) + ' · ' + fmt.tglJam(i.Tanggal) + '</div></div></div>').join('') + '</div>' : UI.kosong('history', 'Belum ada interaksi'));
          m.body.querySelector('[data-f]').onsubmit = async e => { e.preventDefault(); const x = UI.dataForm(e.target); if (!x.Ringkasan) return; const res = await API.call('crm.tambahInteraksi', Object.assign(x, { KontakID: k.KontakID })); if (UI.hasil(res)) isiDrawer(); }; };
        isiDrawer();
      }
    });
  }
})();
