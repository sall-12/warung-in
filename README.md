# 🛒 Warung.in

**Warung.in** adalah aplikasi web pemesanan kebutuhan harian warung lokal berbasis **Next.js** dan **Supabase**. Aplikasi ini dirancang untuk memudahkan pelanggan di area sekitar dalam memesan barang warung secara daring (diantar maupun diambil langsung) sekaligus membantu pemilik warung mengelola pesanan, stok produk, dan pencatatan keuangan secara *real-time*.

---

## ✨ Fitur Utama

### 👤 Fitur Pembeli
* **Katalog & Filter Kategori**: Menjelajahi daftar produk berdasarkan kategori dengan penanda otomatis untuk produk yang **Stok Habis**.
* **Keranjang Belanja**: Menambah, mengubah jumlah, dan memilih produk yang akan di-*checkout*.
* **Manajemen Alamat Terpusat**: Mengelola daftar alamat pengiriman area lokal (Nama Penerima, Nomor HP, dan Alamat Lengkap) yang tersinkronisasi antara halaman **Akun (`/akun/alamat`)** dan pop-up langsung di halaman **Checkout (`/checkout`)**.
* **Metode Pengiriman & Pembayaran Fleksibel**:
  * Opsi pengiriman: **Diantar** atau **Diambil**.
  * Metode pembayaran: **COD**, **QRIS** (dengan pratinjau perbesar kode QR), dan **Transfer Bank** (BCA & BRI beserta tombol salin nomor rekening).
  * Unggah bukti transfer langsung saat checkout.
* **Pelacakan & Pengelolaan Pesanan (`/akun/pesanan`)**:
  * Memantau status pesanan secara langsung (*Menunggu Konfirmasi*, *Sedang Diproses*, *Sedang Diantar / Siap Diambil*, *Selesai*, atau *Gagal*).
  * Mengunggah ulang bukti transfer jika bukti ditolak admin.
  * Membatalkan pesanan sebelum dikonfirmasi oleh admin (stok otomatis kembali).
  * Konfirmasi penerimaan pesanan saat barang tiba.

### 🛠️ Fitur Admin
* **Dashboard Pesanan (`/admin`)**:
  * Ringkasan jumlah pesanan berdasarkan status (**Pesanan Masuk**, **Pesanan di Proses**, **Pesanan Selesai**, **Pesanan Gagal**) dan filter per bulan/tahun.
  * Verifikasi pesanan COD maupun bukti transfer pembeli (Konfirmasi, Tolak Bukti untuk unggah ulang, atau Tolak Pesanan dengan pengembalian stok otomatis).
  * Pembaruan progres pesanan hingga selesai.
* **Manajemen Kategori & Produk (`/admin/kategori`)**:
  * Tambah, edit nama secara *inline*, unggah ikon foto, dan hapus kategori.
  * Pemisahan tabel antara **Produk Tersedia** dan **Stok Habis** lengkap dengan indikator stok menipis dan tombol cepat **Restock**.
* **Pencatatan Keuangan (`/admin/pencatatan`)**:
  * Rekap otomatis pemasukan dari transaksi yang telah selesai dan pencatatan pengeluaran operasional warung.

---

## 🧰 Teknologi yang Digunakan

* **Framework**: [Next.js](https://nextjs.org/) (App Router) & React
* **Bahasa**: TypeScript
* **Styling & Ikon**: Tailwind CSS & [Lucide React](https://lucide.dev/)
* **Backend & Database**: [Supabase](https://supabase.com/) (Auth, PostgreSQL, Storage, & Realtime)