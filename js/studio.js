// ===== Warna =====
// Matriks Machado dkk. (2009), keparahan penuh, untuk linear RGB
const MAT = {
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.011820, 0.042940, 0.968881],
  protanopia:   [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  tritanopia:   [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.303900],
  akromatopsia: [0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722],
};
const MAKS_UKURAN = 10 * 1024 * 1024, MAKS_SISI = 1600, N = 400;
const JENIS = ['image/png', 'image/jpeg', 'image/webp'];

// Tabel konversi sRGB <-> linear, dihitung sekali supaya cepat
const LIN = new Float32Array(256).map((_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const ENC = new Uint8ClampedArray(4096).map((_, i) => { const v = i / 4095; return 255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055); });
const enc = v => ENC[Math.round(Math.min(1, Math.max(0, v)) * 4095)];

// RGB (data[o..o+2]) -> CIELAB, dan jarak warna ΔE76
function lab(d, o) {
  const r = LIN[d[o]], g = LIN[d[o + 1]], b = LIN[d[o + 2]];
  const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const x = f((.4124 * r + .3576 * g + .1805 * b) / .95047), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const dE = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const lum = (d, o) => .2126 * LIN[d[o]] + .7152 * LIN[d[o + 1]] + .0722 * LIN[d[o + 2]];

// Simulasi: sev 0..1, matriks dicampur dengan identitas (pendekatan)
function simulasi(src, tipe, sev) {
  const m = MAT[tipe].map((v, i) => (i % 4 === 0 ? 1 - sev : 0) + v * sev);
  const out = new ImageData(src.width, src.height), s = src.data, d = out.data;
  for (let i = 0; i < s.length; i += 4) {
    const r = LIN[s[i]], g = LIN[s[i + 1]], b = LIN[s[i + 2]];
    for (let k = 0; k < 3; k++) d[i + k] = enc(m[k * 3] * r + m[k * 3 + 1] * g + m[k * 3 + 2] * b);
    d[i + 3] = s[i + 3];
  }
  return out;
}

// ===== Tiga metode koreksi (pendekatan sederhana) =====
const METODE = {
  daltonisasi: ['Daltonisasi', 'Warna yang hilang dipindahkan ke kanal yang masih terlihat, supaya perbedaannya muncul kembali.'],
  geser: ['Geser hue', 'Rona warna diputar, sehingga pasangan yang menyatu terpisah oleh rona.'],
  terang: ['Terang-gelap', 'Merah digelapkan, hijau diterangkan: kontras tertinggi, tampilan tetap natural.'],
};
function koreksi(src, tipe, sev, metode) {
  const out = new ImageData(src.width, src.height), s = src.data, d = out.data;
  const sim = metode === 'daltonisasi' ? simulasi(src, tipe, sev).data : null;
  const th = (tipe === 'tritanopia' ? -50 : 50) * Math.PI / 180 * sev, cs = Math.cos(th), sn = Math.sin(th), k = .45 * sev;
  for (let i = 0; i < s.length; i += 4) {
    const r = LIN[s[i]], g = LIN[s[i + 1]], b = LIN[s[i + 2]];
    let R = r, G = g, B = b;
    if (metode === 'daltonisasi') {            // Fidaner: pindahkan "error" ke kanal yang masih terlihat
      const er = r - LIN[sim[i]], eg = g - LIN[sim[i + 1]], eb = b - LIN[sim[i + 2]];
      if (tipe === 'tritanopia') { R += er + .7 * eb; G += eg + .7 * eb; } else { G += .7 * er + eg; B += .7 * er + eb; }
    } else if (metode === 'geser') {           // putar warna di bidang YIQ, terang tetap
      const Y = .299 * r + .587 * g + .114 * b, I = .596 * r - .274 * g - .322 * b, Q = .211 * r - .523 * g + .312 * b;
      const I2 = I * cs - Q * sn, Q2 = I * sn + Q * cs;
      R = Y + .956 * I2 + .621 * Q2; G = Y - .272 * I2 - .647 * Q2; B = Y - 1.106 * I2 + 1.703 * Q2;
    } else {                                   // merah digelapkan, hijau diterangkan (tritanopia: biru vs kuning)
      const f = Math.min(1.7, Math.max(.3, 1 + k * (tipe === 'tritanopia' ? b - (r + g) / 2 : g - r)));
      R = r * f; G = g * f; B = b * f;
    }
    d[i] = enc(R); d[i + 1] = enc(G); d[i + 2] = enc(B); d[i + 3] = s[i + 3];
  }
  return out;
}

// ===== Penilaian: ΔE, kontras, ubah warna, lalu skor =====
let sampel, labA, pasangan;
function siapkanSampel(asli) {                 // N piksel acak, lalu pasangan yang berbeda jelas bagi mata normal
  sampel = new ImageData(N, 1);
  for (let k = 0; k < N; k++) { const p = (Math.random() * asli.width * asli.height | 0) * 4; sampel.data.set(asli.data.subarray(p, p + 4), k * 4); }
  labA = Array.from({ length: N }, (_, k) => lab(sampel.data, k * 4));
  pasangan = [];
  for (let t = 0; t < 8000 && pasangan.length < 2500; t++) {
    const i = Math.random() * N | 0, j = Math.random() * N | 0, d = dE(labA[i], labA[j]);
    if (i !== j && d >= 25) pasangan.push([i, j, d]);
  }
}
function ukur(kor, tipe, sev) {
  const sim = simulasi(kor, tipe, sev).data, labS = Array.from({ length: N }, (_, k) => lab(sim, k * 4));
  let de = 0, ket = 0, kon = 0;
  for (const [i, j, d] of pasangan) {
    const ds = dE(labS[i], labS[j]), a = lum(sim, i * 4), b = lum(sim, j * 4);
    de += ds; ket += Math.min(1, ds / d); kon += (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  }
  const n = pasangan.length || 1;
  let ub = 0; for (let k = 0; k < N; k++) ub += dE(labA[k], lab(kor.data, k * 4));
  const m = { de: de / n, ket: pasangan.length ? ket / n : 1, kon: pasangan.length ? kon / n : 1, ub: ub / N };
  m.skor = .4 * m.ket + .3 * Math.min(1, Math.max(0, (m.kon - 1) / 2)) + .3 * (1 - Math.min(1, m.ub / 30));
  return m;
}

// ===== Tampilan =====
const $ = id => document.getElementById(id);
const nilai = n => document.querySelector(`input[name="${n}"]:checked`).value;
const taruh = (c, img) => { c.width = img.width; c.height = img.height; c.getContext('2d').putImageData(img, 0, 0); };
const f2 = (v, n = 2) => v.toFixed(n).replace('.', ',');
const hex = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
const kotak = $('kotak'), bingkai = $('bingkai'), minis = [...document.querySelectorAll('.mini')];
// Nama warna: 46 nama, dicocokkan dengan jarak warna Lab
const NAMA = [
  ['Putih', 248, 248, 248], ['Abu-abu muda', 215, 215, 215], ['Abu-abu', 150, 150, 150], ['Abu-abu tua', 90, 90, 90], ['Hitam', 20, 20, 20],
  ['Krem', 250, 240, 205], ['Beige', 225, 205, 170],
  ['Merah', 220, 30, 40], ['Merah tua', 140, 10, 20], ['Merah anggur', 151, 0, 7], ['Merah bata', 178, 60, 45],
  ['Merah muda', 240, 150, 170], ['Merah jambu', 250, 195, 205], ['Magenta', 200, 30, 140],
  ['Oranye', 240, 125, 20], ['Oranye tua', 200, 90, 10], ['Persik', 250, 190, 150],
  ['Kuning', 245, 215, 30], ['Kuning tua', 200, 160, 20], ['Kuning muda', 250, 240, 160], ['Zaitun', 115, 115, 35], ['Khaki', 190, 180, 110],
  ['Cokelat', 120, 80, 40], ['Cokelat tua', 70, 45, 25], ['Cokelat muda', 170, 125, 80],
  ['Hijau', 40, 160, 60], ['Hijau tua', 20, 90, 40], ['Hijau daun muda', 88, 165, 86], ['Hijau limau', 170, 210, 40], ['Hijau mint', 175, 230, 205],
  ['Tosca', 0, 170, 170], ['Tosca tua', 0, 110, 110],
  ['Biru', 0, 114, 178], ['Biru tua', 20, 40, 110], ['Biru dongker', 15, 30, 70], ['Biru langit', 143, 203, 234], ['Biru muda', 175, 215, 240], ['Biru laut', 0, 90, 140], ['Nila', 75, 0, 130],
  ['Ungu', 120, 60, 160], ['Ungu tua', 70, 30, 100], ['Ungu muda', 200, 180, 230], ['Violet', 140, 80, 220],
];
const LAB_NAMA = NAMA.map(n => lab(new Uint8ClampedArray(n.slice(1)), 0));   // dihitung sekali
const namaWarna = (r, g, b) => {
  const l = lab(new Uint8ClampedArray([r, g, b]), 0);
  let t = 0;
  LAB_NAMA.forEach((c, i) => { if (dE(l, c) < dE(l, LAB_NAMA[t])) t = i; });   // ambil nama paling dekat
  return NAMA[t][0];
};

let asli = null, kecil = null, dasar = null, kor = null, hasil = {}, awal = null, terbaik = 'terang';
let tipe = 'deuteranopia', sev = 1, tampil = 'koreksi', titik = [];

function potong(bitmap, w, h) {                // potong gambar mengisi kotak w x h
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }), k = Math.max(w / bitmap.width, h / bitmap.height);
  x.drawImage(bitmap, (w - bitmap.width * k) / 2, (h - bitmap.height * k) / 2, bitmap.width * k, bitmap.height * k);
  return x.getImageData(0, 0, w, h);
}
function pesan(judul, ket, salah) {
  $('kotak-judul').textContent = judul; $('kotak-ket').textContent = ket;
  kotak.classList.toggle('kotak--salah', salah); kotak.hidden = false; $('dipakai').hidden = true;
}

async function muat(file) {
  if (!file) return;
  if (!JENIS.includes(file.type)) return pesan('File harus berupa gambar.', 'Pilih PNG, JPG, atau WebP.', true);
  if (file.size > MAKS_UKURAN) return pesan('File lebih dari 10 MB.', 'Kecilkan dulu, lalu coba lagi.', true);
  let bitmap;
  try { bitmap = await createImageBitmap(file); } catch { return pesan('Gambar tidak bisa dibaca.', 'Coba file yang lain.', true); }
  const skala = Math.min(1, MAKS_SISI / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * skala)), h = Math.max(1, Math.round(bitmap.height * skala));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0, w, h);
  asli = ctx.getImageData(0, 0, w, h);
  kecil = potong(bitmap, 390, 156);
  taruh($('c-thumb'), potong(bitmap, 608, 220));
  bitmap.close();
  siapkanSampel(asli);
  bingkai.style.setProperty('--r', w / h);
  bingkai.hidden = false; $('kosong').hidden = true;
  $('pengaturan').disabled = false; minis.forEach(m => m.disabled = false);
  kotak.hidden = true; $('dipakai').hidden = false; $('nama-berkas').textContent = file.name;
  titik = []; ubah();
  requestAnimationFrame(() => { const r = bingkai.getBoundingClientRect(); posisi(r.width / 2, r.height / 2); });
}

function render() {
  awal = ukur(sampel, tipe, sev);
  for (const m in METODE) hasil[m] = ukur(koreksi(sampel, tipe, sev, m), tipe, sev);
  terbaik = Object.keys(METODE).reduce((a, b) => hasil[b].skor > hasil[a].skor ? b : a);
  kor = koreksi(asli, tipe, sev, terbaik);     // koreksi penuh hanya untuk metode terpilih
  dasar = tampil === 'koreksi' ? kor : tampil === 'simulasi' ? simulasi(asli, tipe, sev) : asli;
  taruh($('c-dasar'), dasar);
  if (tampil === 'koreksi') taruh($('c-atas'), simulasi(kor, tipe, sev));
  minis.forEach(m => taruh(m.querySelector('canvas'), simulasi(kecil, m.dataset.tipe, sev)));
  daftarTitik(); isiHasil();
}
let menunggu = false;
const gambarUlang = () => { if (menunggu || !asli) return; menunggu = true; requestAnimationFrame(() => { menunggu = false; render(); }); };

function deskripsi() { return terbaik === 'terang' && tipe === 'tritanopia' ? 'Biru diterangkan, kuning digelapkan: kontras naik, tampilan tetap natural.' : METODE[terbaik][1]; }
function isiHasil() {
  const maks = hasil[terbaik].skor || 1, ubahKata = hasil[terbaik].kon >= awal.kon ? 'naik' : 'turun';
  $('h-metode').textContent = METODE[terbaik][0]; $('h-desc').textContent = deskripsi();
  $('baris-skor').innerHTML = Object.keys(METODE).map(m => `<div>${m === terbaik ? '<b>' : '<span>'}${METODE[m][0]}${m === terbaik ? '</b>' : '</span>'}<s style="--n:${Math.max(4, hasil[m].skor / maks * 100)}%"></s><b>${f2(hasil[m].skor)}</b></div>`).join('');
  $('h-kontras').textContent = `Kontras ${f2(awal.kon)} ${ubahKata} jadi ${f2(hasil[terbaik].kon)}`;
  $('d-judul').textContent = `Mengapa ${METODE[terbaik][0]} dipilih?`;
  $('d-tabel').innerHTML = Object.keys(METODE).map(m => `<tr${m === terbaik ? ' class="pilih"' : ''}><td>${METODE[m][0]}</td><td>${f2(hasil[m].de, 1)}</td><td>${f2(hasil[m].kon)}</td><td>${f2(hasil[m].ub, 1)}</td><td>${f2(hasil[m].skor)}</td></tr>`).join('');
  $('d-de').innerHTML = `${f2(awal.de, 1)} → ${f2(hasil[terbaik].de, 1)}`;
  $('d-kon').innerHTML = `${f2(awal.kon)} → ${f2(hasil[terbaik].kon)}`;
}

function ubah() {
  tipe = nilai('tipe'); sev = $('parah').value / 100; tampil = nilai('tampil');
  $('parah-nilai').textContent = `${$('parah').value}%`;
  $('kanvas-besar').dataset.mode = nilai('mode'); $('kanvas-besar').dataset.tampil = tampil;
  $('g-mode').disabled = tampil !== 'koreksi';   // lensa/pembatas hanya untuk Koreksi
  minis.forEach(m => m.setAttribute('aria-pressed', m.dataset.tipe === tipe));
  gambarUlang();
}
document.addEventListener('input', ubah);
minis.forEach(m => m.addEventListener('click', () => { document.querySelector(`input[name="tipe"][value="${m.dataset.tipe}"]`).checked = true; ubah(); }));

// Lensa dan pembatas mengikuti kursor atau jari
const posisi = (x, y) => { bingkai.style.setProperty('--x', x + 'px'); bingkai.style.setProperty('--y', y + 'px'); };
const geser = e => { const r = bingkai.getBoundingClientRect(); posisi(e.clientX - r.left, e.clientY - r.top); };
bingkai.addEventListener('pointermove', geser);
bingkai.addEventListener('pointerdown', e => { bingkai.setPointerCapture(e.pointerId); geser(e); });

// Titik warna: ketuk gambar untuk mengambil warnanya
bingkai.addEventListener('click', e => {
  if (!asli) return;                       // selalu ambil dari gambar ASLI, apa pun tab-nya
  const r = bingkai.getBoundingClientRect();
  const px = Math.min(asli.width - 1, Math.floor((e.clientX - r.left) / r.width * asli.width));
  const py = Math.min(asli.height - 1, Math.floor((e.clientY - r.top) / r.height * asli.height));
  const i = (py * asli.width + px) * 4;
  titik = [Array.from(asli.data.slice(i, i + 3)), ...titik].slice(0, 3);
  daftarTitik();
});
function daftarTitik() {
  $('daftar').innerHTML = titik.map(([r, g, b]) => {
    const s = simulasi(new ImageData(new Uint8ClampedArray([r, g, b, 255]), 1, 1), tipe, sev).data;
    return `<li><i style="background:rgb(${r} ${g} ${b})"></i><div><b>${namaWarna(r, g, b)}</b><small>${hex(r, g, b)}</small></div><i class="kecil" style="background:rgb(${s[0]} ${s[1]} ${s[2]})"></i></li>`;
  }).join('');
}

// Tombol hasil
$('unduh').addEventListener('click', () => {     // selalu mengunduh gambar terkoreksi
  if (!kor) return;
  const c = document.createElement('canvas'); taruh(c, kor);
  c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'colorbridge-hasil.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
});
$('banding').addEventListener('click', () => {   // sebelum dan sesudah: Koreksi + pembatas
  if (!asli) return;
  document.querySelector('input[name="tampil"][value="koreksi"]').checked = true;
  document.querySelector('input[name="mode"][value="pembatas"]').checked = true; ubah();
});
const detail = $('detail');
$('lihat').addEventListener('click', () => { if (!asli) return; detail.hidden = false; $('tutup').focus(); });
const tutup = () => { detail.hidden = true; $('lihat').focus(); };
$('tutup').addEventListener('click', tutup);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !detail.hidden) tutup(); });

// Unggah: klik atau tarik dan lepas
$('berkas').addEventListener('change', e => { muat(e.target.files[0]); e.target.value = ''; });
['dragover', 'drop'].forEach(j => window.addEventListener(j, e => e.preventDefault()));
kotak.addEventListener('dragover', () => kotak.classList.add('kotak--tarik'));
kotak.addEventListener('dragleave', e => { if (!kotak.contains(e.relatedTarget)) kotak.classList.remove('kotak--tarik'); });
kotak.addEventListener('drop', e => { kotak.classList.remove('kotak--tarik'); muat(e.dataTransfer.files[0]); });
ubah();