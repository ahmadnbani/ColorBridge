import { TO_LINEAR as LIN } from './colorspace.js';
import { simulateImageData as simulasi } from './simulate.js';
import { correctImageData, alihWarna, KEKUATAN } from './correct.js';

const MAKS_UKURAN = 10 * 1024 * 1024, MAKS_SISI = 1600, N = 400;
const JENIS = ['image/png', 'image/jpeg', 'image/webp'];

// RGB (data[o..o+2]) -> CIELAB, dan jarak warna ΔE76
function lab(d, o) {
  const r = LIN[d[o]], g = LIN[d[o + 1]], b = LIN[d[o + 2]];
  const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const x = f((.4124 * r + .3576 * g + .1805 * b) / .95047), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const dE = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const lum = (d, o) => .2126 * LIN[d[o]] + .7152 * LIN[d[o + 1]] + .0722 * LIN[d[o + 2]];

// Nama dan penjelasan tiap metode (hitungannya ada di correct.js)
const METODE = {
  alih: ['Alih warna', 'Beda merah-hijau dipindahkan ke terang-gelap dan biru-kuning, yang masih bisa dilihat.'],
  daltonisasi: ['Daltonisasi', 'Warna yang hilang dipindahkan ke kanal yang masih terlihat, supaya perbedaannya muncul kembali.'],
  hue: ['Geser hue', 'Rona warna diputar, sehingga pasangan yang menyatu terpisah oleh rona.'],
  kontras: ['Terang-gelap', 'Terang dan gelap warna diubah supaya pasangan yang menyatu terpisah.'],
};
const PENJELASAN_ALIH = {   // penjelasan khusus tipe selain merah-hijau
  tritanopia: 'Beda biru-kuning dipindahkan ke terang-gelap dan merah-hijau, yang masih bisa dilihat.',
  akromatopsia: 'Beda warna diubah jadi beda terang-gelap, satu-satunya yang masih terlihat.',
};
const BATAS_TERTUKAR = 15;    // ΔE di bawah ini dianggap sulit dibedakan penderita
const BATAS_AMAN = .01;       // pasangan tertukar di bawah 1% = gambar tidak perlu dikoreksi
let kekuatan = KEKUATAN[0];   // kekuatan Alih warna yang terpilih untuk gambar ini

// 'aman' berarti warna dibiarkan apa adanya
const koreksi = (src, tipe, sev, metode) =>
  metode === 'aman' ? src :
  metode === 'alih' ? alihWarna(src, tipe, sev, kekuatan) :
  correctImageData(src, tipe, metode, sev);

// ===== Penilaian: berapa pasangan warna yang masih tertukar =====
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
// kena = daftar penanda pasangan yang tertukar pada gambar asli
function ukur(kor, tipe, sev, kena) {
  const sim = simulasi(kor, tipe, sev).data, labS = Array.from({ length: N }, (_, k) => lab(sim, k * 4));
  let de = 0, kon = 0, tukar = 0, pisah = 0, jumlahKena = 0;
  const tanda = pasangan.map(([i, j], n) => {
    const ds = dE(labS[i], labS[j]), a = lum(sim, i * 4), b = lum(sim, j * 4);
    de += ds; kon += (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    if (ds < BATAS_TERTUKAR) tukar++;
    if (kena?.[n]) { pisah += ds; jumlahKena++; }       // sejauh apa pasangan bermasalah kini terpisah
    return ds < BATAS_TERTUKAR;
  });
  const n = pasangan.length || 1;
  let ub = 0; for (let k = 0; k < N; k++) ub += dE(labA[k], lab(kor.data, k * 4));
  return { de: de / n, kon: pasangan.length ? kon / n : 1, ub: ub / N, tukar: tukar / n,
           skor: 1 - tukar / n, pisah: jumlahKena ? pisah / jumlahKena : 0, tanda };
}
const TOLERANSI = .005;   // selisih warna tertukar sampai 0,5% dianggap sama bagus
// Saring yang tertukarnya paling sedikit (plus toleransi), lalu ambil yang perubahan warnanya paling tinggi
function pilihTerbaik(daftar, tukarAsli) {
  const min = Math.min(...daftar.map(h => h.tukar));
  const batas = Math.min(min + TOLERANSI, Math.max(min, tukarAsli));   // jangan lebih buruk dari gambar asli
  return daftar.filter(h => h.tukar <= batas).reduce((a, b) => b.ub > a.ub ? b : a);
}

// ===== Tampilan =====
const $ = id => document.getElementById(id);
const nilai = n => document.querySelector(`input[name="${n}"]:checked`).value;
const taruh = (c, img) => { c.width = img.width; c.height = img.height; c.getContext('2d').putImageData(img, 0, 0); };
const f2 = (v, n = 2) => v.toFixed(n).replace('.', ',');
const hex = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
const kotak = $('kotak'), bingkai = $('bingkai'), minis = [...document.querySelectorAll('.mini')];
// Nama warna: 46 nama, dicocokkan dengan jarak warna Lab
// Nama warna: tiap nama punya satu nilai RGB, dicocokkan dengan jarak warna Lab
const NAMA = [
  // netral
  ['Putih', 248, 248, 248], ['Putih tulang', 242, 236, 222], ['Putih kebiruan', 232, 242, 250], ['Abu-abu muda', 211, 211, 211], ['Perak', 184, 184, 184],
  ['Abu-abu', 145, 145, 145], ['Abu-abu tua', 95, 95, 95], ['Arang', 55, 58, 62], ['Hitam', 15, 15, 15],
  // abu-abu bernuansa
  ['Abu kebiruan muda', 182, 194, 205], ['Abu kebiruan', 122, 140, 160], ['Abu kebiruan tua', 68, 82, 100],
  ['Abu kehijauan muda', 181, 190, 180], ['Abu kehijauan', 128, 146, 130], ['Abu kehijauan tua', 72, 88, 76],
  ['Abu tosca muda', 180, 196, 196], ['Abu tosca tua', 50, 82, 84], ['Abu hangat', 172, 160, 148], ['Abu kecokelatan', 122, 108, 98], ['Abu keunguan', 146, 134, 160],
  // krem
  ['Krem', 250, 238, 200], ['Beige', 225, 205, 170], ['Pasir', 210, 180, 125], ['Khaki', 190, 180, 110],
  // merah
  ['Merah', 220, 30, 40], ['Merah terang', 255, 55, 45], ['Merah tua', 150, 12, 22], ['Merah gelap', 85, 12, 18], ['Merah anggur', 120, 25, 58],
  ['Merah bata', 178, 62, 46], ['Merah koral', 245, 105, 92], ['Salmon', 248, 140, 118], ['Merah mawar', 195, 45, 90],
  // merah muda
  ['Merah muda', 240, 150, 170], ['Merah muda terang', 255, 80, 165], ['Merah muda kusam', 190, 128, 138], ['Merah jambu', 250, 195, 205], ['Merah jambu pucat', 252, 228, 230],
  ['Magenta', 200, 30, 140], ['Magenta terang', 245, 30, 220],
  // oranye
  ['Oranye', 240, 125, 20], ['Oranye terang', 255, 165, 40], ['Oranye tua', 200, 88, 10], ['Persik', 250, 190, 150], ['Oranye muda', 245, 165, 100],
  ['Terakota', 198, 100, 72], ['Cokelat karat', 165, 72, 25],
  // kuning
  ['Kuning', 245, 215, 30], ['Kuning cerah', 255, 248, 40], ['Kuning muda', 250, 238, 150], ['Kuning pucat', 253, 250, 210], ['Kuning emas', 228, 172, 25],
  ['Kuning mustard', 188, 152, 35], ['Kuning kehijauan', 215, 225, 70],
  // cokelat
  ['Cokelat', 122, 80, 42], ['Cokelat muda', 170, 125, 80], ['Cokelat susu', 192, 158, 128], ['Cokelat tua', 75, 48, 28], ['Cokelat gelap', 40, 28, 22],
  ['Cokelat kemerahan', 125, 62, 50], ['Cokelat kusam', 105, 88, 68], ['Perunggu', 165, 118, 45],
  // zaitun
  ['Zaitun', 122, 118, 32], ['Zaitun tua', 78, 76, 28], ['Zaitun muda', 165, 162, 65], ['Zaitun kusam', 122, 132, 88], ['Hijau lumut', 92, 118, 50],
  // hijau
  ['Hijau', 40, 160, 60], ['Hijau terang', 45, 215, 70], ['Hijau neon', 60, 255, 30], ['Hijau tua', 25, 98, 42], ['Hijau gelap', 14, 50, 28],
  ['Hijau daun muda', 105, 175, 78], ['Hijau muda', 148, 215, 128], ['Hijau pucat', 208, 240, 200], ['Hijau limau', 168, 212, 40], ['Hijau mint', 172, 232, 204],
  ['Hijau sage', 150, 178, 142], ['Hijau zamrud', 0, 145, 102], ['Hijau botol', 28, 72, 55], ['Hijau laut', 62, 162, 122], ['Hijau mint terang', 40, 240, 170],
  // tosca dan sian
  ['Tosca', 0, 168, 165], ['Tosca muda', 110, 208, 200], ['Tosca pucat', 195, 236, 232], ['Tosca kusam', 92, 145, 145], ['Tosca tua', 0, 110, 112],
  ['Tosca gelap', 10, 62, 68], ['Sian', 0, 222, 240], ['Sian tua', 0, 150, 185],
  // biru
  ['Biru', 0, 114, 185], ['Biru terang', 35, 145, 255], ['Biru murni', 20, 20, 240], ['Biru royal', 62, 100, 215], ['Biru kobalt', 0, 72, 172],
  ['Biru tua', 22, 42, 115], ['Biru dongker', 18, 32, 72], ['Biru kehitaman', 12, 18, 38], ['Biru laut', 0, 88, 132], ['Biru baja', 72, 130, 178],
  ['Biru kusam', 98, 126, 168], ['Biru gelap kusam', 45, 60, 95], ['Biru langit', 140, 202, 238], ['Biru muda', 172, 214, 242], ['Biru pucat', 214, 232, 250],
  ['Biru lavender', 155, 170, 232], ['Biru keunguan', 92, 82, 198],
  // ungu
  ['Ungu', 125, 55, 160], ['Ungu terang', 175, 45, 230], ['Ungu tua', 72, 28, 102], ['Ungu gelap', 42, 18, 55], ['Ungu muda', 198, 175, 232],
  ['Ungu pucat', 230, 220, 248], ['Violet', 142, 88, 225], ['Nila', 72, 10, 140], ['Ungu anggrek', 202, 108, 205], ['Ungu plum', 135, 55, 115],
  ['Ungu kusam', 118, 98, 130], ['Ungu kemerahan muda', 178, 135, 165],
];
const LAB_NAMA = NAMA.map(n => lab(new Uint8ClampedArray(n.slice(1)), 0));   // dihitung sekali
const BATAS_MIRIP = 15;   // jarak di atas ini: nama hanya mendekati, jadi diberi kata "Mirip"
const namaWarna = (r, g, b) => {
  const l = lab(new Uint8ClampedArray([r, g, b]), 0);
  let t = 0;
  LAB_NAMA.forEach((c, i) => { if (dE(l, c) < dE(l, LAB_NAMA[t])) t = i; });   // ambil nama paling dekat
  const nama = NAMA[t][0];
  return dE(l, LAB_NAMA[t]) > BATAS_MIRIP ? `Mirip ${nama.toLowerCase()}` : nama;
};

let asli = null, kecil = null, dasar = null, kor = null, hasil = {}, awal = null, terbaik = 'kontras';
let tipe = null, sev = 1, tampil = 'asli', sumber = 'asli', titik = [];   // null = belum pilih tipe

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
  titik = []; pilihanAwal(); ubah();
  requestAnimationFrame(() => { const r = bingkai.getBoundingClientRect(); posisi(r.width / 2, r.height / 2); });
}

function render() {
  if (!tipe) {                                  // belum pilih tipe: tampilkan gambar asli saja
    kor = null; dasar = asli;
    taruh($('c-dasar'), dasar);
    minis.forEach(m => taruh(m.querySelector('canvas'), simulasi(kecil, m.dataset.tipe, sev)));
    daftarTitik(); kosongkanHasil();
    return;
  }
  awal = ukur(sampel, tipe, sev);
  const nilaiMetode = m => ukur(koreksi(sampel, tipe, sev, m), tipe, sev, awal.tanda);
  // coba semua kekuatan Alih warna, ambil yang terbaik menurut aturan yang sama
  const alih = pilihTerbaik(KEKUATAN.map(k => { kekuatan = k; return { ...nilaiMetode('alih'), k }; }), awal.tukar);
  kekuatan = alih.k;
  hasil = { alih };
  for (const m of ['daltonisasi', 'hue', 'kontras']) hasil[m] = nilaiMetode(m);
  const juara = pilihTerbaik(Object.values(hasil), awal.tukar);
  terbaik = awal.tukar < BATAS_AMAN || juara.tukar >= awal.tukar ? 'aman' : Object.keys(hasil).find(m => hasil[m] === juara);
  kor = koreksi(asli, tipe, sev, terbaik);     // koreksi penuh hanya untuk metode terpilih
  // Lapisan bawah = sisi kiri pembatas. Selalu gambar asli, kecuali Simulasi "Dari: Hasil koreksi"
  dasar = tampil === 'simulasi' && sumber === 'koreksi' ? kor : asli;
  taruh($('c-dasar'), dasar);
  // Lapisan atas = sisi kanan pembatas atau isi lensa
  if (tampil === 'koreksi') taruh($('c-atas'), kor);                               // hasil koreksi
  if (tampil === 'simulasi') taruh($('c-atas'), simulasi(dasar, tipe, sev));       // dilihat penderita
  minis.forEach(m => taruh(m.querySelector('canvas'), simulasi(kecil, m.dataset.tipe, sev)));
  daftarTitik(); isiHasil();
}
let menunggu = false;
const gambarUlang = () => { if (menunggu || !asli) return; menunggu = true; requestAnimationFrame(() => { menunggu = false; render(); }); };

const persen = v => `${f2(v * 100, 1)}%`;
function isiHasil() {
  const aman = terbaik === 'aman', pakai = aman ? awal : hasil[terbaik];
  const maks = Math.max(...Object.keys(METODE).map(m => hasil[m].skor)) || 1;
  $('h-metode').textContent = aman ? (awal.tukar < BATAS_AMAN ? 'Sudah aman' : 'Tidak diubah') : METODE[terbaik][0];
  $('h-desc').textContent = aman
    ? (awal.tukar < BATAS_AMAN ? 'Gambar ini sudah aman: hampir tidak ada warna yang tertukar, jadi warnanya tidak diubah.' : 'Belum ada cara yang membuat warnanya lebih mudah dibedakan, jadi gambar tidak diubah.')
    : terbaik === 'alih' ? PENJELASAN_ALIH[tipe] ?? METODE.alih[1] : METODE[terbaik][1];
  $('baris-skor').innerHTML = Object.keys(METODE).map(m => {
    const tag = m === terbaik ? 'b' : 'span';
    return `<div><${tag}>${METODE[m][0]}</${tag}><s style="--n:${Math.max(4, hasil[m].skor / maks * 100)}%"></s><b>${f2(hasil[m].skor)}</b></div>`;
  }).join('');
  $('h-kontras').textContent = `Tertukar ${persen(awal.tukar)} → ${persen(pakai.tukar)}`;
  $('d-judul').textContent = aman ? 'Mengapa tidak dikoreksi?' : `Mengapa ${METODE[terbaik][0]} dipilih?`;
  $('d-tabel').innerHTML = Object.keys(METODE).map(m => `<tr${m === terbaik ? ' class="pilih"' : ''}><td>${METODE[m][0]}</td><td>${f2(hasil[m].de, 1)}</td><td>${f2(hasil[m].kon)}</td><td>${f2(hasil[m].ub, 1)}</td><td>${persen(hasil[m].tukar)}</td></tr>`).join('');
  $('d-de').innerHTML = `${persen(awal.tukar)} → ${persen(pakai.tukar)}`;
  $('d-kon').innerHTML = `${f2(awal.kon)} → ${f2(pakai.kon)}`;
}

// Setiap gambar baru: kembali ke tab Asli dan belum ada tipe yang dipilih
function pilihanAwal() {
  document.querySelectorAll('input[name="tipe"]').forEach(r => r.checked = false);
  document.querySelector('input[name="tampil"][value="asli"]').checked = true;
  $('detail').hidden = true;
  window.dispatchEvent(new Event('resize'));    // supaya sorotan biru di tab ikut pindah
}
function kosongkanHasil() {
  $('h-metode').textContent = '–';
  $('h-desc').textContent = 'Pilih tipe buta warna untuk melihat metode terbaiknya.';
  $('baris-skor').innerHTML = ''; $('h-kontras').textContent = '';
}

function ubah() {
  tipe = document.querySelector('input[name="tipe"]:checked')?.value ?? null;   // boleh kosong
  sev = $('parah').value / 100; tampil = nilai('tampil'); sumber = nilai('sumber');
  $('parah-nilai').textContent = `${$('parah').value}%`;
  $('kanvas-besar').dataset.mode = nilai('mode'); $('kanvas-besar').dataset.tampil = tampil;
  $('g-mode').disabled = tampil === 'asli';      // lensa/pembatas untuk Koreksi dan Simulasi
  $('g-sumber').hidden = tampil !== 'simulasi';  // pilihan "Dari" hanya di Simulasi
  // Koreksi, Simulasi, dan tombol hasil baru bisa dipakai setelah tipe dipilih
  document.querySelectorAll('input[name="tampil"]:not([value="asli"])').forEach(r => r.disabled = !tipe);
  ['unduh', 'banding', 'lihat'].forEach(id => $(id).disabled = !tipe);
  tulisLabel();
  minis.forEach(m => m.setAttribute('aria-pressed', m.dataset.tipe === tipe));
  gambarUlang();
}
document.addEventListener('input', ubah);

// Nama tiap sisi mengikuti tab, supaya jelas mana gambar yang mana
function tulisLabel() {
  const dariKoreksi = tampil === 'simulasi' && sumber === 'koreksi';
  const kiri = dariKoreksi ? 'Hasil koreksi' : 'Asli';
  const kanan = tampil === 'simulasi' ? 'Dilihat penderita' : 'Hasil koreksi';
  $('teks-kiri').textContent = kiri;
  $('teks-kanan').textContent = kanan;
  document.querySelector('.label-lensa').textContent = kanan;
  $('c-dasar').setAttribute('aria-label', `Gambar ${kiri.toLowerCase()}`);
  $('c-atas').setAttribute('aria-label', `Gambar ${kanan.toLowerCase()}`);
  // arti lingkaran kecil di panel Titik warna
  const kecilnya = tampil === 'koreksi' ? 'hasil koreksi' : dariKoreksi ? 'hasil koreksi dilihat penderita' : 'dilihat penderita';
  $('ket-titik').textContent = tipe ? `Ketuk gambar. Lingkaran besar = warna asli, lingkaran kecil = ${kecilnya}.` : 'Ketuk gambar. Lingkaran besar = warna asli.';
}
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
    let bulatKecil = '';                        // lingkaran kecil baru ada kalau tipe sudah dipilih
    if (tipe) {
      const px = new ImageData(new Uint8ClampedArray([r, g, b, 255]), 1, 1);
      // warna lingkaran kecil = warna yang sama di sisi kanan gambar
      const s = (tampil === 'koreksi' ? koreksi(px, tipe, sev, terbaik)
        : simulasi(tampil === 'simulasi' && sumber === 'koreksi' ? koreksi(px, tipe, sev, terbaik) : px, tipe, sev)).data;
      bulatKecil = `<i class="kecil" style="background:rgb(${s[0]} ${s[1]} ${s[2]})"></i>`;
    }
    return `<li><i style="background:rgb(${r} ${g} ${b})"></i><div><b>${namaWarna(r, g, b)}</b><small>${hex(r, g, b)}</small></div>${bulatKecil}</li>`;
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

$('lihat').addEventListener('click', () => {
  if (!asli) return;
  detail.closest('.kolom').classList.add('tanpa-ulang'); // kotak lain tidak mengulang animasinya
  detail.hidden = false;
  $('tutup').focus({ preventScroll: true });
});

let menutup = false;                       // cegah klik ganda saat sedang menutup
async function tutup() {
  if (detail.hidden || menutup) return;
  menutup = true;

  // Hanya panel detail yang bergerak: turun sambil memudar
  const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const turun = detail.animate(
    [{ translate: '0 0', opacity: 1 }, { translate: '0 100%', opacity: 0 }],
    { duration: tenang ? 0 : 380, easing: 'cubic-bezier(.5, 0, .75, 0)', fill: 'forwards' }
  );
  await turun.finished;                    // tunggu sampai turun, baru disembunyikan

  detail.hidden = true;
  turun.cancel();                          // bersihkan, supaya saat dibuka lagi posisinya normal
  menutup = false;
  $('lihat').focus({ preventScroll: true }); // fokus kembali tanpa menggeser halaman
}

$('tutup').addEventListener('click', tutup);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !detail.hidden) tutup(); });

// Unggah: klik atau tarik dan lepas
$('berkas').addEventListener('change', e => { muat(e.target.files[0]); e.target.value = ''; });
['dragover', 'drop'].forEach(j => window.addEventListener(j, e => e.preventDefault()));
kotak.addEventListener('dragover', () => kotak.classList.add('kotak--tarik'));
kotak.addEventListener('dragleave', e => { if (!kotak.contains(e.relatedTarget)) kotak.classList.remove('kotak--tarik'); });
kotak.addEventListener('drop', e => { kotak.classList.remove('kotak--tarik'); muat(e.dataTransfer.files[0]); });
ubah();

// Dipakai tutorial: kembalikan Studio ke keadaan belum ada gambar
document.addEventListener('tur:kosongkan', () => {
  asli = kecil = dasar = kor = awal = null; titik = []; hasil = {};
  bingkai.hidden = true; $('kosong').hidden = false;
  $('pengaturan').disabled = true;
  minis.forEach(m => {                            // bersihkan miniatur
    m.disabled = true;
    const c = m.querySelector('canvas');
    c.getContext('2d').clearRect(0, 0, c.width, c.height);
  });
  pesan('Tarik atau klik di sini', 'PNG, JPG, WebP, maks. 10 MB', false);
  pilihanAwal(); ubah(); daftarTitik(); kosongkanHasil();
  $('h-desc').textContent = 'Unggah gambar untuk melihat metode terbaiknya.';
});