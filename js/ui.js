// =====================================================
// ui.js - ANTARMUKA
// Menghubungkan tampilan (HTML) dengan perhitungan (simulate.js, dst).
// Modul dijalankan setelah halaman selesai dibaca, jadi elemen HTML sudah ada.
// =====================================================
// Studio: menerima gambar, menampilkannya, menyimpan pilihan pengguna
const MAKS_UKURAN = 10 * 1024 * 1024;   // 10 MB
const MAKS_SISI = 1600;                 // sisi terpanjang gambar (px)
const JENIS = ['image/png', 'image/jpeg', 'image/webp'];

const $ = id => document.getElementById(id);
const input = $('berkas'), kotak = $('kotak');
const kanvas = $('kanvas'), pengaturan = $('pengaturan'), parah = $('parah');

// Data Studio. Langkah 3 (simulasi) akan membaca dari sini
export const keadaan = { piksel: null, tipe: 'deuteranopia', keparahan: 100 };

// Beri tahu modul lain bahwa ada yang berubah
const kabari = () => document.dispatchEvent(new CustomEvent('studio:berubah', { detail: keadaan }));

// Ganti tulisan di kotak unggah, salah = true untuk warna peringatan
function pesan(judul, keterangan, salah = false) {
  $('kotak-judul').textContent = judul;
  $('kotak-ket').textContent = keterangan;
  kotak.classList.toggle('kotak--salah', salah);
}

async function muat(file) {
  if (!file) return;
  if (!JENIS.includes(file.type)) return pesan('File harus berupa gambar.', 'Pilih PNG, JPG, atau WebP.', true);
  if (file.size > MAKS_UKURAN) return pesan('File lebih dari 10 MB.', 'Kecilkan dulu, lalu coba lagi.', true);

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);   // gagal kalau file rusak
  } catch {
    return pesan('Gambar tidak bisa dibaca.', 'Coba file yang lain.', true);
  }

  // perkecil gambar besar supaya pemrosesan nanti tetap cepat
  const skala = Math.min(1, MAKS_SISI / Math.max(bitmap.width, bitmap.height));
  kanvas.width = Math.max(1, Math.round(bitmap.width * skala));
  kanvas.height = Math.max(1, Math.round(bitmap.height * skala));
  const ctx = kanvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0, kanvas.width, kanvas.height);
  bitmap.close();

  keadaan.piksel = ctx.getImageData(0, 0, kanvas.width, kanvas.height);
  kanvas.hidden = false;
  $('kosong').hidden = true;
  pengaturan.disabled = false;
  pesan(file.name, 'Klik atau tarik file lain untuk mengganti');
  kabari();
}

// Pilih lewat klik
input.addEventListener('change', () => {
  muat(input.files[0]);
  input.value = '';   // supaya file yang sama bisa dipilih lagi
});

// Tarik dan lepas. Baris pertama mencegah browser membuka file yang salah jatuh
['dragover', 'drop'].forEach(j => window.addEventListener(j, e => e.preventDefault()));
kotak.addEventListener('dragover', () => kotak.classList.add('kotak--tarik'));
kotak.addEventListener('dragleave', e => {
  if (!kotak.contains(e.relatedTarget)) kotak.classList.remove('kotak--tarik');
});
kotak.addEventListener('drop', e => {
  kotak.classList.remove('kotak--tarik');
  muat(e.dataTransfer.files[0]);
});

// Tipe dan keparahan
pengaturan.addEventListener('input', e => {
  if (e.target.name === 'tipe') keadaan.tipe = e.target.value;
  if (e.target === parah) {
    keadaan.keparahan = Number(parah.value);
    $('parah-nilai').textContent = `${parah.value}%`;
  }
  kabari();
});