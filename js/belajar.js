import { correctImageData, alihWarna, KEKUATAN } from './correct.js';
import { simulateImageData as simulasiGambar } from './simulate.js';
const $ = id => document.getElementById(id);

// ===== Kerangka: pindah bab =====
const tombol = [...document.querySelectorAll('.bab')];
const daftar = document.querySelector('.daftar'), pil = document.querySelector('.pil-bab');
function aturDaftar(terbuka) {                  // buka/tutup daftar bab (HP)
  daftar.classList.toggle('terbuka', terbuka);
  pil.setAttribute('aria-expanded', terbuka);
}
function buka(n) {
  document.querySelectorAll('[data-bab]').forEach(s => s.hidden = +s.dataset.bab !== n);
  tombol.forEach((b, i) => i + 1 === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
  $('prog-teks').textContent = `Bab ${n} dari 5`;
  $('prog').style.width = `${n * 20}%`;
  $('pil-nomor').textContent = n;               // isi pil ikut bab yang aktif
  $('pil-teks').textContent = `Bab ${n} dari 5`;
  aturDaftar(false);                            // daftar menutup setelah bab dipilih
  history.replaceState(null, '', `#bab-${n}`);
}
tombol.forEach(b => b.addEventListener('click', () => buka(+b.dataset.ke)));
pil.addEventListener('click', () => aturDaftar(!daftar.classList.contains('terbuka')));
// ketuk di luar daftar atau tekan Escape = tutup
document.addEventListener('click', e => { if (!daftar.contains(e.target)) aturDaftar(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && daftar.classList.contains('terbuka')) { aturDaftar(false); pil.focus(); } });

// ===== Warna: matriks simulasi Machado dkk. (2009) untuk linear RGB =====
const MAT = {
  L: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  M: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.011820, 0.042940, 0.968881],
  S: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.303900],
};
const GRIS = [0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722];
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const enc = v => { v = Math.min(1, Math.max(0, v)); return v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055; };
function simulasi(hex, m) {                       // satu warna "#rrggbb" -> warna yang dilihat penderita
  const c = [1, 3, 5].map(i => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
  const o = [0, 1, 2].map(k => Math.round(255 * enc(m[k * 3] * c[0] + m[k * 3 + 1] * c[1] + m[k * 3 + 2] * c[2])));
  return '#' + o.map(v => v.toString(16).padStart(2, '0')).join('');
}

// ===== Bab 1: kurva kepekaan sel (ilustrasi) =====
const W = 856, H = 190, x = nm => 26 + (nm - 400) * 2.7;
const PUNCAK = { L: [564, 46, 162], M: [535, 42, 162], S: [420, 22, 132] };
for (const k in PUNCAK) {
  const [p, sg, h] = PUNCAK[k];
  let d = '';
  for (let nm = 390; nm <= 710; nm += 3) d += `${d ? 'L' : 'M'}${x(nm).toFixed(1)} ${(H - h * Math.exp(-((nm - p) ** 2) / (2 * sg * sg))).toFixed(1)}`;
  $('k-' + k).setAttribute('d', d);
  $('p-' + k).style.left = `${x(p) / W * 100}%`;
  $('p-' + k).style.top = `calc(${(H - h) / H * 100}% - 15px)`;
}
const STOP = [['#5b2a9e', 0], ['#2b3ebf', 15], ['#0a8fd6', 30], ['#12a56b', 45], ['#b7c61a', 60], ['#f2b100', 72], ['#e8561b', 86], ['#b3141f', 100]];
const gradasi = fn => `linear-gradient(90deg, ${STOP.map(([c, p]) => `${fn(c)} ${p}%`).join(', ')})`;
$('spek-asli').style.background = gradasi(c => c);
const mati = new Set();                       // sel yang sedang dimatikan, boleh lebih dari satu
const NAMA = { L: 'merah', M: 'hijau', S: 'biru' };

// Pilih cara menghitung warna sesuai sel yang mati
function kondisi() {
  const daftar = [...'LMS'].filter(k => mati.has(k));
  const sisa = [...'LMS'].find(k => !mati.has(k));
  if (daftar.length === 0) return { ubah: c => c,
    label: 'Yang kamu lihat dengan tiga sel lengkap (ketuk sel di atas untuk mematikannya)' };
  if (daftar.length === 1) {
    const tipe = { L: 'protanopia', M: 'deuteranopia', S: 'tritanopia' }[daftar[0]];
    return { ubah: c => simulasi(c, MAT[daftar[0]]), label: `Yang kamu lihat tanpa sel ${daftar[0]} (${tipe})` };
  }
  // dua sel mati: otak tidak punya pembanding, jadi yang terbaca hanya terang-gelap menurut sel yang tersisa
  if (daftar.length === 2) return { ubah: c => simulasi(c, [...HPE[sisa], ...HPE[sisa], ...HPE[sisa]]),
    label: `Tanpa sel ${daftar.join(' dan ')} (monokromasi sel ${sisa}): warna hilang, tinggal terang-gelap` };
  return { ubah: c => simulasi(c, GRIS), label: 'Tanpa ketiga sel (akromatopsia): dunia tampak abu-abu' };
}

function gambar1() {
  for (const k of 'LMS') {
    $('k-' + k).classList.toggle('mati', mati.has(k));
    $('p-' + k).classList.toggle('mati-p', mati.has(k));
  }
  document.querySelectorAll('.chip').forEach(c => {
    const k = c.dataset.sel, off = mati.has(k);
    c.setAttribute('aria-pressed', off);
    c.querySelector('.chip-teks').textContent = off ? `Sel ${k} tidak berfungsi` : `Sel ${k} (${NAMA[k]})`;
  });
  const { ubah, label } = kondisi();
  $('spek-lihat').style.background = gradasi(ubah);
  $('label-lihat').textContent = label;
}

// klik = matikan, klik lagi = hidupkan
document.querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => {
  const k = c.dataset.sel;
  mati.has(k) ? mati.delete(k) : mati.add(k);
  gambar1();
}));
queueMicrotask(gambar1);                      // ditunda sekejap karena HPE baru dibuat di bagian bawah file

// ===== Filter SVG: mengubah warna peta langsung di browser =====
const TIPE = {
  deuteranopia: { nama: 'Deuteranopia', mati: 'M', m: MAT.M, alami: 'Merah dan hijau sulit dibedakan', teks: 'Sel M (peka hijau) tidak berfungsi. Merah, hijau, dan cokelat sulit dibedakan; biru dan kuning umumnya tetap jelas.' },
  protanopia:   { nama: 'Protanopia', mati: 'L', m: MAT.L, alami: 'Merah tampak gelap', teks: 'Sel L (peka merah) tidak berfungsi. Merah tampak gelap dan mudah tertukar dengan hijau; biru dan kuning umumnya tetap jelas.' },
  tritanopia:   { nama: 'Tritanopia', mati: 'S', m: MAT.S, alami: 'Biru dan kuning sulit dibedakan', teks: 'Sel S (peka biru) tidak berfungsi. Biru dan kuning sulit dibedakan; merah dan hijau umumnya tetap jelas.' },
  akromatopsia: { nama: 'Akromatopsia', mati: 'LMS', m: GRIS, alami: 'Dunia tampak abu-abu', teks: 'Ketiga sel kerucut hampir tidak berfungsi. Dunia tampak abu-abu dan hanya terang-gelapnya yang terbaca. Kondisi ini jauh lebih jarang.' },
};
const HPE = { L: [0.2729, 0.6642, 0.0629], M: [0.1002, 0.7877, 0.1121], S: [0.0178, 0.1096, 0.8726] };   // RGB linear -> respons sel L, M, S (Viénot dkk. 1999, dinormalkan)
const nilai = m => [0, 3, 6].map(i => `${m.slice(i, i + 3).join(' ')} 0 0`).join(' ') + ' 0 0 0 1 0';
const gamma = ['R', 'G', 'B'].map(c => `<feFunc${c} type="gamma" exponent="2.2"/>`).join('');
const filter = (id, isi, ruang = 'linearRGB') => `<filter id="${id}" color-interpolation-filters="${ruang}">${isi}</filter>`;
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  ${Object.entries(TIPE).map(([k, t]) => filter('f-' + k, `<feColorMatrix type="matrix" values="${nilai(t.m)}"/>`)).join('')}
  ${Object.entries(HPE).map(([k, r]) => filter('f-sel-' + k, `<feColorMatrix type="matrix" values="${nilai([...r, ...r, ...r])}"/>`)).join('')}
  ${filter('f-cahaya', `<feComponentTransfer>${gamma}</feComponentTransfer>`, 'sRGB')}
  ${filter('f-hasil', `<feColorMatrix type="matrix" values="0.72 0 0 0 0 0 1.25 0 0 0 0 0 1 0 0 0 0 0 1 0"/>`)}
</defs></svg>`);   // f-hasil: merah digelapkan, hijau diterangkan (pendekatan)
const GAMBAR = 'assets/peta.svg';
const huruf = mt => [...'LMS'].map(c => `<i class="${mt.includes(c) ? 'off' : ''}">${c}</i>`).join('');

// ===== Bab 2: empat tipe =====
function bab2() {
  const el = document.createElement('div'); el.className = 'tipe-isi';
  el.innerHTML = `<div class="daftar-tipe">
      ${Object.entries(TIPE).map(([k, t]) => `<button class="kartu-tipe" data-tipe="${k}"><span class="baris-tipe"><b>${t.nama}</b><span class="sel3">${huruf(t.mati)}</span></span><small>${t.alami}</small></button>`).join('')}
      <div class="anomali"><b>Versi ringan</b>“-opia” (protanopia): satu jenis sel tidak berfungsi. “-omali” (protanomali): sel masih berfungsi, tapi lemah.</div>
    </div>
    <div class="panggung-tipe">
      <div class="peta-bingkai"><img class="peta-img" src="${GAMBAR}" alt="Peta rute seperti dilihat penderita"><span class="label-kep">Keparahan 100%</span></div>
      <div class="penjelasan"><header><h3 class="t-nama"></h3><span class="sel3 t-sel"></span></header><p class="t-teks"></p>
        <div class="contoh-warna"><span><i class="d-m"></i><b>Merah</b> tampak <i class="s-m"></i></span><span><i class="d-h"></i><b>Hijau</b> tampak <i class="s-h"></i></span></div></div>
    </div>`;
  const q = s => el.querySelector(s);
  const pilih = k => {
    const t = TIPE[k];
    el.querySelectorAll('.kartu-tipe').forEach(b => b.setAttribute('aria-pressed', b.dataset.tipe === k));
    q('.peta-img').style.filter = `url(#f-${k})`;
    q('.t-nama').textContent = t.nama; q('.t-sel').innerHTML = huruf(t.mati); q('.t-teks').textContent = t.teks;
    [['m', '#c62828'], ['h', '#2e7d32']].forEach(([i, c]) => { q('.d-' + i).style.background = c; q('.s-' + i).style.background = simulasi(c, t.m); });
  };
  el.querySelectorAll('.kartu-tipe').forEach(b => b.addEventListener('click', () => pilih(b.dataset.tipe)));
  pilih('deuteranopia');
  return el;
}

// ===== Bab 3: intip proses =====
const MERAH = '#ed594d';                                   // warna bunga merah, diambil dari peta.svg
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);   // "#rrggbb" -> [r, g, b] 0..1
const KOREKSI = [0.72, 0, 0, 0, 1.25, 0, 0, 0, 1];         // sama dengan filter f-hasil (tiruan)

// Daftar batang: [label, nilai, warna, teks, tebal?]
const batang = list => list.map(([n, v, c, teks, tebal]) =>
  `<div class="batang${tebal ? ' tebal' : ''}"><span>${n}</span><s style="--n:${v}%;--c:${c}"></s><b>${teks || Math.round(v) + '%'}</b></div>`).join('');
// Tiga kanal warna layar / cahaya
const kanal = nilai => batang(nilai.map((v, i) => [['Merah', 'Hijau', 'Biru'][i], v * 100, ['#e5534b', '#4fc79b', '#73b8f2'][i]]));
// Dua kotak warna: sebelum › sesudah
const pasangan = (a, ketA, b, ketB) =>
  `<div class="pasangan"><figure><i style="background:${a}"></i><figcaption>${ketA}</figcaption></figure><span>›</span><figure><i style="background:${b}"></i><figcaption>${ketB}</figcaption></figure></div>`;

const TAHAP = [
  { n: 'Asli', j: 'Gambar asli', f: 'none',
    t: 'Setiap titik di layar disusun dari tiga warna: merah, hijau, dan biru.',
    isi: () => kanal(rgb(MERAH)) },
  { n: 'Cahaya', j: 'Cahaya sebenarnya', f: 'url(#f-cahaya)',
    t: 'Angka layar diubah ke jumlah cahaya yang sebenarnya supaya hitungannya akurat.',
    isi: () => kanal(rgb(MERAH).map(lin)) },
  { n: 'Sel mata', j: 'Sel mata (LMS)', tiga: 1,
    t: 'Cahaya tadi dibaca jadi tiga angka: seberapa kuat tiap sel mata menangkapnya.',
    isi: () => {
      const c = rgb(MERAH).map(lin);
      return batang(['L', 'M', 'S'].map((k, i) => [`Sel ${k}`, HPE[k].reduce((jml, m, j) => jml + m * c[j], 0) * 100, ['#f28d4d', '#4fc79b', '#73b8f2'][i]]));
    } },
  { n: 'Simulasi', j: 'Simulasi', f: 'url(#f-deuteranopia)',
    t: 'Tanpa sel M, beginilah warna itu terlihat bagi deuteranopia.',
    isi: () => pasangan(MERAH, 'Aslinya', simulasi(MERAH, MAT.M), 'Yang terlihat') },
  { n: 'Pilih terbaik', j: 'Pilih terbaik', skor: 1,
    t: 'Yang tertukarnya paling sedikit disaring (selisih 0,5% dianggap sama), lalu dipilih yang paling terlihat berubah.',
    isi: () => '<p>Menghitung…</p>' },                       // diisi hasil hitungan di bagian bawah file
  { n: 'Hasil', j: 'Hasil', f: 'url(#f-hasil)', t: 'Menghitung…', isi: () => '' },
];

// Isi kartu kiri, beda-beda tergantung tahap
function pratinjau(s) {
  if (s.tiga) return `<div class="tiga">${['L', 'M', 'S'].map(c => `<figure><img src="${GAMBAR}" alt="" style="filter:url(#f-sel-${c})"><figcaption><i>${c}</i>Sel ${c}</figcaption></figure>`).join('')}</div>`;
  if (s.skor) return `<div class="banding-metode">
      <div class="pemenang"><img src="${GAMBAR}" alt="Hasil cara yang dipilih" style="filter:url(#f-hasil)"><span>Dipilih: ${s.menang ?? '…'}</span></div>
      ${(s.lain ?? []).map(([id, nama]) => `<figure><img src="${GAMBAR}" alt="" style="filter:url(#h-${id})"><figcaption>${nama}</figcaption></figure>`).join('')}
    </div>`;
  return `<div class="satu"><img src="${GAMBAR}" alt="" style="filter:${s.f}"></div>`;
}

function bab3() {
  // Filter tiruan untuk dua metode yang tidak terpilih
  document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    ${filter('f-dalton', '<feColorMatrix type="matrix" values="1 0 0 0 0 0 1 0 0 0 -0.3 0.3 1 0 0 0 0 0 1 0"/>')}
    ${filter('f-hue', '<feColorMatrix type="hueRotate" values="-35"/>')}
  </defs></svg>`);

  const el = document.createElement('div'); el.className = 'proses';
  el.innerHTML = `<div class="pentas"><div class="pratinjau"></div><div class="penjelasan-tahap" aria-live="polite"></div></div>
    <div class="rol">${TAHAP.map((s, i) => `<button class="tahap" data-i="${i}"><span class="gambar">${s.skor ? '<span class="mini-skor"><b style="height:30%"></b><b style="height:60%"></b><b style="height:90%"></b></span>' : `<img src="${GAMBAR}" alt="" style="filter:${s.tiga ? 'url(#f-sel-L)' : s.f}">`}</span><span class="nama-tahap"><i>${i + 1}</i>${s.n}</span></button>`).join('')}</div>`;

  const tampil = i => {
    const s = TAHAP[i], panel = el.querySelector('.penjelasan-tahap');
    el.querySelectorAll('.tahap').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    el.querySelector('.pratinjau').innerHTML = pratinjau(s);
    panel.innerHTML = `<small>Tahap ${i + 1}</small><h3>${s.j}</h3><p>${s.t}</p>
      <div class="telusur">
        <strong class="${s.skor ? '' : 'bertitik'}" style="--m:${MERAH}">${s.judulTelusur ?? 'Penelusuran warna merah di setiap tahap'}</strong>
        ${s.isi()}
      </div>
      <div class="nav-tahap">
        ${i ? `<button data-ke="${i - 1}">‹ ${TAHAP[i - 1].n}</button>` : ''}
        ${i < 5 ? `<button class="utama" data-ke="${i + 1}">${TAHAP[i + 1].n} ›</button>` : '<a class="utama" href="studio.html">Coba di Studio</a>'}
      </div>`;
    panel.querySelectorAll('[data-ke]').forEach(b => b.addEventListener('click', () => tampil(+b.dataset.ke)));
  };
  el.querySelectorAll('.tahap').forEach(b => b.addEventListener('click', () => tampil(+b.dataset.i)));
  tampil(0);   // mulai dari tahap 1
  return el;
}

// ===== Bab 5: pertanyaan umum =====
const FAQ = [
  ['Apakah ColorBridge alat diagnosis?', 'Bukan. ColorBridge hanya mensimulasikan dan memperbaiki gambar. Kalau kamu curiga ada gangguan penglihatan warna, periksakan ke dokter mata.'],
  ['Apakah koreksi menyembuhkan buta warna?', 'Tidak. Koreksi hanya mengubah warna di gambar supaya lebih mudah dibedakan. Penglihatan penderita sendiri tidak berubah.'],
  ['Kenapa hasil simulasi bisa beda dengan yang saya lihat?', 'Simulasi hanyalah perkiraan. Tiap penderita berbeda, tergantung tingkat keparahan dan kondisi cahaya, jadi hasilnya bisa tidak persis sama.'],
  ['Apakah gambar saya dikirim ke server?', 'Tidak. Gambar diproses di browser kamu dan tidak dikirim ke mana pun. Tidak ada akun, dan tidak ada gambar yang disimpan di luar perangkatmu.'],
  ['Apa bedanya protanopia dan protanomali?', 'Protanopia: sel L tidak berfungsi sama sekali. Protanomali: sel L masih berfungsi tapi lemah, jadi warna lebih mudah tertukar, hanya tidak seberat protanopia.'],
  ['Format gambar apa yang bisa dipakai?', 'PNG, JPG, dan WebP, dengan ukuran maksimal 10 MB.'],
];
function bab5() {
  const el = document.createElement('div'); el.className = 'tanya-isi';
  el.innerHTML = `<div class="kolom-kiri">
      <div class="catatan-diag"><h3>Bukan alat diagnosis</h3><p>ColorBridge mensimulasikan dan memperbaiki gambar. Kalau kamu curiga ada gangguan penglihatan warna, periksakan ke dokter mata.</p></div>
      <div class="ajakan-kecil"><h3>Lebih mudah sambil mencoba</h3><p>Buka Studio dan lihat hasilnya dari gambarmu sendiri.</p><a class="tombol biru" href="studio.html">Buka Studio</a></div>
    </div>
    <div class="faq">${FAQ.map(([q, a], i) => `<div class="tanya${i ? '' : ' buka'}"><button aria-expanded="${!i}">${q}</button><p ${i ? 'hidden' : ''}>${a}</p></div>`).join('')}</div>`;
  el.querySelectorAll('.tanya button').forEach(b => b.addEventListener('click', () => {   // satu jawaban terbuka pada satu waktu
    const buka = b.getAttribute('aria-expanded') !== 'true';
    el.querySelectorAll('.tanya').forEach(t => { t.classList.remove('buka'); t.querySelector('button').setAttribute('aria-expanded', false); t.querySelector('p').hidden = true; });
    if (buka) { b.parentElement.classList.add('buka'); b.setAttribute('aria-expanded', true); b.nextElementSibling.hidden = false; }
  }));
  return el;
}

// Pasang ketiga bab di tempat "menyusul"
for (const [n, f] of Object.entries({ 2: bab2, 3: bab3, 5: bab5 })) {
  const s = document.querySelector(`[data-bab="${n}"]`);
  s.classList.remove('belum'); s.classList.add('baru');
  s.querySelector('.catatan-belum').replaceWith(f());
}
buka(+(location.hash.match(/bab-(\d)/) || [0, 1])[1] || 1);

// ===== Bab 3 tahap 5 & 6: dihitung sungguhan, aturannya sama dengan Studio =====
(async () => {
  const img = new Image();
  img.src = GAMBAR;
  await img.decode();                                        // tunggu gambar siap

  const c = document.createElement('canvas');
  c.width = 960;
  c.height = Math.round(960 * img.naturalHeight / img.naturalWidth) || 720;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, c.width, c.height);
  const asli = x.getImageData(0, 0, c.width, c.height);

  // 400 titik contoh yang tersebar tetap, jadi angkanya sama setiap halaman dibuka
  const N = 400, sampel = new ImageData(N, 1);
  for (let k = 0; k < N; k++) {
    const px = Math.floor((k * .618034 % 1) * c.width), py = Math.floor((k + .5) / N * c.height);
    const p = (py * c.width + px) * 4;
    sampel.data.set(asli.data.subarray(p, p + 4), k * 4);
  }
  const keLab = d => Array.from({ length: N }, (_, k) => {
    const [r, g, b] = [0, 1, 2].map(i => lin(d[k * 4 + i] / 255));
    const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    const X = f((.4124 * r + .3576 * g + .1805 * b) / .95047), Y = f(.2126 * r + .7152 * g + .0722 * b), Z = f((.0193 * r + .1192 * g + .9505 * b) / 1.08883);
    return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
  });
  const dE = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

  // pasangan titik yang jelas berbeda bagi mata normal
  const labA = keLab(sampel.data), titik = [];
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (dE(labA[i], labA[j]) >= 25) titik.push([i, j]);
  const lihat = data => {                                    // jarak tiap pasangan di mata deuteranopia
    const l = keLab(simulasiGambar(data, 'deuteranopia', 1).data);
    return titik.map(([i, j]) => dE(l[i], l[j]));
  };
    const nilai = data => {
    const tukar = lihat(data).filter(d => d < 15).length / (titik.length || 1);
    const ub = keLab(data.data).reduce((jml, l, n) => jml + dE(labA[n], l), 0) / N;   // rata-rata perubahan warna
    return { tukar, ub };
  };
  const sebelum = nilai(sampel);
  const aman = sebelum.tukar < .01;                          // di bawah 1% = tidak perlu dikoreksi

  // saring yang tertukarnya paling sedikit (toleransi 0,5%), lalu ambil yang perubahannya paling tinggi
  const pilihTerbaik = daftar => {
    const min = Math.min(...daftar.map(h => h.tukar));
    const batas = Math.min(min + .005, Math.max(min, sebelum.tukar));
    return daftar.filter(h => h.tukar <= batas).reduce((a, b) => b.ub > a.ub ? b : a);
  };

  // Alih warna: cari kekuatan yang paling cocok dulu
  const alih = pilihTerbaik(KEKUATAN.map(k => ({ ...nilai(alihWarna(sampel, 'deuteranopia', 1, k)), k })));
  const CARA = {
    alih: ['Alih warna', d => alihWarna(d, 'deuteranopia', 1, alih.k)],
    daltonisasi: ['Daltonisasi', d => correctImageData(d, 'deuteranopia', 'daltonisasi', 1)],
    hue: ['Geser hue', d => correctImageData(d, 'deuteranopia', 'hue', 1)],
    kontras: ['Terang-gelap', d => correctImageData(d, 'deuteranopia', 'kontras', 1)],
  };
  const skor = Object.fromEntries(Object.entries(CARA).map(([id, [, ubah]]) => [id, id === 'alih' ? alih : nilai(ubah(sampel))]));
  const terpilih = pilihTerbaik(Object.values(skor));
  const juara = Object.keys(skor).find(id => skor[id] === terpilih);

  // gambar hasil tiap cara
  const keURL = data => { x.putImageData(data, 0, 0); return c.toDataURL(); };
  const hasil = Object.fromEntries(Object.entries(CARA).map(([id, [, ubah]]) => ['h-' + id, keURL(ubah(asli))]));
  hasil['f-hasil'] = aman ? keURL(asli) : hasil['h-' + juara];

  // ---------- isi tahap 5 ----------
  const persen = v => `${(v * 100).toFixed(1).replace('.', ',')}%`;
  const maks = Math.max(sebelum.tukar, ...Object.values(skor).map(s => s.tukar)) || 1;
  const baris = (nama, s, warna, pilih) => [nama, Math.max(2, s.tukar / maks * 100), warna, persen(s.tukar), pilih];
  Object.assign(TAHAP[4], {
    menang: aman ? 'Tidak diubah' : CARA[juara][0],
    lain: Object.keys(CARA).filter(id => aman || id !== juara).slice(0, 3).map(id => [id, CARA[id][0]]),
    judulTelusur: `Masih tertukar (awalnya ${persen(sebelum.tukar)})`,
    isi: () => batang(Object.keys(CARA).map(id => baris(CARA[id][0], skor[id], id === juara ? '#fff' : '#7fa6c4', !aman && id === juara))),
  });

  // ---------- isi tahap 6 ----------
  const satu = new ImageData(new Uint8ClampedArray([...rgb(MERAH).map(v => Math.round(v * 255)), 255]), 1, 1);
  const baru = aman ? MERAH : '#' + [...CARA[juara][1](satu).data.slice(0, 3)].map(v => v.toString(16).padStart(2, '0')).join('');
  Object.assign(TAHAP[5], {
    t: aman ? 'Gambar ini sudah aman, jadi warnanya tidak diubah.'
      : juara === 'alih' ? 'Beda merah-hijau dipindahkan ke terang-gelap dan biru-kuning, jadi lebih mudah dibedakan.'
      : `Warnanya diubah dengan cara ${CARA[juara][0]}, jadi lebih mudah dibedakan.`,
    isi: () => pasangan(simulasi(MERAH, MAT.M), 'Sebelum koreksi', simulasi(baru, MAT.M), 'Sesudah koreksi'),
  });

  // ganti gambar tiruan dengan hasil hitungan; gambar tahap 1-4 tidak disentuh
  const tukar = () => document.querySelectorAll('.proses img').forEach(el => {
    const cocok = (el.getAttribute('style') || '').match(/#(f-hasil|h-[a-z]+)/);
    if (cocok) { el.src = hasil[cocok[1]]; el.removeAttribute('style'); }
  });
  new MutationObserver(tukar).observe(document.querySelector('.proses'), { childList: true, subtree: true });
  tukar();
  // kalau tahap 5 atau 6 sudah terbuka, gambar ulang dengan angka yang baru
  const aktif = document.querySelector('.tahap[aria-pressed="true"]');
  if (aktif && +aktif.dataset.i >= 4) aktif.click();
})();