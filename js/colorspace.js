// =====================================================
// colorspace.js - KONVERSI RUANG WARNA
// Dasar yang dipakai modul lain. Murni hitungan: tidak menyentuh halaman.
// =====================================================

// Tabel pencarian (LUT): sRGB 0-255 -> linear.
// Dihitung SEKALI saat file dimuat, supaya tidak menghitung pangkat
// jutaan kali saat memproses gambar.
// Mengapa linear? Perhitungan cahaya hanya akurat di ruang linear,
// sedangkan angka di gambar (sRGB) sudah "dilengkungkan" untuk layar.
export const TO_LINEAR = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  TO_LINEAR[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

// Kebalikannya: linear -> sRGB 0-255, dengan 4096 tingkat
export const ENC = 4096;
export const TO_SRGB = new Uint8ClampedArray(ENC + 1);
for (let i = 0; i <= ENC; i++) {
  const v = i / ENC;
  const s = v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  TO_SRGB[i] = Math.round(s * 255);
}

// Ubah nilai linear (bisa di luar 0..1) jadi indeks tabel TO_SRGB yang aman
export function toIndex(v) {
  v = v < 0 ? 0 : v > 1 ? 1 : v;
  return (v * ENC + 0.5) | 0;   // "| 0" = bulatkan ke bawah jadi bilangan bulat
}

// TODO (peran logika warna): tambahkan konversi RGB <-> XYZ <-> CIELAB di sini.
// Nanti dipakai oleh metrics.js (hitung deltaE) dan correct.js (hue shift, terang-gelap).