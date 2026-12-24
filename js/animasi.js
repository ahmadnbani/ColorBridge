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