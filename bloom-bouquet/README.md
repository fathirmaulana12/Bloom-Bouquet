# Bloom Bouquet Studio

Website pemesanan buket bunga yang dibangun dari desain Figma 8 layar. Proyek ini berupa website statis (HTML, CSS, JavaScript) tanpa framework dan tanpa proses build.

## Halaman

| File | Keterangan |
| --- | --- |
| `index.html` | Aplikasi interaktif (SPA dengan hash router) |
| `prototype.html` | Galeri 8 layar desain untuk melihat keseluruhan alur |
| `admin.html` | Panel admin untuk menambah, mengubah, dan menghapus produk |

## Alur aplikasi

`#/splash` → `#/onboarding` → `#/login` ⇄ `#/register` → `#/home` → `#/detail` → `#/cart` → `#/checkout` → `#/success` → `#/track`

- Login memakai nama panggilan (opsional), email, dan foto profil (opsional). Foto profil bisa dipilih atau diganti dari halaman profil; jika kosong, tampil ikon pengguna. Nama panggilan dipakai untuk sapaan beranda, nama penerima di checkout, dan pesan di halaman pesanan. Jika nama dikosongkan, nama diambil otomatis dari email.
- **Daftar** membuat akun baru (nama, email, kata sandi minimal 6 karakter, dan persetujuan syarat). Email yang sama tidak bisa didaftarkan dua kali. Akun demo `rina@bloom.com` / `12345678` tetap tersedia untuk mencoba alur tanpa mendaftar.
- **Lanjut dengan Google** membuka jendela akun Google. Pilih akun Google yang pernah dipakai atau masukkan nama dan email Google baru. Login Google disimulasikan di browser karena situs statis tidak memakai server OAuth.
- Kata sandi disimpan sebagai hash di `localStorage`, bukan teks asli.
- Pilih buket dari beranda, cari, filter kategori, atau tandai favorit.
- Detail buket menampilkan harga, rating, dan deskripsi.
- Keranjang mendukung tambah/kurangi jumlah dan kode promo **BLOOM20** (diskon 20%, maksimal Rp30.000), **HEMAT10** (diskon 10%, maksimal Rp15.000), dan **FREEKIRIM** (potongan ongkir maksimal Rp10.000). Kode bisa diketik atau dipilih dari chip, lalu dihapus kapan saja.
- Checkout mendukung pengantaran (Rp10.000) atau ambil sendiri (gratis). Alamat pengiriman bisa diganti lewat tombol **Ganti alamat**: pilih alamat tersimpan, tambah alamat baru, ubah, atau hapus.
- Metode pembayaran QRIS, transfer bank, dan bayar di tempat ditampilkan sebagai pilihan. Menekan **Bayar sekarang** membuka simulasi pembayaran: QR code QRIS, daftar rekening bank yang bisa disalin, atau total tunai COD.
- Halaman pesanan diterima menampilkan nomor pesanan dan status yang bisa dilacak bertahap.
- **Lacak pesanan** bisa dibuka dari halaman pesanan diterima atau ikon truk di beranda. Halaman ini menampilkan status terkini, estimasi tiba, detail pengiriman, rincian item, dan riwayat pesanan. Nomor pesanan bisa dicari (mis. `BB-24061`), status bisa dimajukan lewat tombol **Perbarui status**, dan pesanan lama bisa dipesan ulang. Semua pesanan tersimpan di browser, jadi tetap ada setelah halaman dimuat ulang.

## Menjalankan

Buka `index.html` langsung di browser, atau jalankan server statis dari folder ini:

```powershell
python -m http.server 8123
```

Lalu buka <http://localhost:8123/index.html>.

## Penyimpanan data

Semua data disimpan di `localStorage` browser:

- `bloom_products_v1` — daftar produk (dapat diubah dari panel admin)
- `bloom_cart_v1` — isi keranjang
- `bloom_favs_v1` — produk favorit
- `bloom_order_seq_v1` — urutan nomor pesanan
- `bloom_user_v1` — nama panggilan, email, dan foto profil pengguna yang login
- `bloom_accounts_v1` — akun terdaftar (email, hash kata sandi, penyedia login, foto profil)
- `bloom_addresses_v1` — daftar alamat pengiriman dan alamat yang sedang dipakai
- `bloom_promo_v1` — kode promo yang sedang aktif
- `bloom_orders_v1` — riwayat pesanan beserta status pelacakan
- `bloom_frame_large_v1` — kunci lama (tidak dipakai lagi)

Produk default dimuat otomatis saat belum ada data tersimpan. Perubahan dari panel admin langsung tampil di toko setelah halaman dimuat ulang.

## Publikasi (online)

Karena situs ini statis, seluruh folder bisa diunggah tanpa build:

1. **Netlify Drop** — buka <https://app.netlify.com/drop>, lalu tarik folder `bloom-bouquet` ke halaman tersebut.
2. **Cloudflare Pages** — buat proyek Pages, pilih *Direct Upload*, unggah folder `bloom-bouquet`.
3. **GitHub Pages** — unggah isi folder ke repositori, lalu aktifkan Pages dari branch `main` (root).
4. **Vercel** — jalankan `npx vercel` di dalam folder ini dan pilih pengaturan default.

Untuk demo cepat dari komputer ini, jalankan server statis lalu buat tunnel publik:

```powershell
python -m http.server 8123
# di terminal lain
cloudflared tunnel --url http://127.0.0.1:8123
```

Atau pakai skrip yang sudah disiapkan (otomatis mengunduh `cloudflared` jika belum ada):

```powershell
powershell -ExecutionPolicy Bypass -File .\online.ps1
```

URL `https://….trycloudflare.com` yang muncul bisa dibagikan. Tunnel ini bersifat sementara dan berhenti saat terminal ditutup; untuk alamat permanen gunakan salah satu layanan di atas.

## Catatan desain

- Palet: krem `#FAF3EC`, terracotta `#D97757`, amber `#F2B84B`.
- Font: Plus Jakarta Sans (UI) dan Playfair Display (judul).
- Tampilan toko memenuhi seluruh jendela browser di desktop (tanpa bingkai ponsel), dengan konten yang tetap rapi di tengah layar lebar. Di layar kecil aplikasi juga memenuhi layar.
- Halaman dikunci setinggi viewport: hanya isi layar aplikasi yang bisa digulir, jadi menu bawah (Beranda, Katalog, Keranjang, Profil) selalu diam di tempat.
- Foto produk, promo, dan onboarding memakai potongan asli dari layar desain Figma di `assets/flowers/` (`sunflower.jpg`, `family.jpg`, `rose.jpg`, `lily.jpg`, `promo.jpg`).
- Logo ada di `assets/logo.png`.
