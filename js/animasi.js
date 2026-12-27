// Dibungkus fungsi supaya nama variabel tidak bentrok dengan file JS lain
(() => {
  const akar = document.documentElement;
  const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Titik klik dari halaman sebelumnya = pusat lingkaran transisi
  const asal = sessionStorage.getItem('asal');
  if (asal) {
    const [x, y] = asal.split(',');
    akar.style.setProperty('--vx', x + 'px');
    akar.style.setProperty('--vy', y + 'px');
    sessionStorage.removeItem('asal');
  }
  akar.style.setProperty('--tunda', asal ? '.45s' : '.1s');  // tunggu transisi selesai dulu
  if (!tenang) akar.classList.add('anim');                    // tanpa class ini, semua tampil biasa

  // Simpan titik klik setiap kali menuju halaman lain
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href$=".html"]');
    if (!a) return;
    const r = a.getBoundingClientRect();
    sessionStorage.setItem('asal', `${r.x + r.width / 2},${r.y + r.height / 2}`);
  });

  document.addEventListener('DOMContentLoaded', () => {
    if (tenang) return;

    // Pecah judul jadi per kata (pembaca layar tetap membaca kalimat utuh)
    const judul = document.querySelector('.hero h1');
    if (judul) {
      const kata = judul.textContent.trim().split(/\s+/);
      judul.setAttribute('aria-label', kata.join(' '));
      judul.innerHTML = kata.map((k, i) => `<span class="kata" aria-hidden="true" style="--d:${i}">${k}</span>`).join(' ');
    }

    // Nomor urut (--d) supaya elemen muncul bergantian
    const urutkan = pilih => document.querySelectorAll(pilih).forEach((el, i) => el.style.setProperty('--d', i));
    ['.aksi > a', '.hero .ciri li', '.pilihan label', '.atas p', '.empat li', '.langkah li'].forEach(urutkan);

    // Jalankan animasi tiap bagian saat mulai terlihat, sekali saja
    const pengamat = new IntersectionObserver(daftar => daftar.forEach(d => {
      if (!d.isIntersecting) return;
      d.target.classList.add('tampil');
      pengamat.unobserve(d.target);
    }), { threshold: 0.2 });
    document.querySelectorAll('.bagian').forEach(b => pengamat.observe(b));
  });
})();

// ===== STUDIO: tandai kotak yang mau dianimasikan =====
document.addEventListener('DOMContentLoaded', () => {
  // cari kotak terkecil yang membungkus dua elemen sekaligus
  const pembungkus = (a, b) => {
    while (a && b && !a.contains(b)) a = a.parentElement;
    return a;
  };
  const tampil = document.querySelectorAll('input[name="tampil"]');       // Koreksi, Simulasi, Asli
  const hasil = pembungkus(document.getElementById('h-metode'), document.getElementById('unduh'));

  if (tampil.length) pembungkus(tampil[0], tampil[tampil.length - 1]).classList.add('studio-tab');
  document.getElementById('g-mode')?.classList.add('studio-mode');        // Lensa, Pembatas
  hasil?.classList.add('studio-hasil');                                   // panel biru di bawah
});

// ===== STUDIO: sorotan yang meluncur di tombol Koreksi/Simulasi/Asli dan Lensa/Pembatas =====
document.addEventListener('DOMContentLoaded', () => {
  ['.studio-tab', '.studio-mode', '.studio-sumber'].forEach(pilih => {
    const kotak = document.querySelector(pilih);
    if (!kotak) return;                                       // halaman lain: lewati

    const radio = [...kotak.querySelectorAll('input[type="radio"]')];
    const sasaran = r => r.nextElementSibling || r.labels[0]; // bagian tombol yang terlihat

    const pil = document.createElement('span');               // sorotan yang akan bergeser
    pil.className = 'pil-geser';
    pil.setAttribute('aria-hidden', 'true');
    if (getComputedStyle(kotak).position === 'static') kotak.style.position = 'relative';
    kotak.style.isolation = 'isolate';
    kotak.prepend(pil);

    // matikan warna latar lama, supaya yang terlihat cuma pil
    radio.forEach(r => {
      sasaran(r).classList.add('pil-sasaran');
      r.labels[0]?.classList.add('pil-sasaran');
    });

    // pindahkan pil ke posisi tombol yang sedang dipilih
    const geser = () => {
      const aktif = radio.find(r => r.checked);
      if (!aktif) return;
      const t = sasaran(aktif).getBoundingClientRect(), k = kotak.getBoundingClientRect();
      if (!t.width) return;                                   // kelompoknya sedang disembunyikan
      if (!pil.offsetWidth) {                                 // baru pertama terlihat: langsung di tempat, tanpa meluncur
        pil.style.transition = 'none';
        requestAnimationFrame(() => requestAnimationFrame(() => pil.style.transition = ''));
      }
      pil.style.width = `${t.width}px`;
      pil.style.height = `${t.height}px`;
      pil.style.translate = `${t.left - k.left - kotak.clientLeft}px ${t.top - k.top - kotak.clientTop}px`;
    };

    // "click" dipakai juga karena tombol Perbandingan mengganti pilihan lewat kode
    const nanti = () => requestAnimationFrame(geser);
    document.addEventListener('click', nanti);
    document.addEventListener('change', nanti);
    window.addEventListener('resize', geser);
    new ResizeObserver(geser).observe(kotak); // ukur ulang pil saat tombol baru muncul atau ukurannya berubah

    document.fonts.ready.then(() => {
      geser();                                                // posisi awal, tanpa gerakan
      requestAnimationFrame(() => pil.classList.add('siap')); // setelah itu baru boleh meluncur
    });
  });
});

// ===== STUDIO: tombol perbesar gambar =====
document.addEventListener('DOMContentLoaded', () => {
  const bingkai = document.getElementById('bingkai');
  if (!bingkai) return;                                   // halaman lain: lewati

  const akar = document.documentElement;
  const tombol = document.createElement('button');        // ikut tersembunyi selama belum ada gambar
  tombol.type = 'button';
  tombol.className = 'tombol-besar';
  tombol.textContent = 'Perbesar';
  bingkai.append(tombol);

  function atur(besar) {
    akar.classList.toggle('perbesar', besar);
    tombol.textContent = besar ? 'Tutup' : 'Perbesar';
    requestAnimationFrame(() => {
      const r = bingkai.getBoundingClientRect();          // ukuran gambar berubah, lensa ditaruh di tengah
      bingkai.style.setProperty('--x', `${r.width / 2}px`);
      bingkai.style.setProperty('--y', `${r.height / 2}px`);
      window.dispatchEvent(new Event('resize'));          // supaya sorotan tombol ikut pindah
    });
  }

  // tekan tombol jangan dianggap "ambil titik warna" atau geser lensa
  ['pointerdown', 'pointermove'].forEach(j => tombol.addEventListener(j, e => e.stopPropagation()));
  tombol.addEventListener('click', e => {
    e.stopPropagation();
    atur(!akar.classList.contains('perbesar'));
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && akar.classList.contains('perbesar')) atur(false);
  });
});