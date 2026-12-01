/* jadwal.js — Jadwal pelajaran: grid per kelas (hari × jam) dengan penolakan bentrok di server, aturan jam per jenjang,
   Susun Otomatis (tanpa AI), Usulan AI (latar belakang + validasi server), versi usulan (bandingkan / terapkan / buang),
   tampilan per guru, dan tampilan kanban per hari untuk guru / murid / wali. */
(function () {
  'use strict';
  const { ic, esc, fmt, badge, toast } = UI;
  const S = { jenjang: 'MI', kelasId: '', mode: 'kelas', guruId: '' };
  let pollT = null;

  App.view('jadwal', {
    judul: 'Jadwal', prefetch: () => [['jadwal.list', App.punya('jadwal', 'K') ? { jenjang: S.jenjang } : {}]],
    render(el) {
      clearTimeout(pollT);
      if (!App.punya('jadwal', 'K')) return pribadi(el);
      const muat = (fresh) => App.muat(el, [['jadwal.list', { jenjang: S.jenjang }], ['jadwal.listVersi', { jenjang: S.jenjang }]], ([d, v]) => admin(el, d, v, muat), { ttl: 15000, fresh });
      muat();
    }
  });

  /* ---------------- Admin / TU ---------------- */
  function admin(el, d, versi, muat) {
    const at = d.aturan[S.jenjang], kelas = d.kelas.filter(k => k.jenjang === S.jenjang);
    if (!kelas.some(k => k.id === S.kelasId)) S.kelasId = (kelas[0] || {}).id || '';
    const nama = (list, id) => (list.find(x => x.id === id) || {}).nama || '-';
    const slot = S.mode === 'kelas' ? d.slot.filter(s => s.kelasId === S.kelasId) : d.slot.filter(s => s.guruId === S.guruId);
    const proses = versi.some(v => v.Status === 'ANTRI' || v.Status === 'PROSES');
    el.innerHTML = App.kepala('Jadwal Pelajaran', 'Input manual dengan penolakan bentrok guru, ruang, dan batas jam mengajar. Bantuan AI dan penyusun otomatis tersedia; jadwal manual selalu bisa dipakai.',
      '<button class="btn btn-outline" data-aturan>' + ic('sliders', 'sm') + ' Aturan Jam</button><button class="btn btn-outline" data-otomatis>' + ic('zap', 'sm') + ' Susun Otomatis</button>' +
      '<button class="btn btn-primary" data-ai ' + (d.aiAktif ? '' : 'title="Isi kunci API Gemini di Pengaturan → Penyedia AI"') + '>' + ic('sparkles', 'sm') + ' Usulan AI</button>') +
      '<div class="toolbar"><div class="seg">' + (App.boot.jenjang || []).map(j => '<button class="' + (j.kode === S.jenjang ? 'on' : '') + '" data-jj="' + j.kode + '">' + j.kode + '</button>').join('') + '</div>' +
      '<div class="seg"><button class="' + (S.mode === 'kelas' ? 'on' : '') + '" data-mode="kelas">Per kelas</button><button class="' + (S.mode === 'guru' ? 'on' : '') + '" data-mode="guru">Per guru</button></div>' +
      (S.mode === 'kelas' ? '<select class="select" data-kelas>' + UI.opsi(kelas.map(k => [k.id, k.nama]), S.kelasId) + '</select>' : '<select class="select" data-guru>' + UI.opsi(d.guru.map(g => [g.id, g.nama]), S.guruId, '— Pilih guru —') + '</select>') +
      '<div class="grow"></div><span class="small muted">' + at.hari.length + ' hari · ' + at.slot.length + ' jam · maks ' + at.maksGuru + ' jam/guru/hari</span></div>' +
      (proses ? '<div class="alert info mb-16">' + ic('sparkles') + '<div><b>AI sedang menyusun jadwal di latar belakang…</b>Anda bisa berpindah menu. Hasil muncul di daftar usulan dan wajib lolos validasi server sebelum diterapkan.</div></div>' : '') +
      '<div class="split wide-side"><div>' + grid(at, slot, d, S.mode === 'kelas') + '</div><div class="card"><div class="card-head"><div><h3>Versi & Usulan</h3><div class="sub">Bandingkan, terapkan, atau buang</div></div></div><div class="list">' +
      (versi.length ? versi.map(v => '<div class="item white" style="flex-direction:column;align-items:stretch"><div class="row between"><b class="small">' + (v.Sumber === 'AI' ? ic('sparkles', 'sm') + ' AI' : v.Sumber === 'OTOMATIS' ? ic('zap', 'sm') + ' Otomatis' : 'Manual') + '</b>' + badge(v.Status) + '</div>' +
        '<div class="xs muted">' + fmt.tglJam(v.DibuatPada) + ' · ' + esc(v.DibuatOleh) + (v.Penyedia ? ' · ' + esc(v.Penyedia) : '') + '</div><div class="small mt-4">' + esc(v.Ringkasan || '') + '</div>' +
        (v.Pelanggaran.length ? '<details class="mt-4"><summary class="small text-err semi">' + v.Pelanggaran.length + ' pelanggaran</summary><ul class="xs" style="padding-left:16px;margin:6px 0">' + v.Pelanggaran.slice(0, 12).map(p => '<li>' + esc(p.pesan) + '</li>').join('') + '</ul></details>' : '') +
        (v.Status === 'USULAN' ? '<div class="row gap-8 mt-8"><button class="btn btn-outline btn-xs" data-lihat="' + v.VersiID + '">' + ic('eye', 'sm') + ' Lihat</button>' + (v.Pelanggaran.length ? '' : '<button class="btn btn-primary btn-xs" data-terap="' + v.VersiID + '">Terapkan</button>') + '<button class="btn btn-ghost btn-xs" data-buang="' + v.VersiID + '">Buang</button></div>' : '') + '</div>').join('') : '<p class="muted small">Belum ada usulan. Gunakan Susun Otomatis atau Usulan AI.</p>') + '</div></div></div>';
    App.klik(el, {
      '[data-jj]': b => { S.jenjang = b.dataset.jj; muat(); }, '[data-mode]': b => { S.mode = b.dataset.mode; admin(el, d, versi, muat); },
      '[data-sel]': b => formSlot(d, at, b.dataset, muat),
      '[data-aturan]': () => formAturan(at, muat),
      '[data-otomatis]': async b => { if (!await UI.konfirmasi('Susun jadwal <b>' + S.jenjang + '</b> otomatis dari data penugasan guru? Hasilnya menjadi <b>usulan</b> — jadwal aktif tidak berubah sebelum Anda menerapkannya.')) return; const r = await UI.sibuk(b, () => API.call('jadwal.otomatis', { jenjang: S.jenjang })); if (UI.hasil(r)) muat(true); },
      '[data-ai]': async b => {
        if (!d.aiAktif) { toast('Penyedia AI belum aktif. Super Admin mengisi kunci API Gemini di Pengaturan → Penyedia AI.', 'warn', 6000); return; }
        const cat = await UI.tanya('Catatan tambahan untuk AI (opsional)', { judul: 'Usulan jadwal AI · ' + S.jenjang, textarea: true, wajib: false, ok: 'Minta usulan', info: 'Yang dikirim ke AI hanya: nama guru, mapel, kelas, jam, ruang, dan aturan. <b>Tidak ada data murid.</b>' });
        if (cat === null) return;
        const r = await UI.sibuk(b, () => API.call('jadwal.aiUsul', { jenjang: S.jenjang, catatan: cat }));
        if (!UI.hasil(r)) return;
        API.call('jadwal.aiProses', { versiId: r.data.versiId }).then(x => { if (x.ok) { toast(x.data.status === 'USULAN' ? 'Usulan AI selesai.' : 'AI gagal: ' + (x.data.pesan || '') + ' — gunakan Susun Otomatis / manual.', x.data.status === 'USULAN' ? 'ok' : 'warn', 7000); if (App.rute.id === 'jadwal') muat(true); } });
        muat(true); poll(muat);
      },
      '[data-lihat]': b => lihatVersi(versi.find(v => v.VersiID === b.dataset.lihat), d, at),
      '[data-terap]': async b => { if (!await UI.konfirmasi('Terapkan usulan ini? Seluruh jadwal <b>' + S.jenjang + '</b> diganti. Server memvalidasi ulang sebelum menyimpan.', { ok: 'Terapkan' })) return; const r = await UI.sibuk(b, () => API.call('jadwal.terapkan', { versiId: b.dataset.terap }, { invalidate: ['jadwal.', 'laporan.'] })); if (UI.hasil(r)) muat(true); },
      '[data-buang]': async b => { const r = await API.call('jadwal.buang', { versiId: b.dataset.buang }); if (UI.hasil(r)) muat(true); }
    });
    el.querySelectorAll('[data-kelas],[data-guru]').forEach(s => s.onchange = () => { if (s.dataset.kelas !== undefined) S.kelasId = s.value; else S.guruId = s.value; admin(el, d, versi, muat); });
    if (proses) poll(muat);
  }
  function poll(muat) { clearTimeout(pollT); pollT = setTimeout(() => { if (App.rute.id === 'jadwal') muat(true); }, 6000); }
  function grid(at, slot, d, perKelas) {
    const nama = (list, id) => (list.find(x => x.id === id) || {}).nama || '-';
    return '<div class="table-wrap"><table class="table"><thead><tr><th>Jam</th>' + at.hari.map(h => '<th>' + fmt.hari(h) + '</th>').join('') + '</tr></thead><tbody>' +
      at.slot.map(sl => '<tr><td class="nowrap"><b>Ke-' + sl.ke + '</b><div class="xs muted num">' + sl.mulai + '–' + sl.selesai + '</div></td>' + at.hari.map(h => {
        const s = slot.find(x => x.hari === h && x.jamKe === sl.ke);
        return '<td style="min-width:130px;padding:6px">' + (s ? '<button class="kartu-k" style="width:100%;text-align:left;margin:0;cursor:pointer" data-sel data-id="' + s.id + '" data-hari="' + h + '" data-ke="' + sl.ke + '"><div class="nm small">' + esc(s.mapel) + '</div><div class="meta xs">' + esc(perKelas ? s.guru : s.kelas) + (s.ruang ? ' · ' + esc(s.ruang) : '') + '</div></button>'
          : (perKelas && App.punya('jadwal', 'K') ? '<button class="tambah-k" style="padding:10px" data-sel data-hari="' + h + '" data-ke="' + sl.ke + '" aria-label="Tambah slot">' + ic('plus', 'sm') + '</button>' : '')) + '</td>';
      }).join('') + '</tr>').join('') + '</tbody></table></div>';
  }
  function formSlot(d, at, ds, muat) {
    const s = ds.id ? d.slot.find(x => x.id === ds.id) : null;
    const tugas = d.penugasan.filter(p => p.kelasId === (s ? s.kelasId : S.kelasId));
    const mapel = d.mapel.filter(m => m.jenjang === S.jenjang);
    const m = App.formModal({ judul: (s ? 'Ubah' : 'Tambah') + ' slot · ' + fmt.hari(ds.hari) + ' jam ke-' + ds.ke, ukuran: 'sm', kolom: 'one',
      info: tugas.length ? 'Pengampu sesuai penugasan: ' + tugas.map(t => (d.mapel.find(x => x.id === t.mapelId) || {}).nama + ' → ' + (d.guru.find(g => g.id === t.guruId) || {}).nama).join('; ') : '',
      data: s ? { mapelId: s.mapelId, guruId: s.guruId, ruangId: s.ruangId } : {},
      fields: [{ name: 'mapelId', label: 'Mata pelajaran', type: 'select', options: mapel.map(x => [x.id, x.nama]), required: true }, { name: 'guruId', label: 'Guru', type: 'select', options: d.guru.map(g => [g.id, g.nama]), required: true }, { name: 'ruangId', label: 'Ruang', type: 'select', options: d.ruang.map(r => [r.id, r.nama]), kosong: '— Ruang kelas —' }]
        .concat(s ? [{ type: 'html', html: '<button type="button" class="btn btn-danger btn-sm" data-hapus-slot>' + ic('trash', 'sm') + ' Hapus slot ini</button>', full: true }] : []),
      simpan: x => API.call('jadwal.simpan', { slot: Object.assign({ id: s ? s.id : '', kelasId: s ? s.kelasId : S.kelasId, hari: Number(ds.hari), jamKe: Number(ds.ke) }, x) }, { invalidate: ['jadwal.', 'laporan.'] }), setelah: () => muat(true) });
    const f = m.el.querySelector('[name="mapelId"]'), g = m.el.querySelector('[name="guruId"]');
    f.addEventListener('change', () => { const t = tugas.find(p => p.mapelId === f.value); if (t) g.value = t.guruId; });
    const h = m.el.querySelector('[data-hapus-slot]');
    if (h) h.onclick = async () => { const r = await API.call('jadwal.hapus', { id: s.id }, { invalidate: ['jadwal.'] }); if (UI.hasil(r)) { m.tutup(); muat(true); } };
  }
  function formAturan(at, muat) {
    const m = UI.modal({ judul: 'Aturan jam ' + S.jenjang, ukuran: 'lg', isi: '<div class="field"><label>Hari aktif</label><div class="row wrap gap-16">' + [1, 2, 3, 4, 5, 6].map(h => '<label class="check"><input type="checkbox" data-h="' + h + '"' + (at.hari.indexOf(h) > -1 ? ' checked' : '') + '> ' + fmt.hari(h) + '</label>').join('') + '</div></div>' +
      '<div class="field mt-16"><label>Batas jam mengajar guru per hari</label><input class="input" type="number" min="1" max="12" data-maks value="' + at.maksGuru + '" style="width:120px"></div>' +
      '<h4 class="mt-24 mb-8">Slot jam pelajaran</h4><div data-slot>' + at.slot.map(baris).join('') + '</div><button class="btn btn-outline btn-sm mt-8" data-tambah-slot>' + ic('plus', 'sm') + ' Tambah slot</button>',
      kaki: '<button class="btn btn-outline" data-b>Batal</button><button class="btn btn-primary" data-s>' + ic('save', 'sm') + ' Simpan aturan</button>' });
    function baris(s) { return '<div class="row gap-8 mb-8" data-baris><span class="semi" style="width:70px">Jam</span><input class="input input-sm" type="time" value="' + (s ? s.mulai : '') + '" data-m style="width:auto"><span>–</span><input class="input input-sm" type="time" value="' + (s ? s.selesai : '') + '" data-s2 style="width:auto"><button type="button" class="btn btn-ghost btn-sm" data-del aria-label="Hapus">' + ic('trash', 'sm') + '</button></div>'; }
    App.klik(m.el, { '[data-tambah-slot]': () => m.el.querySelector('[data-slot]').insertAdjacentHTML('beforeend', baris(null)), '[data-del]': b => b.closest('[data-baris]').remove(), '[data-b]': () => m.tutup(),
      '[data-s]': async b => {
        const slot = [...m.el.querySelectorAll('[data-baris]')].map(r => ({ mulai: r.querySelector('[data-m]').value, selesai: r.querySelector('[data-s2]').value })).filter(x => x.mulai && x.selesai);
        const hari = [...m.el.querySelectorAll('[data-h]:checked')].map(x => Number(x.dataset.h));
        const r = await UI.sibuk(b, () => API.call('jadwal.aturan', { jenjang: S.jenjang, slot, hari, maksGuru: m.el.querySelector('[data-maks]').value }, { invalidate: ['jadwal.'] }));
        if (UI.hasil(r)) { m.tutup(); muat(true); }
      } });
  }
  function lihatVersi(v, d, at) {
    const nama = (list, id) => (list.find(x => x.id === id) || {}).nama || id;
    const slot = v.Data.map(s => ({ hari: s.hari, jamKe: s.jamKe, kelasId: s.kelasId, mapel: nama(d.mapel, s.mapelId), guru: nama(d.guru, s.guruId), kelas: nama(d.kelas, s.kelasId), ruang: s.ruangId ? nama(d.ruang, s.ruangId) : '' }));
    const kelas = d.kelas.filter(k => k.jenjang === v.Jenjang);
    const m = UI.modal({ judul: 'Pratinjau usulan ' + (v.Sumber === 'AI' ? 'AI' : 'otomatis') + ' · ' + v.Jenjang, ukuran: 'lg', isi: '<div class="toolbar"><select class="select" data-k>' + UI.opsi(kelas.map(k => [k.id, k.nama])) + '</select></div><div data-g></div>' });
    const tampil = () => { m.el.querySelector('[data-g]').innerHTML = grid(at, slot.filter(s => s.kelasId === m.el.querySelector('[data-k]').value), d, true).replace(/<button class="tambah-k[^>]*>.*?<\/button>/g, ''); };
    m.el.querySelector('[data-k]').onchange = tampil; tampil();
  }

  /* ---------------- Guru / murid / wali: kanban per hari ---------------- */
  function pribadi(el) {
    App.muat(el, [['jadwal.list', {}]], ([d]) => {
      const me = App.boot.me, hariIni = new Date(App.kini().toLocaleString('en-US', { timeZone: 'Asia/Jakarta' })).getDay() || 7;
      const jj = Object.keys(d.aturan), hari = [...new Set(jj.flatMap(j => d.aturan[j].hari))].sort();
      el.innerHTML = App.kepala(me.jenis === 'PEGAWAI' ? 'Jadwal Mengajar Saya' : 'Jadwal Pelajaran', me.jenis === 'PEGAWAI' ? 'Pengingat jadwal dikirim tiap pagi lewat WhatsApp (bisa dimatikan di Profil).' : 'Jadwal kelas ' + esc((App.boot.anak || []).map(a => a.kelas).join(', ')), '<button class="btn btn-outline" onclick="print()">' + ic('printer', 'sm') + ' Cetak</button>') +
        (d.slot.length ? '<div class="kanban">' + hari.map(h => { const isi = d.slot.filter(s => s.hari === h).sort((a, b) => a.mulai.localeCompare(b.mulai)); return '<section class="kolom ' + (h === hariIni ? 'c-green' : '') + '"><div class="kolom-head"><span>' + fmt.hari(h) + (h === hariIni ? ' · hari ini' : '') + '</span><span class="badge">' + isi.length + '</span></div>' +
          (isi.map(s => '<div class="kartu-k" style="cursor:default"><div class="row between"><b class="num small">' + esc(s.mulai) + '–' + esc(s.selesai) + '</b><span class="xs muted">Ke-' + s.jamKe + '</span></div><div class="nm mt-4">' + esc(s.mapel) + '</div><div class="meta">' + esc(me.jenis === 'PEGAWAI' ? s.kelas : s.guru) + (s.ruang ? ' · ' + esc(s.ruang) : '') + '</div></div>').join('') || '<p class="muted xs center">Libur / kosong</p>') + '</section>'; }).join('') + '</div>'
          : '<div class="card">' + UI.kosong('calendar', 'Jadwal belum tersedia', 'Admin TU sedang menyusun jadwal.') + '</div>');
    }, { ttl: 60000 });
  }
})();
