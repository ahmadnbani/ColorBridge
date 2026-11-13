// =====================================================
// simulate.js - SIMULASI BUTA WARNA
// Mengubah gambar menjadi seperti yang dilihat penderita.
// Murni hitungan: masukan dan keluaran berupa ImageData.
// =====================================================
import { TO_LINEAR, TO_SRGB, toIndex } from './colorspace.js';

// Matriks simulasi (Machado dkk., 2009, keparahan 100%), bekerja di ruang RGB LINEAR.
// Setiap baris = 3 angka; 9 angka = matriks 3x3 dibaca baris demi baris.
// Catat sumbernya di laporan. Jangan ubah angkanya tanpa merujuk makalah.
const MATRIX = {
  protanopia:   [ 0.152286,  1.052583, -0.204868,
                  0.114503,  0.786281,  0.099216,
                 -0.003882, -0.048116,  1.051998],
  deuteranopia: [ 0.367322,  0.860646, -0.227968,
                  0.280085,  0.672501,  0.047413,
                 -0.011820,  0.042940,  0.968881],
  tritanopia:   [ 1.255528, -0.076749, -0.178779,
                 -0.078411,  0.930809,  0.147602,
                  0.004733,  0.691367,  0.303900]
};
// Matriks identitas = "tidak mengubah apa-apa"
const IDENTITY = [1, 0, 0,  0, 1, 0,  0, 0, 1];
// Akromatopsia: tiap kanal diganti kecerahan (luminans) piksel itu
const GRAY = [0.2126, 0.7152, 0.0722,  0.2126, 0.7152, 0.0722,  0.2126, 0.7152, 0.0722];

// Campur matriks identitas dan matriks penuh sesuai tingkat keparahan (0..1).
// 0 = gambar tetap, 1 = simulasi penuh. (Pendekatan linear, sebutkan di laporan.)
export function buildMatrix(type, severity) {
  const full = type === 'akromatopsia' ? GRAY : MATRIX[type];
  return full.map((v, i) => IDENTITY[i] * (1 - severity) + v * severity);
}

// Terapkan simulasi ke seluruh piksel.
// src = ImageData (daftar angka [R,G,B,A, R,G,B,A, ...] milik Canvas)
// type = 'protanopia' | 'deuteranopia' | 'tritanopia' | 'akromatopsia'
// severity = 0..1
export function simulateImageData(src, type, severity) {
  const m = buildMatrix(type, severity);
  const out = new ImageData(src.width, src.height);
  const s = src.data, d = out.data;
  for (let i = 0; i < s.length; i += 4) {          // loncat 4 = satu piksel per putaran
    const r = TO_LINEAR[s[i]], g = TO_LINEAR[s[i + 1]], b = TO_LINEAR[s[i + 2]];
    d[i]     = TO_SRGB[toIndex(m[0] * r + m[1] * g + m[2] * b)];  // R baru
    d[i + 1] = TO_SRGB[toIndex(m[3] * r + m[4] * g + m[5] * b)];  // G baru
    d[i + 2] = TO_SRGB[toIndex(m[6] * r + m[7] * g + m[8] * b)];  // B baru
    d[i + 3] = s[i + 3];                                          // transparansi tetap
  }
  return out;
}