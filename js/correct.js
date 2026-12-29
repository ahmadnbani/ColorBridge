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

// =====================================================
// ALIH WARNA: informasi warna yang tidak terlihat dipindahkan ke sumbu yang masih terlihat (CIELAB)
//   protan/deutan : L' = L - α·a*   dan  b*' = b* + β·a*
//   tritan        : L' = L - α·b*   dan  a*' = a* + β·b*
//   akromatopsia  : L' = L - α·a* + β·b*   (hanya terang-gelap yang tersisa)
// =====================================================
// Pilihan kekuatan [α, β]. Studio mencoba semuanya lalu memilih yang paling cocok untuk gambar itu
export const KEKUATAN = [[.35, .6], [.5, .8], [.2, .4], [.35, -.6], [.5, -.8], [-.35, .6], [-.5, .8]];

const maju = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
const mundur = t => t > .206893 ? t * t * t : (t - 16 / 116) / 7.787;

export function alihWarna(src, type, strength, [alfa, beta] = KEKUATAN[0]) {
  const out = new ImageData(src.width, src.height), s = src.data, d = out.data;
  const A = alfa * strength, B = beta * strength;              // ikut slider Keparahan
  for (let p = 0; p < s.length; p += 4) {
    const r = TO_LINEAR[s[p]], g = TO_LINEAR[s[p + 1]], bl = TO_LINEAR[s[p + 2]];
    const fx = maju((.4124 * r + .3576 * g + .1805 * bl) / .95047);
    const fy = maju(.2126 * r + .7152 * g + .0722 * bl);
    const fz = maju((.0193 * r + .1192 * g + .9505 * bl) / 1.08883);
    const L = 116 * fy - 16;
    let a = 500 * (fx - fy), b = 200 * (fy - fz), Lb;

    if (type === 'tritanopia') { Lb = L - A * b; a += B * b; }
    else if (type === 'akromatopsia') { Lb = L - A * a + B * b; }
    else { Lb = L - A * a; b += B * a; }
    // batasi terang supaya detail tidak hilang; putih dan hitam asli tidak ikut berubah
    Lb = Math.min(Math.max(95, L), Math.max(Math.min(12, L), Lb));

    const y = (Lb + 16) / 116;
    const X = .95047 * mundur(y + a / 500), Y = mundur(y), Z = 1.08883 * mundur(y - b / 200);
    d[p] = TO_SRGB[toIndex(3.2406 * X - 1.5372 * Y - .4986 * Z)];
    d[p + 1] = TO_SRGB[toIndex(-.9689 * X + 1.8758 * Y + .0415 * Z)];
    d[p + 2] = TO_SRGB[toIndex(.0557 * X - .2040 * Y + 1.0570 * Z)];
    d[p + 3] = s[p + 3];
  }
  return out;
}