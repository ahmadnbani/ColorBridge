// =====================================================
// kamera.js - AMBIL FOTO LANGSUNG DARI STUDIO (foto saja, bukan video)
// Semua diproses di browser, tidak ada yang dikirim ke server
// =====================================================
const IKON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';

// ---------- Tombol di baris "1 Gambar" (tidak menambah tinggi panel) ----------
const pemicu = document.createElement('button');
pemicu.type = 'button';
pemicu.className = 'kamera-tombol';
pemicu.innerHTML = `${IKON}Ambil foto`;
document.querySelector('.kiri > .nomor').append(pemicu);

// ---------- Jendela kamera ----------
const jendela = document.createElement('dialog');
jendela.className = 'kam';
jendela.setAttribute('aria-labelledby', 'kam-judul');
jendela.innerHTML = `
  <div class="kam-kepala"><h2 id="kam-judul"></h2><button type="button" data-kam="tutup" aria-label="Tutup kamera">✕</button></div>
  <div class="kam-layar">
    <video autoplay playsinline muted></video>
    <img alt="Foto yang baru dijepret">
    <p role="alert"></p>
  </div>
  <div class="kam-kaki">
    <button type="button" data-kam="ganti">Ganti kamera</button>
    <button type="button" data-kam="jepret" class="kam-utama" aria-label="Jepret" title="Jepret">${IKON}</button>
    <button type="button" data-kam="ulangi">Ulangi</button>
    <button type="button" data-kam="pakai" class="kam-utama">Pakai foto</button>
  </div>`;
document.body.append(jendela);

const video = jendela.querySelector('video');
const gambar = jendela.querySelector('img');
const galat = jendela.querySelector('[role="alert"]');
const tbl = nama => jendela.querySelector(`[data-kam="${nama}"]`);

let aliran = null, foto = null, giliran = 0;
let arah = 'environment';            // kamera belakang dulu (di laptop otomatis pakai webcam)
let banyakKamera = false;

// Atur apa yang tampil: 'bidik', 'cek', atau 'galat'
function atur(tahap, pesan = '') {
  jendela.querySelector('h2').textContent = tahap === 'cek' ? 'Pakai foto ini?' : 'Ambil foto';
  video.hidden = tahap !== 'bidik';
  gambar.hidden = tahap !== 'cek';
  galat.hidden = tahap !== 'galat';
  galat.textContent = pesan;
  tbl('jepret').hidden = tahap !== 'bidik';
  tbl('ganti').hidden = tahap !== 'bidik' || !banyakKamera;
  tbl('ulangi').hidden = tbl('pakai').hidden = tahap !== 'cek';
}

// Matikan kamera (lampu kamera ikut padam)
function matikan() {
  aliran?.getTracks().forEach(t => t.stop());
  aliran = null;
  video.srcObject = null;
}

async function nyalakan() {
  const ini = ++giliran;             // hanya permintaan terbaru yang dipakai
  matikan();
  atur('bidik');
  tbl('jepret').disabled = true;     // aktif setelah gambar kamera muncul
  if (!navigator.mediaDevices?.getUserMedia)
    return atur('galat', 'Kamera hanya bisa dipakai lewat HTTPS atau localhost.');
  try {
    const baru = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: arah, width: { ideal: 1920 }, height: { ideal: 1080 } },
    });
    // jendela sudah ditutup selagi menunggu izin: langsung matikan
    if (ini !== giliran || !jendela.open) return baru.getTracks().forEach(t => t.stop());
    aliran = baru;
    video.srcObject = baru;
    const daftar = await navigator.mediaDevices.enumerateDevices();
    banyakKamera = daftar.filter(d => d.kind === 'videoinput').length > 1;
    tbl('ganti').hidden = !banyakKamera;
  } catch (e) {
    if (ini !== giliran) return;
    atur('galat', {
      NotAllowedError: 'Akses kamera ditolak. Izinkan lewat ikon di address bar, atau unggah file saja.',
      NotFoundError: 'Kamera tidak ditemukan di perangkat ini.',
      NotReadableError: 'Kamera sedang dipakai aplikasi lain. Tutup dulu, lalu coba lagi.',
    }[e.name] ?? 'Kamera tidak bisa dibuka. Coba unggah file saja.');
  }
}
video.addEventListener('playing', () => { tbl('jepret').disabled = false; });

// Ambil satu bingkai dari kamera, jadikan file PNG (warnanya tidak berubah karena kompresi)
function jepret() {
  const c = document.createElement('canvas');
  c.width = video.videoWidth;
  c.height = video.videoHeight;
  c.getContext('2d').drawImage(video, 0, 0);
  c.toBlob(blob => {
    if (!jendela.open) return;
    foto = new File([blob], 'foto-kamera.png', { type: 'image/png' });
    URL.revokeObjectURL(gambar.src);
    gambar.src = URL.createObjectURL(blob);
    matikan();
    atur('cek');
    tbl('pakai').focus();
  }, 'image/png');
}

// Serahkan foto ke input file yang sudah ada, jadi alurnya sama persis dengan unggah
function pakai() {
  const data = new DataTransfer();
  data.items.add(foto);
  const input = document.getElementById('berkas');
  input.files = data.files;
  input.dispatchEvent(new Event('change'));
  jendela.close();
}

pemicu.addEventListener('click', () => { jendela.showModal(); nyalakan(); });
jendela.addEventListener('close', () => { giliran++; matikan(); });   // tombol ✕, Esc, dan Pakai foto
jendela.addEventListener('click', e => {
  const aksi = e.target.closest('[data-kam]')?.dataset.kam;
  if (aksi === 'tutup') jendela.close();
  if (aksi === 'jepret') jepret();
  if (aksi === 'ulangi') nyalakan();
  if (aksi === 'pakai') pakai();
  if (aksi === 'ganti') { arah = arah === 'user' ? 'environment' : 'user'; nyalakan(); }
});