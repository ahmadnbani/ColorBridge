# ColorBridge

**Menjembatani penglihatan warna normal dan buta warna melalui simulasi dan koreksi warna otomatis.**

ColorBridge adalah aplikasi web berbasis browser yang dibuat sebagai **Tugas Besar Sistem Multimedia**. Aplikasi ini menyediakan simulasi tampilan warna pada beberapa tipe buta warna serta fitur untuk mencoba koreksi warna pada gambar.

## Fitur

- **Beranda** — menampilkan pengantar ColorBridge dan simulasi visual interaktif.
- **Studio** — memungkinkan pengguna memuat gambar, memilih tipe buta warna dan tingkat keparahan, lalu melihat simulasi serta hasil koreksi.
- **Koreksi warna** — menyediakan beberapa pendekatan koreksi untuk membantu membedakan warna yang berpotensi sulit dikenali.
- **Perbandingan hasil** — membantu pengguna membandingkan gambar asli, simulasi, dan hasil koreksi di Studio.
- **Kamera** — menyediakan alur pengambilan gambar melalui kamera perangkat yang didukung browser dan setelah izin diberikan.
- **Belajar** — berisi materi pengantar tentang persepsi warna dan informasi terkait aksesibilitas warna.
- **Tentang** — menjelaskan proyek, pendekatan yang digunakan, batasan, privasi, dan informasi tim.

## Tipe buta warna yang disimulasikan

Aplikasi menyediakan simulasi untuk tipe berikut:

1. **Protanopia** — gangguan persepsi yang berkaitan dengan warna merah.
2. **Deuteranopia** — gangguan persepsi yang berkaitan dengan warna hijau.
3. **Tritanopia** — gangguan persepsi yang berkaitan dengan warna biru-kuning.
4. **Akromatopsia** — simulasi tampilan tanpa informasi warna (grayscale).

Simulasi merupakan pendekatan visual dalam aplikasi, bukan representasi klinis yang menjamin pengalaman setiap individu.

## Metode koreksi warna

Implementasi koreksi di proyek mencakup empat pendekatan:

- **Alih warna**
- **Daltonisasi**
- **Geser hue**
- **Terang-gelap**

Studio menjalankan alur penilaian dan pemilihan koreksi pada `js/studio.js`. Hasil pemilihan bergantung pada penilaian yang dilakukan aplikasi terhadap gambar dan tipe buta warna yang dipilih. Dalam kondisi tertentu, gambar dapat dipertahankan tanpa koreksi.

> Nama metode di atas menjelaskan pilihan yang tersedia dalam implementasi aplikasi. Hasil koreksi tidak menjamin seluruh elemen visual menjadi aksesibel bagi semua pengguna.

## Teknologi

- **HTML5** untuk struktur halaman.
- **CSS3** untuk tampilan dan responsivitas.
- **JavaScript ES Modules** untuk logika aplikasi.
- **Canvas API** untuk pemrosesan data piksel gambar.
- **MediaDevices API** untuk akses kamera melalui browser.

Proyek ini tidak menggunakan framework frontend atau proses build khusus pada struktur yang dipublikasikan saat ini.

## Menjalankan proyek secara lokal

Karena proyek menggunakan JavaScript ES Modules, jalankan melalui server lokal, bukan dengan membuka berkas HTML langsung menggunakan `file://`.

1. Pasang [Visual Studio Code](https://code.visualstudio.com/).
2. Pasang ekstensi **Live Server**.
3. Buka folder proyek `Colorbridge` di Visual Studio Code.
4. Klik kanan `index.html`.
5. Pilih **Open with Live Server**.
6. Aplikasi akan terbuka di browser melalui alamat lokal yang disediakan Live Server.

Untuk menggunakan fitur kamera, jalankan aplikasi pada konteks yang didukung browser seperti `localhost`, lalu berikan izin kamera ketika diminta. Ketersediaannya bergantung pada perangkat, browser, dan izin pengguna.

## Halaman aplikasi

| Berkas | Kegunaan |
|---|---|
| `index.html` | Halaman beranda dan pengantar aplikasi |
| `studio.html` | Halaman simulasi dan koreksi gambar |
| `belajar.html` | Halaman materi pembelajaran |
| `tentang.html` | Informasi proyek, metode, batasan, privasi, dan tim |

**Catatan:** Halaman eksperimen internal `uji.html` tidak disertakan dalam repository publik. Berkas tersebut diabaikan oleh `.gitignore`, sehingga tidak termasuk dalam daftar halaman yang dapat diakses dari repository GitHub.

## Struktur direktori

Struktur di bawah ini mengikuti berkas yang dilacak oleh Git pada repository:

```text
Colorbridge/
├── assets/
│   ├── logo.png
│   └── peta.svg
├── css/
│   ├── animasi.css
│   ├── base.css
│   ├── belajar.css
│   ├── beranda.css
│   ├── kamera.css
│   ├── mobile-belajar.css
│   ├── mobile-studio.css
│   ├── mobile-tentang.css
│   ├── mobile.css
│   ├── studio.css
│   ├── tentang.css
│   ├── tokens.css
│   └── tutorial.css
├── js/
│   ├── animasi.js
│   ├── belajar.js
│   ├── colorspace.js
│   ├── correct.js
│   ├── kamera.js
│   ├── main.js
│   ├── simulate.js
│   ├── studio.js
│   ├── tentang.js
│   └── tutorial.js
├── index.html
├── studio.html
├── belajar.html
├── tentang.html
├── .gitignore
└── README.md
```

## Ringkasan modul JavaScript

| Modul | Tanggung jawab |
|---|---|
| `colorspace.js` | Menyediakan fungsi/konstanta konversi ruang warna yang digunakan dalam pemrosesan warna. |
| `simulate.js` | Menjalankan simulasi tipe buta warna pada data gambar. |
| `correct.js` | Menyediakan implementasi metode koreksi warna. |
| `studio.js` | Mengatur alur Studio, termasuk pemuatan gambar, simulasi, penilaian, pemilihan koreksi, perbandingan, dan keluaran hasil. |
| `kamera.js` | Mengelola akses kamera dan pengambilan gambar dari perangkat. |
| `main.js` | Mengatur interaksi utama pada halaman beranda. |
| `belajar.js` | Mengatur interaksi halaman Belajar. |
| `tentang.js` | Mengatur interaksi halaman Tentang. |
| `tutorial.js` | Mengatur panduan/tutorial interaktif yang digunakan aplikasi. |
| `animasi.js` | Mengatur animasi dan interaksi antarmuka bersama. |

## Batasan

- ColorBridge merupakan alat simulasi dan eksplorasi, **bukan alat diagnosis buta warna**.
- Simulasi tidak dapat memastikan tampilan yang persis sama dengan pengalaman setiap individu.
- Koreksi warna ditujukan untuk membantu membedakan warna tertentu, tetapi tidak menjamin seluruh konten menjadi aksesibel.
- Hasil dapat berbeda bergantung pada gambar, tipe simulasi, tingkat keparahan, perangkat, dan tampilan layar.
- Fitur kamera bergantung pada dukungan browser serta izin pengguna.

## Privasi

Pemrosesan gambar pada aplikasi dilakukan di sisi browser. Fitur kamera memerlukan izin eksplisit dari pengguna melalui browser. Hindari memuat gambar sensitif pada perangkat atau lingkungan yang tidak dipercaya.

## Tim

- Ilham Alhadi Jatikumoro
- Ahmad Nur Bani
- Yemima Denta Arella
- Nizar Ahmad Nasir
- Ni Komang Yuni Handayani

**Mata kuliah:** Sistem Multimedia  
**Kelompok:** Duhlupanamanya
