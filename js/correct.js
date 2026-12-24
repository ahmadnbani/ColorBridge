// =====================================================
// correct.js - METODE KOREKSI WARNA
// Masukan : ImageData asli, tipe buta warna, nama metode, kekuatan (0..1)
// Keluaran: ImageData BARU (gambar asli tidak diubah)
// =====================================================
import { TO_LINEAR, TO_SRGB, toIndex } from './colorspace.js';
import { simulateImageData } from './simulate.js';

export const METHODS = ['daltonisasi', 'hue', 'kontras'];

export function correctImageData(src, type, method, strength) {
  if (!METHODS.includes(method)) throw new Error(`Metode tidak dikenal: ${method}`);

  const out = new ImageData(src.width, src.height);
  const s = src.data, d = out.data;

  // Daltonisasi perlu tahu apa yang dilihat penderita
  const sim = method === 'daltonisasi' ? simulateImageData(src, type, strength).data : null;

  // Bahan untuk geser hue dan terang-gelap (cukup dihitung sekali)
  const sudut = (type === 'tritanopia' ? -50 : 50) * Math.PI / 180 * strength;
  const cs = Math.cos(sudut), sn = Math.sin(sudut);
  const k = 0.45 * strength;

  for (let i = 0; i < s.length; i += 4) {                 // satu putaran = satu piksel
    const r = TO_LINEAR[s[i]], g = TO_LINEAR[s[i + 1]], b = TO_LINEAR[s[i + 2]];
    let R = r, G = g, B = b;

    if (method === 'daltonisasi') {
      // Fidaner dkk. (2005): "error" = warna yang hilang, dipindah ke kanal yang masih terlihat
      const er = r - TO_LINEAR[sim[i]], eg = g - TO_LINEAR[sim[i + 1]], eb = b - TO_LINEAR[sim[i + 2]];
      if (type === 'tritanopia') { R += er + 0.7 * eb; G += eg + 0.7 * eb; }
      else { G += 0.7 * er + eg; B += 0.7 * er + eb; }
    } else if (method === 'hue') {
      // Pisahkan terang (Y) dari warna (I, Q), lalu putar bagian warnanya saja
      const Y = 0.299 * r + 0.587 * g + 0.114 * b;
      const I = 0.596 * r - 0.274 * g - 0.322 * b;
      const Q = 0.211 * r - 0.523 * g + 0.312 * b;
      const I2 = I * cs - Q * sn, Q2 = I * sn + Q * cs;    // rumus rotasi 2D
      R = Y + 0.956 * I2 + 0.621 * Q2;
      G = Y - 0.272 * I2 - 0.647 * Q2;
      B = Y - 1.106 * I2 + 1.703 * Q2;
    } else {
      // Terang-gelap: merah digelapkan, hijau diterangkan (tritanopia: biru vs kuning)
      const selisih = type === 'tritanopia' ? b - (r + g) / 2 : g - r;
      const f = Math.min(1.7, Math.max(0.3, 1 + k * selisih));   // dibatasi 0,3 - 1,7
      R = r * f; G = g * f; B = b * f;
    }

    d[i]     = TO_SRGB[toIndex(R)];
    d[i + 1] = TO_SRGB[toIndex(G)];
    d[i + 2] = TO_SRGB[toIndex(B)];
    d[i + 3] = s[i + 3];                                   // transparansi tetap
  }
  return out;
}