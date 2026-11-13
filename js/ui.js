// =====================================================
// ui.js - ANTARMUKA
// Menghubungkan tampilan (HTML) dengan perhitungan (simulate.js, dst).
// Modul dijalankan setelah halaman selesai dibaca, jadi elemen HTML sudah ada.
// =====================================================
import { simulateImageData } from './simulate.js';

const MAX_WIDTH = 1280;             // gambar lebih lebar dari ini dikecilkan dulu (supaya cepat)
const MAX_BYTES = 10 * 1024 * 1024; // batas ukuran file 10 MB

const TYPE_INFO = {
  protanopia:   'Sel kerucut L (peka merah) tidak berfungsi. Merah tampak gelap dan sulit dibedakan dari hijau.',
  deuteranopia: 'Sel kerucut M (peka hijau) tidak berfungsi. Merah dan hijau sulit dibedakan.',
  tritanopia:   'Sel kerucut S (peka biru) tidak berfungsi. Biru dan kuning sulit dibedakan.',
  akromatopsia: 'Hampir tidak ada penglihatan warna. Dunia tampak dalam skala abu-abu.'
};
const TYPE_NAME = {
  protanopia: 'Protanopia', deuteranopia: 'Deuteranopia',
  tritanopia: 'Tritanopia', akromatopsia: 'Akromatopsia'
};

// Ambil elemen HTML sekali saja
const $ = (id) => document.getElementById(id);
const el = {
  file: $('file'), drop: $('drop'), sample: $('btnSample'), download: $('btnDownload'),
  sev: $('sev'), sevOut: $('sevOut'), typeInfo: $('typeInfo'),
  placeholder: $('placeholder'), compare: $('compare'),
  cvOrig: $('cvOrig'), cvSim: $('cvSim'), tagSim: $('tagSim'),
  split: $('split'), status: $('status')
};

// State = data yang sedang dipakai aplikasi
const state = { orig: null, type: 'deuteranopia', severity: 1 };

function setStatus(text, isError = false) {
  el.status.textContent = text;
  el.status.classList.toggle('error', isError);
}

// Terima gambar (sudah di canvas asli), simpan datanya, lalu tampilkan hasil
function useCanvasAsOriginal(w, h) {
  state.orig = el.cvOrig.getContext('2d').getImageData(0, 0, w, h);
  el.cvSim.width = w;
  el.cvSim.height = h;
  el.placeholder.hidden = true;
  el.compare.hidden = false;
  el.download.disabled = false;
  render();
}

// Proses simulasi lalu gambar ke canvas hasil
function render() {
  if (!state.orig) return;
  const t0 = performance.now();
  const out = simulateImageData(state.orig, state.type, state.severity);
  el.cvSim.getContext('2d').putImageData(out, 0, 0);
  const ms = Math.round(performance.now() - t0);
  const label = TYPE_NAME[state.type] + ' ' + Math.round(state.severity * 100) + '%';
  el.tagSim.textContent = 'Simulasi: ' + label;
  setStatus(label + ' - ' + state.orig.width + ' x ' + state.orig.height + ' px - diproses ' + ms + ' ms');
}

// Muat file gambar dari komputer pengguna
async function loadFile(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) { setStatus('File harus berupa gambar.', true); return; }
  if (file.size > MAX_BYTES) { setStatus('Ukuran file maksimal 10 MB.', true); return; }
  try {
    const bmp = await createImageBitmap(file);           // decode gambar
    const scale = Math.min(1, MAX_WIDTH / bmp.width);    // jangan memperbesar gambar kecil
    const w = Math.round(bmp.width * scale);
    const h = Math.round(bmp.height * scale);
    el.cvOrig.width = w;
    el.cvOrig.height = h;
    el.cvOrig.getContext('2d').drawImage(bmp, 0, 0, w, h);
    bmp.close();
    useCanvasAsOriginal(w, h);
  } catch (err) {
    setStatus('Gambar tidak dapat dibaca. Coba file lain.', true);
  }
}

// Gambar contoh: batang pelangi + pasangan merah/hijau yang sulit dibedakan
function drawSample() {
  const w = 960, h = 540;
  el.cvOrig.width = w;
  el.cvOrig.height = h;
  const ctx = el.cvOrig.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  for (let x = 0; x < w; x++) {                     // batang pelangi (hue 0-360)
    ctx.fillStyle = 'hsl(' + Math.round((x / w) * 360) + ' 85% 50%)';
    ctx.fillRect(x, 0, 1, 120);
  }

  const blocks = [                                  // pasangan warna yang sering bermasalah
    ['#c62828', 'Gagal'], ['#2e7d32', 'Berhasil'],
    ['#f9a825', 'Peringatan'], ['#6d7a1f', 'Zaitun'],
    ['#1565c0', 'Biru'], ['#7b1fa2', 'Ungu']
  ];
  const bw = w / blocks.length;
  blocks.forEach((b, i) => {
    ctx.fillStyle = b[0];
    ctx.fillRect(i * bw + 8, 150, bw - 16, 330);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b[1], i * bw + bw / 2, 330);
  });
  useCanvasAsOriginal(w, h);
}

// Pembatas sebelum/sesudah (0..100)
function setSplit(percent) {
  percent = Math.max(0, Math.min(100, percent));
  el.compare.style.setProperty('--pos', percent + '%');
  el.split.value = percent;
}

// Pasang semua event (reaksi terhadap aksi pengguna). Dipanggil sekali dari main.js.
export function initUI() {
  el.file.addEventListener('change', () => loadFile(el.file.files[0]));
  el.sample.addEventListener('click', drawSample);

  // Seret dan lepas
  ['dragenter', 'dragover'].forEach((ev) =>
    el.drop.addEventListener(ev, (e) => { e.preventDefault(); el.drop.classList.add('is-drag'); }));
  ['dragleave', 'drop'].forEach((ev) =>
    el.drop.addEventListener(ev, (e) => { e.preventDefault(); el.drop.classList.remove('is-drag'); }));
  el.drop.addEventListener('drop', (e) => loadFile(e.dataTransfer.files[0]));

  // Ganti tipe buta warna
  document.querySelectorAll('input[name="type"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      state.type = radio.value;
      el.typeInfo.textContent = TYPE_INFO[state.type];
      render();
    });
  });

  // Geser tingkat keparahan
  el.sev.addEventListener('input', () => {
    state.severity = el.sev.value / 100;
    el.sevOut.textContent = el.sev.value + '%';
    render();
  });

  // Pembatas: drag dengan mouse/jari (pointer events), slider tersembunyi untuk keyboard
  let dragging = false;
  function moveFromEvent(e) {
    const rect = el.compare.getBoundingClientRect();
    setSplit(((e.clientX - rect.left) / rect.width) * 100);
  }
  el.compare.addEventListener('pointerdown', (e) => {
    dragging = true;
    el.compare.setPointerCapture(e.pointerId);
    moveFromEvent(e);
  });
  el.compare.addEventListener('pointermove', (e) => { if (dragging) moveFromEvent(e); });
  el.compare.addEventListener('pointerup', () => { dragging = false; });
  el.split.addEventListener('input', () => setSplit(Number(el.split.value)));

  // Unduh hasil simulasi sebagai PNG (PNG tidak mengubah nilai piksel)
  el.download.addEventListener('click', () => {
    el.cvSim.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'colorbridge-' + state.type + '-' + Math.round(state.severity * 100) + '.png';
      a.click();
      URL.revokeObjectURL(a.href);
    }, 'image/png');
  });

  // Keadaan awal
  el.typeInfo.textContent = TYPE_INFO[state.type];
  setStatus('Pilih gambar untuk memulai.');
}