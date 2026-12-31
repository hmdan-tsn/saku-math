# Panduan Lengkap Konversi Saku Math ke Blogger (v3) + Slot AdSense

Panduan ini disusun **runtut dari nol sampai live** agar demo interaktif **Saku Math** bisa langsung dikonversi menjadi template **Blogger v3** yang:
* Tampilan dan animasinya persis seperti demo (Dark Zenius / Soft Light, Folder Kuning, Tab PR Multi-Kelas, Pembahasan Guru, dan Blog).
* **100% bisa diatur dari Tata Letak & Label Blogger** tanpa menyentuh kode setiap hari.
* **Siap AdSense** (slot bisa di-hide 1 klik dari Tata Letak tanpa ruang kosong, aman kebijakan, Zero-CLS).
* **Tetap SEO-Friendly** karena konten dirender langsung oleh server Blogger (*Hybrid SSR + Progressive Enhancement*).

---

## Ringkasan Arsitektur (Kenapa Pakai Blogger + GitHub?)

| Bagian | Ditaruh di Mana? | Kenapa? |
| :--- | :--- | :--- |
| Kerangka SEO, Meta Tag, Widget Tata Letak, Data Postingan | **Blogger (`theme.xml`)** | Langsung dibaca Googlebot tanpa menunggu JavaScript. |
| Tampilan, Animasi, Tema Gelap/Terang, CSS Slot Iklan | **GitHub + jsDelivr (`style.css`)** | File `theme.xml` tetap rapi & super ringan; update desain cukup edit 1 file. |
| Navigasi Folder, Filter PR, Bookmark, Search, Toggle | **GitHub + jsDelivr (`app.js`)** | Di-cache CDN global sehingga cepat di HP siswa. |
| Mesin Kuis / Tryout Ber-Timer + Konfeti | **GitHub + jsDelivr (`quiz.js`)** | *Lazy-load*: hanya dimuat di halaman Kuis/PR agar artikel Blog tetap ngebut. |
| Gambar Logo, Favicon, Default Thumbnail | **Blogger Draft / GitHub `/assets/`** | Gratis selamanya & stabil. |

---

## Tahap 1 — Persiapan Awal (Aset, Akun & Halaman Wajib)

Siapkan semua kebutuhan berikut sebelum menyentuh kode template:

### 1. Daftar Aset Visual & Ukurannya
| Aset | Ukuran Disarankan | Format | Keterangan |
| :--- | :--- | :--- | :--- |
| **Favicon** | `32x32 px` & `512x512 px` | `.png` (latar transparan) | Ikon balon huruf **S** kuning. Upload `32x32` di *Setelan Blogger → Favicon*. |
| **Logo Horizontal** | `240x64 px` (rasio ~4:1) | `.svg` atau `.png` transparan | Tulisan `sakumath` (siapkan versi teks putih untuk mode gelap & teks gelap untuk mode terang, atau pakai teks HTML agar otomatis berubah warna!). |
| **Default Thumbnail Blog** | `1280x720 px` (16:9) | `.webp` (< 80 KB) | Gambar cadangan jika kamu lupa pasang gambar di artikel Blog. |
| **Banner Share (OG Image)** | `1200x630 px` | `.png` / `.jpg` | Muncul saat link blog dibagikan ke WhatsApp. |

> **Tips Praktis Logo:** Di template Blogger nanti, logo paling aman dibuat memakai **SVG inline kecil + teks HTML** (seperti di demo). Ukuran 0 KB eksternal, tajam di semua layar retina, dan warnanya otomatis mengikuti Dark/Light Mode tanpa perlu bikin 2 file gambar!

### 2. Akun & Domain
* **Akun Google / Blogger** (aktifkan blog baru khusus uji coba dulu kalau tidak ingin mengganggu blog lama).
* **Akun GitHub gratis** (`github.com`) untuk menyimpan file CSS & JS.
* **Custom Domain** (*sangat disarankan sebelum daftar AdSense*, misalnya `.com` / `.my.id` / `.id`). Subdomain `.blogspot.com` tetap bisa digunakan selama masa belajar/ujicoba, namun custom domain jauh lebih mudah diterima AdSense dan terlihat profesional.

### 3. Buat 4 Halaman Statis Wajib (Syarat Utama AdSense & Kepercayaan)
Masuk ke **Blogger → Halaman → Halaman Baru**, lalu buat:
1. **Tentang Kami** (`/p/tentang.html`) — Profil pengajar Matematika, tujuan Saku Math, jenjang yang dicakup.
2. **Kontak** (`/p/kontak.html`) — Email aktif, formulir kontak, atau jam layanan tanya PR.
3. **Kebijakan Privasi** (`/p/kebijakan-privasi.html`) — Penjelasan penggunaan cookie browser (`localStorage` bookmark) & cookie iklan Google AdSense.
4. **Disclaimer** (`/p/disclaimer.html`) — Penjelasan bahwa konten bersifat edukasi gratis.

---

## Tahap 2 — Daftar File yang Harus Dibuat

### A. Struktur Folder di Repo GitHub (Contoh nama repo: `sakumath-theme`)
```text
sakumath-theme/
├── style.css          <-- Semua styling, token warna Dark/Light, animasi, CSS .ad-slot
├── app.js             <-- Folder explorer, filter PR, toggle PR dibahas, bookmark, search, progress bar
├── quiz.js            <-- Engine Kuis/Tryout timer + konfeti (lazy-loaded)
├── theme.xml          <-- Cadangan template Blogger v3 lengkap (juga ditempel ke Blogger)
└── assets/
    ├── favicon.png
    ├── og-image.png
    └── default-thumb.webp
```

### B. Cara Menghubungkan GitHub ke jsDelivr (CDN Gratis)
1. Buat repositori **Public** baru di GitHub dengan nama `sakumath-theme`.
2. Upload file `style.css`, `app.js`, `quiz.js`, dan folder `assets/`.
3. Gunakan format URL CDN **jsDelivr** berikut di dalam `theme.xml`:
   * CSS: `https://cdn.jsdelivr.net/gh/USERNAME/sakumath-theme@main/style.css?v=1.0`
   * JS Utama: `https://cdn.jsdelivr.net/gh/USERNAME/sakumath-theme@main/app.js?v=1.0`
   * JS Kuis: `https://cdn.jsdelivr.net/gh/USERNAME/sakumath-theme@main/quiz.js?v=1.0`
   * Thumbnail Default: `https://cdn.jsdelivr.net/gh/USERNAME/sakumath-theme@main/assets/default-thumb.webp`
4. **Catatan Cache:** Jika suatu saat kamu mengedit `style.css` atau `app.js`, cukup buat *Release/Tag* baru di GitHub (misal `@v1.1`) atau ganti angka `?v=1.1` di `theme.xml` supaya HP siswa langsung mengambil versi terbaru.

> **Keamanan CDN:** Semua kode CSS/JS yang disimpan di repo *Public* GitHub bisa dibaca publik—jadi **jangan pernah** menaruh password, API key rahasia, atau data pribadi di dalam file GitHub. Kode AdSense pun **tidak** ditaruh di GitHub, melainkan langsung di widget **Tata Letak Blogger**.

---

## Tahap 3 — Peta Widget Tata Letak Blogger (Anti-Error!)

> **Aturan Keras ID Widget Blogger:** Setiap `id` widget **WAJIB** berformat `<Tipe><Angka>` (contoh: `HTML1`, `HTML10`, `Image1`, `LinkList1`). **Dilarang** memakai nama bebas seperti `ImagePromo1` atau `HTMLAdSense1` karena Blogger akan menolak menyimpan template (*invalid widget id*).

Berikut pemetaan lengkap widget yang disiapkan di **Blogger → Tata Letak**:

| ID Widget | Tipe Widget | Fungsi di Saku Math | Bisa di-Hide? |
| :--- | :--- | :--- | :--- |
| `Header1` | Header | Logo & judul blog (`Saku Math`) | Tidak |
| `HTML1` | HTML/JavaScript | Teks Hero Landing Page (Judul, Subjudul, Label Tombol) | Ya |
| `HTML2` | HTML/JavaScript | Kotak Info PR Aktif / Pengumuman Pinned di Beranda | Ya |
| `LinkList1` | Daftar Link | Struktur Folder Materi Utama (`SD`, `SMP`, `SMA`, `TKA`) + URL Label | Ya |
| `LinkList2` | Daftar Link | Daftar Filter Kelas PR (`Kelas 7`, `Kelas 8`, `Kelas 10`, `Kelas 11`, dll.) | Ya |
| `LinkList3` | Daftar Link | Link Footer Wajib (Tentang, Kontak, Privasi, Disclaimer) | Ya |
| `Image1` | Gambar | Banner Opsional / Fallback Thumbnail Default | Ya |
| `Blog1` | Blog Posts | Konten Utama Postingan, Halaman Statis & Breadcrumb SEO | Tidak |
| `Label1` | Label | Daftar Label otomatis untuk filter PR & Kategori Blog | Ya |
| `PopularPosts1` | Entri Populer | Daftar materi/artikel paling banyak dibaca | Ya |
| **`HTML10`** | **HTML/JavaScript** | **Slot AdSense #1 — Beranda Tengah** *(antara Statistik & Blog)* | **Ya (1 Klik!)** |
| **`HTML11`** | **HTML/JavaScript** | **Slot AdSense #2 — Atas Artikel Blog** *(setelah judul & thumbnail)* | **Ya (1 Klik!)** |
| **`HTML12`** | **HTML/JavaScript** | **Slot AdSense #3 — Bawah Artikel & Pembahasan PR** | **Ya (1 Klik!)** |
| **`HTML13`** | **HTML/JavaScript** | **Slot AdSense #4 — In-Feed Daftar Blog** | **Ya (1 Klik!)** |

---

## Tahap 4 — Sistem Label Postingan (Alur Kerja Harian Guru)

Supaya kamu **tidak perlu edit kode lagi** setelah template terpasang, terapkan pola label konsisten ini:

| Jenis Konten | Label yang Wajib Dipasang | Muncul di Tab |
| :--- | :--- | :--- |
| **Modul Materi Folder** | `Materi, SD, Kelas-4, Pecahan` *(sesuaikan jenjang/kelas/bab)* | Tab **Materi** (Folder Kuning) |
| **PR Aktif (Belum Dibahas)** | `PR, PR-Kelas-7` | Tab **PR** (filter Kelas 7) |
| **PR Selesai Dibahas (2-in-1)** | `PR, PR-Kelas-7, PR-Dibahas` *(cukup tambah 1 label ini!)* | Disembunyikan dari PR Aktif & otomatis muncul di Tab **Bahas**! |
| **Artikel Blog / Tips / Info** | `Blog, Tips Belajar` / `Blog, Info TKA` / `Blog, Update Kelas` | Tab **Blog** & Beranda Terbaru |

### Tips Isi Postingan Blogger
* Gunakan **Tampilan HTML** di editor Blogger saat menempel rumus KaTeX (`$...$` atau `$$...$$`).
* Selalu pasang **1 gambar utama** di bagian atas artikel Blog (rasio 16:9) agar Blogger otomatis mengirimnya ke `data:post.featuredImage` sebagai thumbnail tajam.
* Tambahkan **Label Deskripsi Penelusuran** di panel kanan editor Blogger (120–155 karakter) agar cuplikan di Google menarik klik.

---

## Tahap 5 — Cara Pasang & Sembunyikan AdSense (Aman & Zero-CLS)

### 1. Memasang Kode AdSense Tanpa Mengedit `theme.xml`
Saat akun AdSense sudah disetujui:
1. Buat unit iklan di dasbor **Google AdSense** (format *Display Responsif*, *In-Article*, dan *In-Feed*).
2. Masuk ke **Blogger → Tata Letak**.
3. Klik ikon pensil pada widget `HTML10` (Beranda), `HTML11` (Atas Artikel), `HTML12` (Bawah Artikel/Pembahasan), atau `HTML13` (In-Feed Blog).
4. Tempel kode `<ins class="adsbygoogle">...</ins>` dari AdSense ke dalamnya (cukup letakkan script utama `adsbygoogle.js?client=ca-pub-XXXX` **satu kali** saja di dalam `<head>` `theme.xml` saat sudah aktif!).
5. Klik **Simpan**.

### 2. Cara Menyembunyikan Slot AdSense 1 Klik dari Tata Letak
1. Buka **Blogger → Tata Letak**.
2. Klik ikon **Pensil** di widget `HTML10`, `HTML11`, `HTML12`, atau `HTML13`.
3. Matikan sakelar **"Tampilkan widget ini" (*Show this widget*)**.
4. Klik **Simpan**.

Di dalam `style.css` nanti juga dipasang pengaman otomatis:
```css
/* Jika widget kosong atau disembunyikan, tinggi = 0px tanpa kotak bolong */
.ad-slot:empty,
.ad-slot .widget-content:empty {
  display: none !important;
  margin: 0 !important;
  padding: 0 !important;
  min-height: 0 !important;
}

/* Jika AdSense aktif, pesan ruang minimal agar halaman tidak loncat (Zero-CLS) */
.ad-slot .adsbygoogle {
  display: block;
  min-height: 92px;
}
```

### 3. Mengaktifkan `ads.txt` (Wajib Saat AdSense Aktif)
1. Salin baris `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0` dari akun AdSense.
2. Masuk ke **Blogger → Setelan → Monetisasi**.
3. Aktifkan **Aktifkan `ads.txt` kustom** → tempel baris di atas → **Simpan**.

### 4. Zona Terlarang Iklan (Supaya Aman dari Banned)
* **Jangan** taruh iklan di layar **Kuis / Tryout yang sedang berjalan** (mencegah *accidental clicks* saat siswa menekan tombol A/B/C/D).
* **Jangan** taruh iklan menempel tepat di atas/bawah **Bottom Navigation Bar** atau dekat tombol bulat kuning mengambang (FAB).
* Biarkan *Auto Ads Anchor / Vignette* dalam posisi **hati-hati** (nonaktifkan Vignette di halaman Kuis atau matikan jika terlalu mengganggu siswa).

---

## Tahap 6 — Checklist Eksekusi Runtut (Dari Nol Sampai Tayang)

Ikuti urutan ini satu per satu agar lancar tanpa error:

- [ ] **Langkah 1 — Backup:** Buka Blogger → *Tema* → klik panah bawah → **Cadangkan (Backup)** tema lama.
- [ ] **Langkah 2 — Siapkan Aset:** Buat favicon `32x32` PNG, default thumbnail `1280x720` WebP, dan tentukan nama domain.
- [ ] **Langkah 3 — Buat Repo GitHub:** Buat repo publik `sakumath-theme`, upload `style.css`, `app.js`, `quiz.js`, dan folder `assets/`.
- [ ] **Langkah 4 — Pasang `theme.xml`:** Tempel kode template **Blogger v3** (dengan URL jsDelivr GitHub milikmu sudah diisi) ke *Blogger → Tema → Edit HTML → Simpan*.
- [ ] **Langkah 5 — Isi Tata Letak:** Buka *Blogger → Tata Letak*, isi `LinkList1` (Folder Materi), `LinkList2` (Kelas PR), `LinkList3` (Link Footer). Biarkan `HTML10`–`HTML13` **nonaktif / Hidden** dulu selama belum daftar AdSense.
- [ ] **Langkah 6 — Terbitkan 4 Halaman Statis:** *Tentang*, *Kontak*, *Kebijakan Privasi*, *Disclaimer*.
- [ ] **Langkah 7 — Upload Konten Awal:** Minimal 10–15 artikel Blog original (600+ kata, unik, bermanfaat + thumbnail rapi) + beberapa modul Materi + 2 contoh PR.
- [ ] **Langkah 8 — Uji Coba Menyeluruh:** Tes di HP nyata (Android/iOS): Dark/Light Mode, drill-down Folder, rumus KaTeX, Filter PR, sembunyikan PR dibahas, Kuis Timer, dan Bookmark.
- [ ] **Langkah 9 — Daftarkan ke SEO:** Submit `https://domainmu.com/sitemap.xml` di **Google Search Console**, lalu tes skor kecepatan di **PageSpeed Insights**.
- [ ] **Langkah 10 — Monetisasi AdSense (Saat Trafik Siap):** Ajukan domain di Google AdSense. Setelah diterima, pasang script di `<head>`, aktifkan `ads.txt`, lalu nyalakan widget `HTML10`–`HTML13` di Tata Letak sesuai kebutuhan!