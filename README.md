# ColorBridge

**Menjembatani penglihatan warna normal dan buta warna melalui simulasi dan koreksi otomatis.**

ColorBridge adalah aplikasi web untuk memvisualisasikan bagaimana warna dapat terlihat pada beberapa tipe buta warna, mencoba koreksi warna pada gambar, dan membandingkan hasilnya. Proyek ini dibuat sebagai **Tugas Besar Sistem Multimedia**.

## Fitur

- **Beranda** — memperlihatkan simulasi perbedaan tampilan warna melalui lensa interaktif.
- **Studio** — memuat gambar PNG, JPG/JPEG, atau WebP (maksimal 10 MB), memilih tipe buta warna dan tingkat keparahan, lalu membandingkan gambar asli dengan hasil koreksi.
- **Pemilihan koreksi otomatis** — mengevaluasi beberapa kandidat koreksi dan memilih hasil berdasarkan jumlah pasangan warna yang masih sulit dibedakan serta besarnya perubahan warna.
- **Perbandingan dan detail hasil** — menampilkan metode terpilih, skor tiap metode, serta informasi penilaian warna.
- **Kamera** — menyediakan alur pengambilan foto melalui kamera perangkat yang mendukung akses kamera browser.
- **Belajar** — menyediakan materi pengantar tentang cara mata melihat warna dan tips membuat desain yang lebih mudah dibaca.
- **Tentang** — memuat penjelasan metode, hasil pengujian, batasan aplikasi, privasi, informasi tim, dan sitasi.
- **Halaman uji metode (`uji.html`)** — halaman eksperimen untuk menguji beberapa gambar berdasarkan kategori, membandingkan empat metode koreksi, dan mengunduh hasil dalam format CSV.

## Tipe buta warna yang didukung

ColorBridge menyediakan simulasi untuk empat tipe berikut:

1. **Protanopia** — simulasi gangguan pada persepsi warna merah.
2. **Deuteranopia** — simulasi gangguan pada persepsi warna hijau.
3. **Tritanopia** — simulasi gangguan pada persepsi warna biru-kuning.
4. **Akromatopsia** — simulasi penglihatan tanpa persepsi warna (grayscale).

Tingkat keparahan simulasi dapat diatur melalui kontrol keparahan di Studio.

## Metode koreksi

Aplikasi membandingkan empat pendekatan koreksi:

- **Alih warna** — memindahkan sebagian informasi perbedaan warna ke komponen warna/terang-gelap lain.
- **Daltonisasi** — memindahkan informasi warna yang hilang ke kanal warna yang masih dapat dibedakan.
- **Geser hue** — mengubah rona warna untuk membantu memisahkan warna yang sulit dibedakan.
- **Terang-gelap** — mengubah tingkat terang-gelap untuk memperjelas perbedaan pasangan warna.

Pemilihan metode dilakukan berdasarkan hasil penilaian pada gambar dan tipe buta warna yang dipilih. Jika kondisi awal sudah memenuhi batas aman atau tidak ada kandidat koreksi yang memberikan hasil lebih baik, gambar dapat dibiarkan tanpa koreksi.

## Teknologi

- HTML5
- CSS3
- JavaScript dengan ES Modules
- HTML Canvas API untuk pemrosesan piksel gambar
- MediaDevices API untuk akses kamera browser
- Tidak memerlukan framework atau proses build khusus berdasarkan struktur proyek saat ini.

## Menjalankan proyek

Proyek menggunakan JavaScript ES Modules, sehingga sebaiknya dijalankan melalui server lokal, bukan dengan membuka file HTML langsung menggunakan skema `file://`.

1. Pasang [Visual Studio Code](https://code.visualstudio.com/).
2. Pasang ekstensi **Live Server** di Visual Studio Code.
3. Buka folder proyek `Colorbridge` di Visual Studio Code.
4. Klik kanan `index.html`.
5. Pilih **Open with Live Server**.
6. Aplikasi akan terbuka di browser melalui alamat lokal yang disediakan Live Server.

Untuk fitur kamera, buka aplikasi pada konteks aman seperti `localhost` dan izinkan akses kamera ketika browser memintanya. Ketersediaan kamera bergantung pada perangkat, browser, dan izin pengguna.

## Navigasi halaman

| File | Kegunaan |
|---|---|
| `index.html` | Halaman beranda dan pengantar simulasi |
| `studio.html` | Studio untuk simulasi dan koreksi gambar |
| `belajar.html` | Halaman materi pembelajaran |
| `tentang.html` | Informasi proyek, metode, pengujian, batasan, dan tim |
| `uji.html` | Halaman eksperimen/pengujian metode koreksi |

## Struktur direktori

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
│   ├── components.css
│   ├── kamera.css
│   ├── layout.css
│   ├── mobile-*.css
│   ├── motion.css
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
│   ├── metrics.js
│   ├── selector.js
│   ├── simulate.js
│   ├── studio.js
│   ├── tentang.js
│   ├── tutorial.js
│   └── ui.js
├── index.html
├── studio.html
├── belajar.html
├── tentang.html
├── uji.html
└── README.md
```

### Ringkasan modul JavaScript

| Modul | Tanggung jawab |
|---|---|
| `colorspace.js` | Tabel konversi sRGB dan RGB linear yang digunakan dalam pemrosesan warna |
| `simulate.js` | Membentuk matriks dan menerapkan simulasi tipe buta warna ke data piksel |
| `correct.js` | Implementasi metode koreksi warna, termasuk Alih warna, Daltonisasi, Geser hue, dan Terang-gelap |
| `studio.js` | Mengatur alur Studio: pemuatan gambar, penilaian, pemilihan koreksi, tampilan perbandingan, dan unduhan hasil |
| `kamera.js` | Mengelola akses kamera dan pengambilan foto |
| `main.js` | Mengatur interaksi simulasi lensa di beranda |
| `belajar.js` | Mengatur navigasi dan interaksi halaman Belajar |
| `tentang.js` | Mengatur tab, tampilan, dan interaksi halaman Tentang |
| `tutorial.js` | Mengatur tutorial/panduan interaktif |
| `animasi.js` | Mengatur animasi dan interaksi antarmuka umum |
| `ui.js` | Modul antarmuka untuk pemuatan gambar dan pengaturan simulasi |
| `metrics.js` | Berisi fungsi perhitungan metrik warna |
| `selector.js` | Berisi kerangka fungsi pemilihan metode; alur pemilihan yang digunakan Studio saat ini berada di `studio.js` |

## Pengujian metode

Untuk menjalankan halaman eksperimen:

1. Jalankan proyek menggunakan Live Server.
2. Buka `uji.html` melalui server lokal yang sama.
3. Masukkan satu atau beberapa gambar pada kategori yang tersedia: Dashboard UI, Poster, Grafik merah-hijau, Peta rute, dan Foto.
4. Klik **Mulai uji**.
5. Setelah proses selesai, lihat tabel hasil per tipe buta warna dan per jenis gambar.
6. Klik **Unduh CSV** untuk menyimpan data pengujian.

Setiap gambar diuji pada empat tipe buta warna dengan tingkat keparahan 100%. Halaman ini membandingkan kondisi tanpa koreksi dengan empat metode koreksi. Kolom **Dipakai** menunjukkan hasil akhir yang digunakan oleh mekanisme pemilihan: hasil metode terpilih, atau nilai awal jika gambar diputuskan tidak perlu dikoreksi.

> Catatan: penilaian pada halaman uji menggunakan sampel piksel dan pasangan warna yang dibentuk oleh kode pengujian. Karena itu, persentase yang ditampilkan merupakan hasil pengukuran berdasarkan prosedur implementasi proyek, bukan diagnosis klinis atau jaminan bahwa hasil akan sama untuk semua orang.

## Batasan

- ColorBridge merupakan alat simulasi dan eksperimen, **bukan alat diagnosis buta warna**.
- Simulasi tidak menjamin tampilan yang persis sama dengan pengalaman setiap individu dengan buta warna.
- Koreksi warna bertujuan membantu membedakan pasangan warna, tetapi tidak menjamin seluruh konten visual menjadi aksesibel.
- Versi proyek ini tidak memproses video langsung.
- Beberapa bagian materi pada halaman Belajar masih ditandai sebagai konten yang menyusul.

## Privasi

Berdasarkan implementasi dan keterangan pada halaman Tentang, pemrosesan gambar dilakukan di browser dan gambar tidak dikirim ke server aplikasi. Akses kamera hanya berjalan setelah pengguna memberikan izin melalui browser.

## Tim

- Ilham Alhadi Jatikumoro
- Ahmad Nur Bani
- Yemima Denta Arella
- Nizar Ahmad Nasir
- Ni Komang Yuni Handayani

**Mata kuliah:** Sistem Multimedia  
**Kelompok:** Duhlupanamanya
