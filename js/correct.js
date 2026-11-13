// =====================================================
// correct.js - METODE KOREKSI WARNA  (KERANGKA, belum diisi)
// Peran koreksi mengisi file ini.
//
// KONTRAK (jangan diubah tanpa memberi tahu tim):
//   masukan : ImageData asli, tipe buta warna, nama metode, kekuatan (0..1)
//   keluaran: ImageData baru (gambar asli tidak boleh diubah)
// =====================================================

// Tiga metode kandidat (sesuai proposal)
export const METHODS = ['daltonisasi', 'hue', 'kontras'];

export function correctImageData(src, type, method, strength) {
  // TODO: daltonisasi -> selisih (asli - simulasi) dialihkan ke kanal yang masih terlihat
  // TODO: hue       -> geser hue warna yang bentrok
  // TODO: kontras   -> perbesar beda terang-gelap antar warna yang bentrok

  // Fungsi tiruan sementara: kembalikan salinan gambar apa adanya
  return new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
}