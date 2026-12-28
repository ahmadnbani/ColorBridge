// =====================================================
// tutorial.js - TUR SINGKAT HALAMAN STUDIO
// =====================================================
const $ = id => document.getElementById(id);
const HP = matchMedia('(max-width: 720px)');
const KUNCI = 'cb-tur';                 // penanda "sudah pernah buka tutorial"

// Isi tiap langkah. sasaran = bagian yang disorot, atur = pilihan yang dinyalakan otomatis
const LANGKAH = [
  { judul: 'Masukin gambar', sasaran: () => '.kamera-tombol, #kotak, #dipakai',
    teks: 'Tarik gambar ke kotak ini, klik untuk memilih file, atau tekan Ambil foto untuk memakai kamera. File PNG, JPG, atau WebP, maksimal 10 MB.' },
  { judul: 'Pilih tipe dan keparahan', sasaran: () => HP.matches ? '#pengaturan > *, .strip' : '#pengaturan > *',
    atur: { tipe: 'deuteranopia', tampil: 'asli' },
    teks: 'Pilih jenis buta warna yang mau dicoba, lalu geser Keparahan dari ringan sampai berat.' },
  { judul: 'Simulasi: lihat dari mata mereka', sasaran: () => '.studio-tab, .studio-sumber, .panggung',
    atur: { tipe: 'deuteranopia', tampil: 'simulasi', sumber: 'asli', mode: 'pembatas' },
    teks: 'Simulasi memperkirakan tampilan gambar di mata orang buta warna. Sisi kanan menunjukkan warna yang jadi mirip dan susah dibedakan.',
    contoh: [['Mata normal', '#c8372d', '#4c8b2f'], ['Deuteranopia', '#8a7a2c', '#837a35']] },
  { judul: 'Koreksi: bantu mereka membedakan', sasaran: () => '.studio-tab, .panggung',
    atur: { tipe: 'deuteranopia', tampil: 'koreksi', mode: 'pembatas' },
    teks: 'Koreksi mengubah warna gambar supaya lebih mudah dibedakan. Ini bukan menyembuhkan atau membuat mereka melihat warna asli. Ilustrasi di mata penderita:',
    contoh: [['Tanpa koreksi', '#8a7a2c', '#837a35'], ['Setelah koreksi', '#544a1a', '#b0a34a']] },
  { judul: 'Bandingkan', sasaran: () => '#g-mode, .panggung, .titik-warna',
    atur: { tipe: 'deuteranopia', tampil: 'koreksi', mode: 'lensa' },
    teks: 'Lensa untuk mengintip sebagian gambar, Pembatas untuk membandingkan kiri dan kanan. Ketuk gambar untuk tahu nama warnanya di panel Titik warna.' },
  { judul: 'Ambil hasilnya', sasaran: () => '.hasil',
    atur: { tipe: 'deuteranopia', tampil: 'koreksi' },
    teks: 'ColorBridge memilih metode dengan skor terbaik. Klik Lihat detail untuk alasannya, atau Unduh hasil untuk menyimpan gambarnya.' },
];

// ---------- Buat tombol di panel kiri ----------
const tombol = document.createElement('button');
tombol.type = 'button';
tombol.className = 'tur-tombol';
tombol.innerHTML = '<i aria-hidden="true">?</i><span>Cara pakai Studio<small>Baru pertama? Mulai di sini</small></span>';
document.querySelector('.kiri').append(tombol);
try { if (!localStorage.getItem(KUNCI)) tombol.classList.add('tur-tombol--baru'); } catch { /* penyimpanan diblokir */ }

// ---------- Buat lapisan tutorial ----------
const tur = document.createElement('dialog');   // dialog: halaman di belakang otomatis terkunci, Esc menutup
tur.className = 'tur';
tur.setAttribute('aria-labelledby', 'tur-judul');
tur.innerHTML = `
  <div class="tur-sorot"></div>
  <section class="tur-kartu">
    <span class="tur-ekor"></span>
    <div class="tur-atas"><span id="tur-nomor"></span><button type="button" data-aksi="lewati">Lewati</button></div>
    <div class="tur-garis"><s></s></div>
    <h2 id="tur-judul"></h2>
    <p id="tur-teks" aria-live="polite"></p>
    <div class="tur-contoh" id="tur-contoh" aria-hidden="true"></div>
    <div class="tur-kaki">
      <button type="button" data-aksi="kembali">Kembali</button>
      <button type="button" data-aksi="lanjut" class="tur-lanjut">Lanjut</button>
    </div>
  </section>`;
document.body.append(tur);

const sorot = tur.querySelector('.tur-sorot');
const kartu = tur.querySelector('.tur-kartu');
const cari = aksi => tur.querySelector(`[data-aksi="${aksi}"]`);

let ke = 0, antrean = 0, memuat = null, pakaiContoh = false, simpanan = {};

// Tunggu dua frame, supaya tata letak dan gambar selesai diperbarui
const jeda = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

// Catat dan pasang pilihan radio
const ambil = () => Object.fromEntries(['tipe', 'tampil', 'sumber', 'mode']
  .map(n => [n, document.querySelector(`input[name="${n}"]:checked`)?.value]));
function pasang(pilihan) {
  for (const [nama, v] of Object.entries(pilihan))
    document.querySelectorAll(`input[name="${nama}"]`).forEach(r => r.checked = r.value === v);
  document.dispatchEvent(new Event('input'));    // studio.js menggambar ulang
  window.dispatchEvent(new Event('resize'));     // sorotan tab ikut pindah
}

// Gambar contoh (apel merah di antara daun) dibuat langsung lewat canvas, tanpa file tambahan
function muatContoh() {
  pakaiContoh = true;
  const c = document.createElement('canvas');
  c.width = 960; c.height = 640;
  const x = c.getContext('2d');
  const bulat = (px, py, r, warna) => { x.fillStyle = warna; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill(); };
  x.fillStyle = '#3f6b2a'; x.fillRect(0, 0, 960, 640);
  const daun = ['#4f7f32', '#5c8c38', '#467a30', '#689440'];
  for (let i = 0; i < 260; i++) bulat((i * 137) % 960, (i * 89) % 640, 26 + (i % 5) * 7, daun[i % 4]);
  [[190, 180], [470, 130], [760, 220], [290, 430], [590, 370], [830, 490]].forEach(([px, py]) => {
    bulat(px, py, 62, '#b83a2e');
    bulat(px - 20, py - 20, 14, '#d9685a');       // kilap apel
  });

  return new Promise(selesai => {
    // selesai begitu studio.js menampilkan gambarnya
    const amati = new MutationObserver(() => { amati.disconnect(); jeda().then(selesai); });
    amati.observe($('bingkai'), { attributeFilter: ['hidden'] });
    c.toBlob(blob => {                            // "unggah" lewat input file yang sudah ada
      const data = new DataTransfer();
      data.items.add(new File([blob], 'contoh-tutorial.png', { type: 'image/png' }));
      $('berkas').files = data.files;
      $('berkas').dispatchEvent(new Event('change'));
    });
  });
}

// Letakkan sorotan dan kartu di sekitar bagian yang dijelaskan
function posisikan() {
  if (!tur.open) return;
  const kotak = [...document.querySelectorAll(LANGKAH[ke].sasaran())]
    .map(el => el.getBoundingClientRect())
    .filter(r => r.width > 2 && r.height > 2);   // abaikan elemen tersembunyi
  if (!kotak.length) return;

  const L = Math.min(...kotak.map(r => r.left)) - 8, T = Math.min(...kotak.map(r => r.top)) - 8;
  const R = Math.max(...kotak.map(r => r.right)) + 8, B = Math.max(...kotak.map(r => r.bottom)) + 8;
  Object.assign(sorot.style, { left: `${L}px`, top: `${T}px`, width: `${R - L}px`, height: `${B - T}px` });

  if (HP.matches) { kartu.dataset.sisi = 'hp'; kartu.style.left = kartu.style.top = ''; return; }

  const w = kartu.offsetWidth, h = kartu.offsetHeight, g = 18;
  const cx = (L + R) / 2, cy = (T + B) / 2;
  const jepit = (v, maks) => Math.max(12, Math.min(v, maks));
  // coba kanan, kiri, atas, bawah; kalau tidak muat, taruh di dalam sorotan
  let [sisi, x, y] =
    innerWidth - R >= w + g + 12 ? ['kanan', R + g, cy - h / 2] :
    L >= w + g + 12              ? ['kiri', L - g - w, cy - h / 2] :
    T >= h + g + 12              ? ['atas', cx - w / 2, T - g - h] :
    innerHeight - B >= h + g + 12 ? ['bawah', cx - w / 2, B + g] :
                                   ['dalam', R - w - 24, B - h - 24];
  x = jepit(x, innerWidth - w - 12);
  y = jepit(y, innerHeight - h - 12);
  const mendatar = sisi === 'atas' || sisi === 'bawah';
  kartu.dataset.sisi = sisi;
  kartu.style.left = `${x}px`;
  kartu.style.top = `${y}px`;
  kartu.style.setProperty('--ekor', `${Math.max(24, Math.min(mendatar ? cx - x : cy - y, (mendatar ? w : h) - 24))}px`);
}

// Tampilkan langkah ke-i
async function buka(i) {
  const giliran = ++antrean;                     // klik terbaru yang menang
  ke = i;
  if (i > 0 && $('bingkai').hidden && !memuat) memuat = muatContoh();
  if (i > 0) await memuat;
  if (giliran !== antrean || !tur.open) return;

  const l = LANGKAH[i];
  if (l.atur) pasang(l.atur);
  $('tur-nomor').textContent = `Langkah ${i + 1} dari ${LANGKAH.length}`;
  $('tur-judul').textContent = l.judul;
  $('tur-teks').textContent = l.teks;
  $('tur-contoh').innerHTML = (l.contoh ?? []).map(([nama, a, b]) =>
    `<figure><i style="background:${a}"></i><i style="background:${b}"></i><figcaption>${nama}</figcaption></figure>`).join('');
  tur.querySelector('.tur-garis s').style.setProperty('--maju', `${(i + 1) / LANGKAH.length * 100}%`);
  cari('kembali').style.visibility = i ? 'visible' : 'hidden';
  cari('lanjut').textContent = i === LANGKAH.length - 1 ? 'Selesai' : 'Lanjut';

  await jeda();
  if (HP.matches) {                              // gulir supaya sasaran ada di atas kartu
    const target = [...document.querySelectorAll(l.sasaran())].find(el => el.getBoundingClientRect().height > 2);
    if (target) window.scrollBy({ top: target.getBoundingClientRect().top - 20, behavior: 'instant' });
  }
  posisikan();
  cari('lanjut').focus({ preventScroll: true });
}

// ---------- Buka dan tutup ----------
tombol.addEventListener('click', () => {
  if (!$('detail').hidden) $('tutup').click();   // tutup panel detail dulu
  simpanan = ambil();                            // ingat pilihan pengguna
  memuat = null; pakaiContoh = false;
  tombol.classList.remove('tur-tombol--baru');
  try { localStorage.setItem(KUNCI, '1'); } catch { /* abaikan */ }
  document.documentElement.classList.add('tur-buka');
  tur.showModal();
  buka(0);
});

// Semua cara menutup (Selesai, Lewati, Esc) berakhir di sini: Studio dikembalikan seperti semula
tur.addEventListener('close', async () => {
  antrean++;
  document.documentElement.classList.remove('tur-buka');
  await memuat;
  await jeda();
  pasang(simpanan);
  await jeda();
  if (pakaiContoh) document.dispatchEvent(new Event('tur:kosongkan'));
  tombol.focus();
});

tur.addEventListener('click', e => {
  const aksi = e.target.closest('[data-aksi]')?.dataset.aksi;
  if (aksi === 'lewati') tur.close();
  if (aksi === 'kembali' && ke > 0) buka(ke - 1);
  if (aksi === 'lanjut') ke === LANGKAH.length - 1 ? tur.close() : buka(ke + 1);
});
tur.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' && ke < LANGKAH.length - 1) buka(ke + 1);
  if (e.key === 'ArrowLeft' && ke > 0) buka(ke - 1);
});

window.addEventListener('resize', posisikan);
window.addEventListener('scroll', posisikan, { passive: true });