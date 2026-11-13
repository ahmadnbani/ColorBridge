// =====================================================
// metrics.js - PENGUKURAN  (KERANGKA, belum diisi)
// Peran penilaian mengisi file ini.
//
// KONTRAK: warna ditulis sebagai larik [r, g, b] bernilai 0-255.
// =====================================================

// Perbedaan warna antara dua warna (makin besar = makin mudah dibedakan).
// TODO: ubah ke CIELAB (lihat colorspace.js), lalu hitung jarak (CIE76 atau CIEDE2000).
export function deltaE(rgbA, rgbB) {
  return 0;
}

// Rasio kontras antara dua warna, dari 1 sampai 21.
// TODO: hitung luminans relatif tiap warna, lalu (terang + 0,05) / (gelap + 0,05).
export function contrastRatio(rgbA, rgbB) {
  return 1;
}

// Kealamian: seberapa jauh gambar hasil koreksi dari gambar asli (makin kecil = makin natural).
// TODO: rata-rata deltaE antara piksel asli dan piksel hasil koreksi (pakai contoh piksel, bukan semuanya).
export function naturalness(origImageData, correctedImageData) {
  return 0;
}

// Cari warna dominan gambar (untuk membentuk pasangan warna yang dinilai).
// TODO: kecilkan gambar (misal 64x64), kelompokkan warna, ambil yang paling sering muncul.
export function dominantColors(imageData, count = 6) {
  return [];
}