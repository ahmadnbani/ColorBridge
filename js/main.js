// =====================================================
// main.js - TITIK AWAL APLIKASI
// Hanya menyalakan antarmuka. Semua logika ada di modul lain.
// =====================================================
// Matriks simulasi Machado dkk. (2009), keparahan penuh, untuk linear RGB
const MATRIKS = {
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.011820, 0.042940, 0.968881],
  protanopia:   [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  tritanopia:   [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.303900],
  akromatopsia: [0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722],
};

const $ = id => document.getElementById(id);
const peta = $('peta');
const posisi = { x: 330, y: 230 };   // posisi awal lensa, sama seperti di Figma

// feColorMatrix butuh 4 baris x 5 kolom
function pasangTipe(tipe) {
  const m = MATRIKS[tipe];
  const baris = [0, 3, 6].map(i => `${m.slice(i, i + 3).join(' ')} 0 0`);
  $('matriks').setAttribute('values', `${baris.join(' ')} 0 0 0 1 0`);
  $('nama-tipe').textContent = tipe[0].toUpperCase() + tipe.slice(1);
}

// Geser lensa beserta labelnya
function geser(x, y) {
  posisi.x = Math.min(600, Math.max(0, x));
  posisi.y = Math.min(450, Math.max(0, y));
  [$('klip-lensa'), $('cincin-lensa')].forEach(c => {
    c.setAttribute('cx', posisi.x);
    c.setAttribute('cy', posisi.y);
  });
  $('label-lensa').setAttribute('transform', `translate(${posisi.x} ${posisi.y})`);
}

// Koordinat layar -> koordinat di dalam SVG
function ikutiPointer(e) {
  const t = new DOMPoint(e.clientX, e.clientY).matrixTransform(peta.getScreenCTM().inverse());
  geser(t.x, t.y);
}
peta.addEventListener('pointerdown', e => { peta.setPointerCapture(e.pointerId); ikutiPointer(e); });
peta.addEventListener('pointermove', ikutiPointer);

// Tombol panah untuk pengguna keyboard
const ARAH = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] };
peta.addEventListener('keydown', e => {
  if (!ARAH[e.key]) return;
  e.preventDefault();
  geser(posisi.x + ARAH[e.key][0], posisi.y + ARAH[e.key][1]);
});

document.querySelectorAll('input[name="tipe"]').forEach(r => r.addEventListener('change', () => pasangTipe(r.value)));
pasangTipe(document.querySelector('input[name="tipe"]:checked').value);