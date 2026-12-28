// ===== TAB =====
const tombolTab = [...document.querySelectorAll('[role="tab"]')];

// Tampilkan satu bagian, sembunyikan yang lain
function buka(id) {
  tombolTab.forEach(t => {
    const aktif = t.getAttribute('aria-controls') === id;
    t.setAttribute('aria-selected', aktif);
    t.tabIndex = aktif ? 0 : -1;   // tombol Tab keyboard hanya berhenti di tab aktif
    document.getElementById(t.getAttribute('aria-controls')).hidden = !aktif;
  });
}

tombolTab.forEach((t, i) => {
  t.addEventListener('click', () => {
    const id = t.getAttribute('aria-controls');
    buka(id);
    history.replaceState(null, '', `#${id}`);   // supaya refresh tetap di tab yang sama
  });
  // Panah kiri/kanan untuk pindah tab
  t.addEventListener('keydown', e => {
    const arah = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!arah) return;
    const tujuan = tombolTab[(i + arah + tombolTab.length) % tombolTab.length];
    tujuan.focus();
    tujuan.click();
  });
});

const awal = location.hash.slice(1);
buka(tombolTab.some(t => t.getAttribute('aria-controls') === awal) ? awal : 'cerita');

// ===== GRAFIK PENGUJIAN =====
// Rata-rata 4 tipe buta warna: [jenis gambar, daltonisasi, geser hue, terang-gelap]
const data = [
  ['Dashboard UI', .86, .74, .92],
  ['Poster', .77, .58, .89],
  ['Grafik merah-hijau', .86, .81, .87],
  ['Peta rute', .81, .78, .91],
  ['Foto', .90, .80, .96],
];
const MIN = .5, MAKS = 1;                                  // ujung kiri dan kanan grafik
const posisi = s => (s - MIN) / (MAKS - MIN);              // skor -> posisi 0..1
const simbol = ['○', '■', '◆'];

document.getElementById('grafik').innerHTML = data.map(([nama, ...skor]) => {
  const titik = skor.map((s, i) => `<i style="--x:${posisi(s)}">${simbol[i]}</i>`).join('');
  const angka = skor.map(s => {
    const teks = s.toFixed(2).replace('.', ',');           // format Indonesia: 0,92
    return s === Math.max(...skor) ? `<b>${teks}</b>` : `<span>${teks}</span>`;   // tebalkan yang tertinggi
  }).join('');
  return `<div class="baris-uji"><b>${nama}</b>
    <div class="jalur-titik" style="--min:${posisi(Math.min(...skor))};--max:${posisi(Math.max(...skor))}">${titik}</div>${angka}</div>`;
}).join('');

// ===== SALIN SITASI =====
const salin = document.getElementById('salin');
salin.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(document.getElementById('sitasi').textContent);
    salin.textContent = 'Tersalin ✓';
  } catch {
    salin.textContent = 'Gagal, salin manual';
  }
  setTimeout(() => salin.textContent = 'Salin sitasi', 2000);
});

// ===== PAS SATU LAYAR =====
// Semua tab memakai SATU skala yang sama (mengikuti tab paling tinggi),
// jadi ukuran menu tab dan huruf tidak berubah saat pindah tab
const isi = document.querySelector('.isi');
const panel = [...document.querySelectorAll('.panel')];

// Tinggi sebuah panel. Panel tersembunyi ditampilkan sekejap tanpa terlihat, lalu disembunyikan lagi
function tinggiPanel(p) {
  if (!p.hidden) return p.offsetHeight;
  p.style.cssText = `position:absolute; visibility:hidden; width:${isi.clientWidth}px`;
  p.hidden = false;
  const tinggi = p.offsetHeight;
  p.hidden = true;
  p.style.cssText = '';
  return tinggi;
}

function pas() {
  isi.style.zoom = 1;                                        // kembali ke ukuran asli dulu
  isi.style.width = '';
  if (window.innerWidth <= 860) return;                      // HP: biarkan scroll

  const aktif = panel.find(p => !p.hidden);
  const kepala = isi.offsetHeight - aktif.offsetHeight;      // tinggi menu tab dan jarak
  const tertinggi = kepala + Math.max(...panel.map(tinggiPanel));

  const tersedia = window.innerHeight - isi.getBoundingClientRect().top;   // sisa tinggi di bawah navbar
  const skala = Math.min(1, tersedia / tertinggi);           // 1 = sudah muat
  if (skala === 1) return;

  isi.style.zoom = skala;
  // lebarkan sebelum diperkecil, supaya tetap sejajar dengan navbar
  isi.style.width = `${Math.min(1200, window.innerWidth - 32) / skala}px`;
}

window.addEventListener('resize', pas);                      // ukuran jendela atau zoom berubah
document.fonts.ready.then(pas);                              // setelah font selesai dimuat
pas();                                                       // tidak perlu dihitung ulang tiap ganti tab

// ===== UMPAN BALIK =====
const EMAIL = 'ahmadnbani202@gmail.com';                     // email tujuan masukan
document.getElementById('masukan').addEventListener('click', () => {
  const judul = encodeURIComponent('Masukan untuk ColorBridge');
  const isiPesan = encodeURIComponent('Halo tim ColorBridge,\n\nSaran atau error yang saya temukan:\n');
  // buka halaman tulis email Gmail di tab baru, tujuan dan judul sudah terisi
  window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=${EMAIL}&su=${judul}&body=${isiPesan}`, '_blank', 'noopener');
});

// ===== FORMAT SITASI =====
const NAMA_KARYA = 'ColorBridge: Menjembatani penglihatan warna normal dan buta warna melalui simulasi dan koreksi otomatis';
const FORMAT = {
  apa: `Duhlupanamanya. (2026). ${NAMA_KARYA} [Aplikasi web]. Tugas Besar Sistem Multimedia.`,
  ieee: `Duhlupanamanya, "${NAMA_KARYA}," Aplikasi web, Tugas Besar Sistem Multimedia, 2026.`,
  bibtex: `@misc{colorbridge2026, author = {{Duhlupanamanya}}, title = {${NAMA_KARYA}}, year = {2026}, note = {Aplikasi web}}`,
};
const tombolFormat = document.querySelectorAll('[data-format]');
tombolFormat.forEach(b => b.addEventListener('click', () => {
  tombolFormat.forEach(t => t.setAttribute('aria-pressed', t === b));
  document.getElementById('sitasi').textContent = FORMAT[b.dataset.format];   // tombol Salin ikut menyalin yang ini
}));

// ===== PIL DAFTAR BAGIAN (HP) =====
const wadahTab = document.querySelector('.tab-wadah');
const pilTab = document.querySelector('.pil-tab');

function aturMenu(terbuka) {                        // buka/tutup menu
  wadahTab.classList.toggle('terbuka', terbuka);
  pilTab.setAttribute('aria-expanded', terbuka);
}
function isiPil() {                                 // pil mengikuti tab yang aktif
  const i = tombolTab.findIndex(t => t.getAttribute('aria-selected') === 'true');
  pilTab.querySelector('.pil-tab-nomor').textContent = i + 1;
  pilTab.querySelector('.pil-tab-teks').textContent = tombolTab[i].textContent;
}
tombolTab.forEach(t => t.addEventListener('click', () => { isiPil(); aturMenu(false); }));
pilTab.addEventListener('click', () => aturMenu(!wadahTab.classList.contains('terbuka')));
// ketuk di luar menu atau tekan Escape = tutup
document.addEventListener('click', e => { if (!wadahTab.contains(e.target)) aturMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && wadahTab.classList.contains('terbuka')) { aturMenu(false); pilTab.focus(); } });
isiPil();