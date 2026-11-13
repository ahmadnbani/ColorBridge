// =====================================================
// selector.js - PEMILIHAN METODE TERBAIK  (KERANGKA, belum diisi)
// Peran penilaian mengisi file ini.
//
// Rencana: jalankan tiap metode, simulasikan hasilnya sesuai tipe,
// nilai dengan deltaE, kontras, dan kealamian, beri skor berbobot,
// lalu pilih yang tertinggi:
//   skor = (w1 x deltaE) + (w2 x kontras) - (w3 x ketidakalamian)
// (tiap nilai dibagi nilai tertinggi antar kandidat supaya skalanya sama)
// =====================================================
import { METHODS, correctImageData } from './correct.js';

// Bobot penilaian (bahan eksperimen: ubah dan lihat metode mana yang menang)
export const WEIGHTS = { deltaE: 0.5, contrast: 0.3, naturalness: 0.2 };

export function chooseBestMethod(src, type, severity) {
  // Fungsi tiruan sementara: pakai metode pertama tanpa menilai
  const method = METHODS[0];
  return {
    method,                                              // nama metode terpilih
    image: correctImageData(src, type, method, 1),       // ImageData hasil koreksi
    scores: []                                           // nanti: skor tiap kandidat
  };
}