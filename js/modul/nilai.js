/* nilai.js — Input nilai per komponen (bobot per mapel, total 100%), nilai akhir & predikat, riwayat perubahan,
   rapor per jenjang (MI angka + deskripsi; PAUD/RA deskriptif BB/MB/BSH/BSB), Bagikan/Tarik, persetujuan massal satu PIN,
   dan tampilan nilai/rapor untuk murid & wali (hanya setelah dibagikan). */
(function () {
  'use strict';
  const { ic, esc, fmt, badge, toast } = UI;
  const S = { kelasId: '', mapelId: '' };

  /* ============================ NILAI ============================ */
  App.view('nilai', {
    judul: 'Nilai',
    render(el) {
      if (App.boot.me.jenis !== 'PEGAWAI') return nilaiSaya(el);
      const kelas = App.boot.kelas || [];
      if (!kelas.some(k => k.id === S.kelasId)) S.kelasId = (kelas.find(k => k.wali) || kelas.find(k => k.jenjang === 'MI') || kelas[0] || {}).id || '';
      if (!S.kelasId) { el.innerHTML = App.kepala('Nilai') + '<div class="card">' + UI.kosong('award', 'Belum ada kelas yang Anda ampu', 'Atur penugasan di menu Kelas & Mapel.') + '</div>'; return; }
      const muat = fresh => App.muat(el, [['nilai.kelas', { kelasId: S.kelasId, mapelId: S.mapelId }]], ([d]) => gambar(el, d, muat), { ttl: 15000, fresh });
      muat();
    }
  });
  function gambar(el, d, muat) {
    S.mapelId = d.mapelId || '';
    const b = d.bobot || { komponen: {}, label: {} }, komp = Object.keys(b.komponen), total = komp.reduce((s, k) => s + b.komponen[k], 0);
    el.innerHTML = App.kepala('Manajemen Penilaian', 'Nilai akhir mapel = rata-rata per komponen × bobot. Nilai dari kuis/ujian e-learning masuk otomatis.',
      '<button class="btn btn-outline" data-bobot ' + (d.mapelId ? '' : 'disabled') + '>' + ic('sliders', 'sm') + ' Atur Bobot</button><button class="btn btn-outline" data-riwayat>' + ic('history', 'sm') + ' Riwayat Perubahan</button>', '<b>Akademik</b> ' + ic('chevR', 'sm') + ' Penilaian & Rapor') +
      '<div class="card mb-16"><div class="row wrap gap-12"><select class="select" data-kelas style="width:auto">' + App.pilihKelas(S.kelasId) + '</select><select class="select" data-mapel style="width:auto">' + UI.opsi(d.mapel.map(m => [m.id, m.nama]), d.mapelId) + '</select>' +
      '<span class="badge">Semester ' + esc(d.ta.semester) + ' ' + esc(d.ta.nama) + '</span>' + (d.kkm ? '<span class="badge">KKM ' + d.kkm + '</span>' : '') + '<div class="grow"></div>' +
      (d.status.dibagikan ? '<span class="badge ok">' + ic('eye', 'sm') + ' Sudah dibagikan ke murid & wali</span>' : '<span class="badge warn">' + ic('lock', 'sm') + ' Draf — belum terlihat murid & wali</span>') + '</div></div>' +
      (d.mapelId ? '<div class="card mb-16"><div class="row wrap gap-8 small"><b>' + ic('grid', 'sm') + ' Bobot penilaian:</b>' + komp.map((k, i) => (i ? '<span>+</span>' : '') + '<span class="badge">' + esc(b.label[k] || k) + ': ' + b.komponen[k] + '%</span>').join('') + '<span>=</span><span class="badge ' + (total === 100 ? 'ok' : 'err') + '">' + ic(total === 100 ? 'checkCircle' : 'alert', 'sm') + ' Total ' + total + '%' + (total === 100 ? ' (valid)' : '') + '</span>' +
        (b.diperbarui ? '<span class="xs muted">Diperbarui ' + esc(b.oleh) + ' · ' + fmt.tgl(b.diperbarui) + '</span>' : '<span class="xs muted">Bobot bawaan</span>') + '</div></div>' : '') +
      (d.murid && d.murid.length ? '<div class="card" style="padding:0;overflow:hidden"><div class="row between wrap" style="padding:16px 20px"><b>' + ic('list', 'sm') + ' Daftar nilai: ' + esc((d.mapel.find(m => m.id === d.mapelId) || {}).nama || '') + ' · ' + esc(d.kelas) + '</b>' +
        '<div class="row gap-8">' + (d.bisaUbah ? '<span class="xs muted">Isi kolom lalu Simpan · perubahan tercatat di riwayat</span><button class="btn btn-primary btn-sm" data-simpan>' + ic('save', 'sm') + ' Simpan</button>' : '<span class="badge">Hanya lihat</span>') + '<button class="btn btn-outline btn-sm" data-csv>' + ic('download', 'sm') + '</button></div></div>' +
        '<div class="table-wrap" style="border:0;border-radius:0"><table class="table"><thead><tr><th>No</th><th>NIS & Nama</th>' + komp.map(k => '<th class="center">' + esc(b.label[k] || k) + '<div style="opacity:.8;font-weight:500">(' + b.komponen[k] + '%)</div></th>').join('') + '<th class="center" style="background:#0B7A2B">Nilai Akhir</th><th>Predikat</th><th>Capaian Kompetensi</th></tr></thead><tbody>' +
        d.murid.map((m, i) => '<tr><td>' + (i + 1) + '</td><td class="nowrap"><b>' + esc(m.nama) + '</b><div class="xs muted mono">NIS ' + esc(m.nis) + '</div></td>' +
          komp.map(k => '<td class="center cell-num">' + (d.bisaUbah ? '<input class="input input-sm num" type="number" min="0" max="100" step="0.5" data-m="' + m.id + '" data-k="' + k + '" value="' + esc(m.manual[k] != null ? m.manual[k] : '') + '" placeholder="' + (m.komponen[k] != null && m.manual[k] == null ? m.komponen[k] : '') + '" aria-label="' + esc((b.label[k] || k) + ' ' + m.nama) + '">' : '<span class="num">' + (m.komponen[k] != null ? m.komponen[k] : '—') + '</span>') +
            (m.komponen[k] != null && m.manual[k] != null && Number(m.komponen[k]) !== Number(m.manual[k]) ? '<div class="xs muted">rata ' + m.komponen[k] + '</div>' : '') + '</td>').join('') +
          '<td class="center" style="background:var(--primary-soft)"><b class="num" style="font-size:18px;color:var(--primary-dark)">' + (m.akhir != null ? fmt.des(m.akhir) : '—') + '</b>' + (m.akhir != null && !m.lengkap ? '<div class="xs muted">sementara</div>' : '') + '</td><td>' + (m.predikat ? '<span class="badge ' + (m.predikat === 'D' ? 'err' : 'green') + '">' + m.predikat + '</span>' : '—') + '</td><td class="small" style="min-width:220px">' + esc(m.capaian) + (m.elearning ? '<div class="xs muted">' + m.elearning + ' nilai dari e-learning</div>' : '') + '</td></tr>').join('') + '</tbody></table></div>' +
        (d.riwayatTerakhir ? '<div class="row gap-8 small" style="padding:12px 20px;background:var(--surface-2);border-top:1px solid var(--border)">' + ic('history', 'sm') + ' <b>Audit trail:</b> Nilai ' + esc(d.riwayatTerakhir.komponen) + ' ' + esc(d.riwayatTerakhir.murid) + ' diubah dari <b class="text-err">' + esc(d.riwayatTerakhir.lama || '–') + '</b> → <b class="text-ok">' + esc(d.riwayatTerakhir.baru) + '</b> oleh ' + esc(d.riwayatTerakhir.oleh) + ' · ' + fmt.tglJam(d.riwayatTerakhir.waktu) + '</div>' : '') +
        '<div class="row wrap gap-16 small muted" style="padding:12px 20px;border-top:1px solid var(--border)"><span>Menampilkan ' + d.murid.length + ' santri</span><span>Rata-rata kelas: <b>' + (d.rata != null ? fmt.des(d.rata) : '—') + '</b></span><span>Tuntas KKM (≥' + d.kkm + '): <b>' + d.tuntas + ' / ' + d.murid.length + '</b></span></div></div>'
        : '<div class="card">' + UI.kosong('award', d.mapelId ? 'Belum ada murid di kelas ini' : 'Anda belum mengampu mapel di kelas ini') + '</div>');
    el.querySelector('[data-kelas]').onchange = e => { S.kelasId = e.target.value; S.mapelId = ''; App.segarkan(); };
    el.querySelector('[data-mapel]').onchange = e => { S.mapelId = e.target.value; App.segarkan(); };
    App.klik(el, {
      '[data-simpan]': async btn => {
        const entri = [...el.querySelectorAll('[data-m]')].filter(i => { const m = d.murid.find(x => x.id === i.dataset.m); const lama = m.manual[i.dataset.k]; return String(lama == null ? '' : lama) !== i.value; }).map(i => ({ muridId: i.dataset.m, komponen: i.dataset.k, nilai: i.value }));
        if (!entri.length) return toast('Tidak ada perubahan.', 'warn');
        if (entri.some(e => e.nilai !== '' && (Number(e.nilai) < 0 || Number(e.nilai) > 100))) return toast('Nilai harus 0–100.', 'err');
        const r = await UI.sibuk(btn, () => API.call('nilai.simpan', { kelasId: S.kelasId, mapelId: S.mapelId, entri }, { invalidate: ['nilai.', 'rapor.'] }));
        if (UI.hasil(r)) muat(true);
      },
      '[data-csv]': () => UI.unduhCsv('Nilai-' + d.kelas, [{ l: 'NIS', k: 'nis' }, { l: 'Nama', k: 'nama' }].concat(komp.map(k => ({ l: b.label[k] || k, csv: m => m.komponen[k] != null ? m.komponen[k] : '' }))).concat([{ l: 'Nilai Akhir', k: 'akhir' }, { l: 'Predikat', k: 'predikat' }, { l: 'Capaian', k: 'capaian' }]), d.murid),
      '[data-bobot]': () => {
        const isi = Object.assign({}, b.komponen);
        const m = UI.modal({ judul: 'Bobot penilaian · ' + (d.mapel.find(x => x.id === d.mapelId) || {}).nama, ukuran: 'sm', isi: '<p class="small muted mb-16">Total harus tepat 100%. Komponen dengan bobot 0 dihapus.</p><div data-baris>' + Object.keys(isi).map(k => baris(k, isi[k])).join('') + '</div><button class="btn btn-outline btn-sm" data-tambah-k>' + ic('plus', 'sm') + ' Komponen</button><div class="stat-foot mt-16"><span>Total</span><b data-total></b></div>',
          kaki: '<button class="btn btn-outline" data-b>Batal</button><button class="btn btn-primary" data-s>Simpan bobot</button>' });
        function baris(k, v) { return '<div class="row gap-8 mb-8" data-r><input class="input input-sm" value="' + esc(k) + '" data-nk style="text-transform:uppercase"><input class="input input-sm" type="number" min="0" max="100" value="' + v + '" data-nv style="width:90px"><span>%</span></div>'; }
        const hit = () => { const t = [...m.el.querySelectorAll('[data-nv]')].reduce((s, i) => s + Number(i.value || 0), 0); const e = m.el.querySelector('[data-total]'); e.textContent = t + '%'; e.style.color = t === 100 ? 'var(--ok)' : 'var(--err)'; };
        m.el.addEventListener('input', hit); hit();
        App.klik(m.el, { '[data-tambah-k]': () => { m.el.querySelector('[data-baris]').insertAdjacentHTML('beforeend', baris('PRAKTIK', 0)); hit(); }, '[data-b]': () => m.tutup(),
          '[data-s]': async x => { const komponen = {}; m.el.querySelectorAll('[data-r]').forEach(r => { komponen[r.querySelector('[data-nk]').value.trim().toUpperCase()] = Number(r.querySelector('[data-nv]').value || 0); }); const r = await UI.sibuk(x, () => API.call('nilai.simpanBobot', { mapelId: d.mapelId, komponen }, { invalidate: ['nilai.'] })); if (UI.hasil(r)) { m.tutup(); muat(true); } } });
      },
      '[data-riwayat]': async () => {
        const m = UI.modal({ judul: 'Riwayat perubahan nilai · ' + d.kelas, drawer: true, isi: UI.skeleton(5).replace('class="card"', 'class=""') });
        const r = await API.call('nilai.riwayat', { kelasId: S.kelasId }, { fresh: true });
        m.body.innerHTML = r.ok ? (r.data.length ? '<p class="small muted mb-16">Hanya terlihat oleh wali kelas, Super Admin, dan guru mapel terkait. Murid & wali tidak dapat melihatnya.</p><div class="list">' + r.data.map(h => '<div class="item"><span class="ic-box sm warn">' + ic('history', 'sm') + '</span><div class="grow"><div class="small"><b>' + esc(h.murid) + '</b> · ' + esc(h.mapel) + ' · ' + esc(h.komponen) + '</div><div class="small"><span class="text-err">' + esc(h.lama === '' ? '–' : h.lama) + '</span> → <b class="text-ok">' + esc(h.baru) + '</b>' + (h.ket ? ' · ' + esc(h.ket) : '') + '</div><div class="xs muted">' + esc(h.oleh) + ' · ' + fmt.tglJam(h.waktu) + '</div></div></div>').join('') + '</div>' : UI.kosong('history', 'Belum ada perubahan nilai')) : UI.galat(r.message);
      }
    });
  }
  function nilaiSaya(el) {
    App.muat(el, [['nilai.saya', {}]], ([anak]) => {
      el.innerHTML = App.kepala('Nilai', 'Nilai ditampilkan setelah wali kelas membagikannya.') + anak.map(a => '<div class="card mb-24"><div class="row between mb-16"><div><h3>' + esc(a.nama) + '</h3><div class="muted small">' + esc(a.kelas) + '</div></div>' + (a.dibagikan ? '<span class="badge ok">Dibagikan</span>' : '<span class="badge">Belum dibagikan</span>') + '</div>' +
        (a.dibagikan ? UI.tabel([{ l: 'Mata pelajaran', k: 'mapel' }, { l: 'KKM', k: 'kkm' }, { l: 'Nilai akhir', f: m => '<b class="num">' + (m.akhir != null ? fmt.des(m.akhir) : '—') + '</b>' }, { l: 'Predikat', f: m => m.predikat ? '<span class="badge green">' + m.predikat + '</span>' : '—' }, { l: 'Capaian', f: m => '<span class="small">' + esc(m.capaian || '') + '</span>' }], a.mapel)
          : UI.kosong('lock', 'Nilai belum dibagikan', 'Anda akan menerima pemberitahuan saat wali kelas membagikan nilai & rapor.')) + '</div>').join('');
    }, { ttl: 60000 });
  }

  /* ============================ RAPOR ============================ */
  App.view('rapor', {
    judul: 'Rapor',
    render(el, p) {
      if (App.boot.me.jenis !== 'PEGAWAI') return raporSaya(el, p[0]);
      const kelas = App.boot.kelas || [];
      let kelasId = p[0] || (kelas.find(k => k.wali) || kelas.find(k => k.jenjang === 'MI') || kelas[0] || {}).id;
      if (!kelasId) { el.innerHTML = App.kepala('Rapor') + '<div class="card">' + UI.kosong('star', 'Belum ada kelas') + '</div>'; return; }
      const muat = fresh => App.muat(el, [['rapor.kelas', { kelasId }]], ([d]) => gambarRapor(el, d, kelasId, muat), { ttl: 15000, fresh });
      muat();
    }
  });
  function gambarRapor(el, d, kelasId, muat) {
    const st = d.status;
    el.innerHTML = App.kepala('Rapor ' + d.kelas, (d.deskriptif ? 'Format PAUD/RA: penilaian deskriptif (BB, MB, BSH, BSB) dengan narasi.' : 'Format MI: nilai angka, predikat, dan deskripsi capaian.') + ' Wali kelas: ' + esc(d.waliKelas),
      '<select class="select" data-kelas style="width:auto">' + App.pilihKelas(kelasId) + '</select><button class="btn btn-outline" data-cetak-semua>' + ic('printer', 'sm') + ' Cetak semua</button>') +
      '<div class="card mb-24"><div class="row wrap between gap-16"><div class="row gap-12"><span class="ic-box ' + (st.dibagikan ? '' : 'accent') + '">' + ic(st.dibagikan ? 'unlock' : 'lock') + '</span><div><b>Publikasi nilai & rapor ke portal wali santri</b> <span class="badge ' + (st.dibagikan ? 'ok' : 'accent') + '">' + (st.dibagikan ? 'Dibagikan' : 'Draf terkunci (belum dibagikan)') + '</span>' +
      '<p class="small muted mt-4">' + (st.dibagikan ? 'Dibagikan oleh ' + esc(st.oleh) + ' · ' + fmt.tglJam(st.waktu) + '. Tarik kembali untuk menyembunyikan lagi.' : 'Nilai masih tahap review. Wali kelas berwenang membagikan atau menarik kembali kapan saja.') + '</p></div></div>' +
      '<div class="row wrap gap-8"><button class="btn btn-outline" data-setujui>' + ic('pen', 'sm') + ' Setujui massal (1× PIN)</button>' + (d.bisaKelola ? '<button class="btn ' + (st.dibagikan ? 'btn-outline' : 'btn-accent') + '" data-bagikan>' + ic(st.dibagikan ? 'lock' : 'unlock', 'sm') + ' ' + (st.dibagikan ? 'Tarik kembali' : 'Buka kunci & bagikan') + '</button>' : '') + '</div></div></div>' +
      UI.tabel([{ l: 'No', f: (m, i) => i + 1 }, { l: 'Nama', f: m => '<b>' + esc(m.nama) + '</b><div class="xs muted mono">' + esc(m.nis) + '</div>' },
        d.deskriptif ? { l: 'Perkembangan', f: m => Object.keys(m.rapor.Perkembangan).length ? Object.keys(m.rapor.Perkembangan).map(a => '<span class="badge mb-8">' + esc(a.split(' ')[0]) + ': ' + esc(m.rapor.Perkembangan[a].skala || '-') + '</span>').join(' ') : '<span class="muted xs">Belum diisi</span>' }
          : { l: 'Rata-rata', f: m => { const v = Object.values(m.nilai).map(n => n.akhir).filter(x => x != null); return v.length ? '<b class="num">' + fmt.des(v.reduce((a, b) => a + b, 0) / v.length) + '</b>' : '—'; } },
        { l: 'Ketidakhadiran', f: m => '<span class="small">S ' + m.kehadiran.SAKIT + ' · I ' + m.kehadiran.IZIN + ' · A ' + m.kehadiran.ALPA + '</span>' },
        { l: 'Catatan wali', f: m => '<span class="small">' + esc((m.rapor.Catatan || '').slice(0, 60)) + (m.rapor.Catatan ? '' : '<span class="muted">—</span>') + '</span>' },
        { l: 'Status', f: m => m.rapor.Status === 'DISETUJUI' ? '<span class="badge ok">Disetujui</span>' : '<span class="badge">Draf</span>' },
        { l: '', cls: 't-act', f: m => (d.bisaKelola && !st.dibagikan ? '<button class="btn btn-primary btn-xs" data-isi="' + m.id + '">' + ic('edit', 'sm') + ' Isi</button> ' : '') + '<button class="btn btn-ghost btn-xs" data-lihat="' + m.id + '">' + ic('eye', 'sm') + ' Pratinjau</button>' }], d.murid);
    el.querySelector('[data-kelas]').onchange = e => App.go('#/rapor/' + e.target.value);
    App.klik(el, {
      '[data-bagikan]': async b => { const bagi = !st.dibagikan; if (!await UI.konfirmasi(bagi ? 'Bagikan nilai & rapor <b>' + esc(d.kelas) + '</b> ke murid dan wali murid? Wali menerima pemberitahuan WhatsApp.' : 'Tarik kembali? Nilai & rapor akan tersembunyi lagi dari murid dan wali.', { ok: bagi ? 'Bagikan' : 'Tarik kembali', bahaya: !bagi })) return; const r = await UI.sibuk(b, () => API.call('rapor.bagikan', { kelasId, bagikan: bagi }, { invalidate: ['rapor.', 'nilai.'] })); if (UI.hasil(r)) muat(true); },
      '[data-setujui]': async () => { const pin = await UI.tanya('PIN tanda tangan (6 digit)', { judul: 'Setujui rapor ' + d.kelas, type: 'password', pola: true, ok: 'Setujui semua', info: 'Satu kali PIN menyetujui seluruh rapor kelas ini (pejabat terdaftar, mis. kepala madrasah).' }); if (!pin) return; const r = await API.call('rapor.setujuiMassal', { kelasId, pin }, { invalidate: ['rapor.'] }); if (UI.hasil(r)) muat(true); },
      '[data-isi]': b => isiRapor(d, d.murid.find(m => m.id === b.dataset.isi), kelasId, muat),
      '[data-lihat]': b => pratinjau(d, [d.murid.find(m => m.id === b.dataset.lihat)]),
      '[data-cetak-semua]': () => pratinjau(d, d.murid)
    });
  }
  function isiRapor(d, m, kelasId, muat) {
    const r = m.rapor;
    const fields = d.deskriptif ? d.aspek.map(a => ({ type: 'html', full: true, html: '<div class="card flat tight"><b class="small">' + esc(a) + '</b><div class="row wrap gap-16 mt-8">' + Object.keys(d.skala).map(s => '<label class="check"><input type="radio" name="sk_' + esc(a) + '" value="' + s + '"' + ((r.Perkembangan[a] || {}).skala === s ? ' checked' : '') + '> <span title="' + esc(d.skala[s]) + '">' + s + '</span></label>').join('') + '</div><textarea class="textarea mt-8" rows="2" name="nr_' + esc(a) + '" placeholder="Narasi perkembangan…">' + esc((r.Perkembangan[a] || {}).narasi || '') + '</textarea></div>' }))
      : [{ name: 'Sikap', label: 'Sikap', placeholder: 'Sangat baik dalam adab dan kedisiplinan' }, { name: 'Hafalan', label: 'Hafalan', placeholder: 'Juz 30 (An-Naba – An-Nas)' }, { name: 'Praktik', label: 'Praktik ibadah', placeholder: 'Sholat jenazah lancar' }];
    App.formModal({ judul: 'Rapor · ' + m.nama, ukuran: 'lg', kolom: d.deskriptif ? 'one' : 'two', data: r, fields: fields.concat([{ name: 'Catatan', label: 'Catatan wali kelas', type: 'textarea', rows: 3, full: true }]),
      simpan: x => {
        const e = { muridId: m.id, Sikap: x.Sikap, Hafalan: x.Hafalan, Praktik: x.Praktik, Catatan: x.Catatan, Perkembangan: {} };
        if (d.deskriptif) d.aspek.forEach(a => { e.Perkembangan[a] = { skala: x['sk_' + a] || '', narasi: x['nr_' + a] || '' }; });
        return API.call('rapor.simpan', { kelasId, entri: [e] }, { invalidate: ['rapor.'] });
      }, setelah: () => muat(true) });
  }
  /** Rapor kertas A4 per jenjang — dicetak / disimpan PDF dari browser. */
  function raporHtml(d, m) {
    const L = d.lembaga, ta = d.ta;
    let isi = '<div class="rapor-kertas print-break"><div class="kop"><span class="logo">' + ic('grad', 'lg') + '</span><div class="tx"><div class="y">' + esc((L.yayasan || '').toUpperCase()) + '</div><b>' + esc((L.nama || '').toUpperCase()) + '</b><div style="font-size:9pt">' + esc(L.alamat || '') + '</div></div></div>' +
      '<h3 style="text-align:center;margin:6px 0 12px">LAPORAN HASIL BELAJAR' + (d.deskriptif ? ' (PERKEMBANGAN ANAK)' : '') + '</h3>' +
      '<table style="margin-bottom:12px"><tr><td style="border:0;width:22%">Nama</td><td style="border:0">: <b>' + esc(m.nama) + '</b></td><td style="border:0;width:18%">Kelas</td><td style="border:0">: ' + esc(d.kelas) + '</td></tr><tr><td style="border:0">NIS / NISN</td><td style="border:0">: ' + esc(m.nis) + ' / ' + esc(m.nisn || '-') + '</td><td style="border:0">Semester</td><td style="border:0">: ' + esc(ta.semester) + ' · ' + esc(ta.nama) + '</td></tr></table>';
    if (d.deskriptif) {
      isi += '<table><thead><tr><th>Aspek perkembangan</th>' + Object.keys(d.skala).map(s => '<th style="width:7%">' + s + '</th>').join('') + '<th>Narasi</th></tr></thead><tbody>' + d.aspek.map(a => { const p = m.rapor.Perkembangan[a] || {}; return '<tr><td>' + esc(a) + '</td>' + Object.keys(d.skala).map(s => '<td style="text-align:center">' + (p.skala === s ? '✓' : '') + '</td>').join('') + '<td style="font-size:9.5pt">' + esc(p.narasi || '') + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<p style="font-size:8.5pt;margin-top:6px">' + Object.keys(d.skala).map(s => s + ' = ' + d.skala[s]).join(' · ') + '</p>';
    } else {
      isi += '<table><thead><tr><th style="width:5%">No</th><th>Mata pelajaran</th><th style="width:8%">KKM</th><th style="width:9%">Nilai</th><th style="width:9%">Predikat</th><th>Capaian kompetensi</th></tr></thead><tbody>' +
        d.mapel.map((mp, i) => { const n = m.nilai[mp.id] || {}; return '<tr><td style="text-align:center">' + (i + 1) + '</td><td>' + esc(mp.nama) + '</td><td style="text-align:center">' + mp.kkm + '</td><td style="text-align:center"><b>' + (n.akhir != null ? fmt.des(n.akhir) : '-') + '</b></td><td style="text-align:center">' + esc(n.predikat || '-') + '</td><td style="font-size:9pt">' + esc(n.capaian || '') + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<table style="margin-top:10px"><tr><th style="width:30%">Sikap</th><td>' + esc(m.rapor.Sikap || '-') + '</td></tr><tr><th>Hafalan</th><td>' + esc(m.rapor.Hafalan || '-') + '</td></tr><tr><th>Praktik ibadah</th><td>' + esc(m.rapor.Praktik || '-') + '</td></tr></table>';
    }
    isi += '<table style="margin-top:10px;width:50%"><tr><th colspan="2">Ketidakhadiran</th></tr><tr><td>Sakit</td><td>' + m.kehadiran.SAKIT + ' hari</td></tr><tr><td>Izin</td><td>' + m.kehadiran.IZIN + ' hari</td></tr><tr><td>Tanpa keterangan</td><td>' + m.kehadiran.ALPA + ' hari</td></tr></table>' +
      '<table style="margin-top:10px"><tr><th style="text-align:left">Catatan wali kelas</th></tr><tr><td style="height:46px">' + esc(m.rapor.Catatan || '') + '</td></tr></table>' +
      '<table style="margin-top:22px;border:0"><tr><td style="border:0;text-align:center;width:33%">Orang tua / wali<br><br><br><br>(..............................)</td><td style="border:0;text-align:center;width:33%">Wali kelas<br><br><br><br><b>' + esc(d.waliKelas) + '</b></td><td style="border:0;text-align:center">Kepala ' + esc(d.jenjang) + '<br>' + (m.rapor.Status === 'DISETUJUI' ? '<span style="font-size:8pt;color:#166534">✓ Disetujui elektronik</span>' : '<br>') + '<br><br><b>' + esc(L.kepala || '..............................') + '</b><br><span style="font-size:8.5pt">NIP. ' + esc(L.nipKepala || '-') + '</span></td></tr></table></div>';
    return isi;
  }
  function pratinjau(d, daftar) {
    const m = UI.modal({ judul: 'Pratinjau rapor', ukuran: 'lg', isi: '<div data-kertas>' + daftar.map(x => raporHtml(d, x)).join('<div style="height:24px"></div>') + '</div>', kaki: '<button class="btn btn-primary" data-cetak>' + ic('printer', 'sm') + ' Cetak / Simpan PDF</button>' });
    m.el.querySelector('[data-cetak]').onclick = () => cetakHtml(m.el.querySelector('[data-kertas]').innerHTML, 'Rapor ' + d.kelas);
  }
  function cetakHtml(html, judul) {
    const w = window.open('', '_blank'); if (!w) return toast('Izinkan pop-up untuk mencetak.', 'warn');
    w.document.write('<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>' + esc(judul) + '</title><link rel="stylesheet" href="' + new URL('css/style.css', location.href).href + '"><style>body{background:#fff}.rapor-kertas{box-shadow:none;margin:0 auto}</style></head><body>' + html + '<script>setTimeout(function(){print()},500)<\/script></body></html>');
    w.document.close();
  }
  function raporSaya(el, muridId) {
    App.muat(el, [['rapor.saya', { muridId: muridId || '' }]], ([d]) => {
      const pilih = (d.anak || []).length > 1 ? '<select class="select" data-anak style="width:auto">' + UI.opsi(d.anak.map(a => [a.id, a.nama]), muridId || '') + '</select>' : '';
      if (!d.dibagikan) { el.innerHTML = App.kepala('Rapor', '', pilih) + '<div class="card">' + UI.kosong('lock', 'Rapor ' + (d.nama || '') + ' belum dibagikan', 'Anda akan menerima pemberitahuan WhatsApp saat wali kelas membagikan rapor.') + '</div>'; }
      else el.innerHTML = App.kepala('Rapor ' + d.murid[0].nama, 'Semester ' + esc(d.ta.semester) + ' ' + esc(d.ta.nama), pilih + '<button class="btn btn-primary" data-cetak>' + ic('printer', 'sm') + ' Cetak / Simpan PDF</button>') + '<div data-kertas>' + raporHtml(d, d.murid[0]) + '</div>';
      const a = el.querySelector('[data-anak]'); if (a) a.onchange = () => App.go('#/rapor/' + a.value);
      const c = el.querySelector('[data-cetak]'); if (c) c.onclick = () => cetakHtml(el.querySelector('[data-kertas]').innerHTML, 'Rapor');
    }, { ttl: 60000 });
  }
})();
