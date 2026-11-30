# InkStock — Monitoring Stok Tinta Printer

Aplikasi web responsif untuk memonitor stok tinta printer Epson 003, 664, dan jenis tinta lain yang dapat ditambahkan.

## Fitur
- Dashboard stok dan peringatan stok menipis, kritis (sisa 1), dan habis
- Inventaris tinta, seri, warna, kode, printer kompatibel, stok, stok minimum
- Transaksi stok masuk / keluar, tanggal, nama peminta/penerima, catatan
- Riwayat transaksi, pencarian, ekspor CSV
- Backup/restore JSON
- Mode lokal dan opsi database cloud Supabase
- Layout mobile-friendly

## Mode lokal (langsung dicoba)
Buka `index.html` dari browser. Pilih **Gunakan Mode Lokal**. Data disimpan di browser/perangkat yang sama. Mode ini tidak menyinkronkan antarperangkat.

## Deployment GitHub Pages
1. Buat repository GitHub baru, misalnya `inkstock`.
2. Upload `index.html`, `style.css`, `app.js`, dan `README.md` (serta `supabase-schema.sql` jika ingin cloud).
3. Repository → **Settings** → **Pages**.
4. Pada Build and deployment pilih **Deploy from a branch**.
5. Pilih branch `main`, folder `/ (root)`, klik Save.
6. Tunggu URL GitHub Pages aktif. Buka URL itu dari PC/ponsel.

## Mengaktifkan sinkronisasi cloud lintas perangkat (Supabase)
GitHub Pages hanya hosting file frontend; untuk data lintas perangkat diperlukan database cloud. Supabase memiliki free tier yang dapat digunakan, subject to its current limits.

1. Buat project Supabase.
2. Buka **SQL Editor** dan jalankan seluruh isi file `supabase-schema.sql`.
3. Pastikan Auth → Providers → Email aktif.
4. (Jika ingin akun email/password tanpa konfirmasi email, pengaturan Email confirmation dapat dimatikan. Jika tetap aktif, konfirmasi email diperlukan.)
5. Project Settings → API: salin **Project URL** dan **anon/public key**. Jangan pernah menggunakan service-role key pada frontend.
6. Buka aplikasi InkStock, gunakan mode lokal untuk masuk ke Pengaturan.
7. Isi Project URL dan anon/public key pada bagian konfigurasi cloud, klik **Simpan konfigurasi**. Aplikasi akan reload.
8. Login/Daftar dengan email dan password. Untuk akses multi perangkat, login dengan akun yang sama.
9. Tambahkan daftar tinta awal melalui menu Pengaturan → **Tambah tinta 003 & 664**.

### Catatan cloud
- RLS membatasi setiap pengguna hanya melihat dan mengubah data miliknya sendiri.
- Jika digunakan oleh beberapa staf sebagai satu inventory bersama, semua staf perlu login ke akun yang sama (untuk versi awal) atau database policy/struktur user-sharing perlu dikembangkan.
- Simpan backup berkala.
- Aplikasi ini versi awal dan transaksi menyimpan catatan pergerakan, tetapi pengelolaan stok dilakukan di sisi frontend. Untuk penggunaan tim/operasional kritikal, disarankan upgrade ke RPC/server-side atomic transactions dan audit controls.

## Penggunaan
- **Stok masuk**: isi jenis transaksi, produk, tanggal, qty, nama penerima/petugas (opsional), catatan.
- **Stok keluar**: isi produk, tanggal, qty, nama peminta, catatan/unit/ruangan. Sistem menolak jika stok tidak mencukupi.
- Stok minimum dapat diubah per produk. Default minimum 2 botol.
- Sisa 1 botol ditandai kritis; 0 botol ditandai habis.
- Export CSV untuk membuka riwayat di Excel.
- Backup JSON untuk menyimpan snapshot data.

## Notifikasi
Versi ini menyediakan **peringatan langsung di dashboard** saat stok kritis/menipis/habis, bukan push notification yang muncul di luar browser. Push notification memerlukan konfigurasi service worker, push subscription, dan server-side scheduler; itu dapat dikembangkan pada tahap berikutnya.

## Files
- `index.html`: UI
- `style.css`: responsive styles
- `app.js`: logic
- `supabase-schema.sql`: schema + RLS
