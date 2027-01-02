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

// ===== HASIL PENGUJIAN =====
// Dari uji.html: % pasangan warna yang masih tertukar, rata-rata 4 tipe buta warna
// [jenis, tanpa koreksi, alih warna, daltonisasi, geser hue, terang-gelap, otomatis]
const data = [
  ['Grafik merah-hijau', 12.81, 8.80, 6.72, 8.92, 16.59, 6.32],
  ['Poster', 7.91, 6.08, 9.60, 11.63, 7.65, 6.08],
  ['Foto', 3.17, 2.97, 4.08, 7.20, 3.49, 2.92],
  ['Peta rute', 1.90, 2.22, 4.81, 1.93, 2.50, 1.58],
  ['Dashboard UI', 1.69, 2.95, 2.70, 2.46, 1.84, 1.69],
];
const SKALA = 14;                                             // ujung kanan garis = 14 pasang
const angka = v => v.toFixed(1).replace('.', ',');            // format Indonesia: 3,7
// rata-rata tiap kolom angka
const rataRata = data[0].slice(1).map((_, i) => data.reduce((jml, b) => jml + b[i + 1], 0) / data.length);
const semuaBaris = [...data, ['Rata-rata', ...rataRata]];
const el = id => document.getElementById(id);

// Satu garis per gambar: lingkaran kosong (sebelum) ke titik penuh (sesudah)
el('uj-baris').innerHTML = semuaBaris.map(([nama, ...v]) => {
  const awal = v[0], akhir = v[5];                            // kolom pertama dan terakhir
  const tetap = awal === akhir;                               // gambar tidak diubah sama sekali
  const hasil = tetap ? `<b>${angka(akhir)}</b> tidak diubah` : `${angka(awal)} jadi <b>${angka(akhir)}</b>`;
  return `<li class="${tetap ? 'tetap' : ''}">
    <span class="uj-nama">${nama}</span>
    <span class="uj-jalur" style="--awal:${awal / SKALA};--akhir:${akhir / SKALA}" aria-hidden="true"><i></i><i></i></span>
    <span class="uj-hasil">${hasil}</span>
  </li>`;
}).join('');

// Kisi 100 kotak: kotak terakhir boleh terisi sebagian (contoh 3,7 = 3 penuh + 70%)
function isiKisi(wadah, nilai) {
  wadah.innerHTML = Array.from({ length: 100 }, (_, i) => {
    const isi = Math.min(1, Math.max(0, nilai - i));          // 0 = kosong, 1 = penuh
    return `<i style="--isi:${isi * 100}%"></i>`;
  }).join('');
}
isiKisi(el('uj-kisi-awal'), rataRata[0]);
isiKisi(el('uj-kisi-akhir'), rataRata[5]);
el('uj-angka-awal').textContent = angka(rataRata[0]);
el('uj-angka-akhir').textContent = angka(rataRata[5]);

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
// Menu tab selalu ukuran penuh. Yang diperkecil hanya isi tab, dan hanya kalau tidak muat
const isi = document.querySelector('.isi');
const panel = [...document.querySelectorAll('.panel')];

function pas() {
  isi.style.zoom = 1;                                        // batalkan zoom bawaan CSS
  isi.style.width = '';
  panel.forEach(p => p.style.zoom = '');                     // kembali ke ukuran asli dulu
  if (window.innerWidth <= 860) return;                      // HP: biarkan scroll

  const aktif = panel.find(p => !p.hidden);
  const muat = () => aktif.getBoundingClientRect().bottom <= window.innerHeight - 8;
  if (muat()) return;                                        // ukuran penuh sudah cukup

  // cari skala TERBESAR yang muat, diukur setelah benar-benar diperkecil
  let kecil = .7, besar = 1;
  for (let i = 0; i < 7; i++) {
    const coba = (kecil + besar) / 2;
    aktif.style.zoom = coba;
    if (muat()) kecil = coba; else besar = coba;
  }
  aktif.style.zoom = kecil;
}

tombolTab.forEach(t => t.addEventListener('click', pas));    // tiap tab diukur sendiri
window.addEventListener('resize', pas);                      // ukuran jendela atau zoom berubah
window.addEventListener('load', pas);                        // gambar sudah selesai dimuat
document.fonts.addEventListener('loadingdone', pas);         // hitung ulang begitu font asli masuk
document.fonts.ready.then(pas);
pas();

// ===== UMPAN BALIK =====
const EMAIL = 'colorbridgedhlp@gmail.com';                     // email tujuan masukan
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