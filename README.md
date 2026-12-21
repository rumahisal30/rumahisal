# rumahisal.com

Website listing properti (React + Vite + Express + Supabase). Listing dikelola oleh satu admin lewat `/admin`.

## Menjalankan di komputer

1. `npm install`
2. Salin `.env.example` menjadi `.env`, lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
3. `npm run dev`, lalu buka http://localhost:3000

## Setup Supabase

1. Buat project Supabase. Matikan **Allow new users to sign up** (Authentication > Providers > Email), tapi biarkan provider Email tetap aktif.
2. Buat 1 user admin di Authentication > Users.
3. Jalankan seluruh isi `supabase/schema.sql` di SQL Editor.
4. Daftarkan admin: `INSERT INTO public.admin_access (user_id, email) VALUES ('UUID-ADMIN', 'email-admin');`

### Database yang sudah berjalan

Kalau database sudah dibuat dari `schema.sql` versi lama, jalankan file di `supabase/migrations/` berurutan (001 sampai 005) di SQL Editor **sebelum** men-deploy kode baru. Semuanya aman dijalankan ulang. Tanpa itu, menyimpan listing dari admin akan gagal karena kolom `isal_notes`, `staging_scenes`, `facing`, tabel `leads`, dan fungsi hitung kunjungan terbaru belum ada. Project baru cukup `schema.sql`.

## Mengisi konten per listing (admin)

- **Catatan Isal**: kesimpulan, yang bagus, yang perlu dipikirkan, cocok untuk siapa, dan titik di foto (klik foto untuk menaruh titik, seret untuk memindah).
- **Coba tata sendiri**: di grid foto, centang "Ruangan kosong (bisa ditata)" pada foto yang memang kosong, lalu buka panel "Atur furnitur" di bawah grid. Atur garis cakrawala (setinggi lensa kamera), tambah furnitur, seret "kaki"-nya ke lantai, lalu atur sudut mengikuti dinding. Ukuran furnitur dihitung otomatis dari jaraknya ke kamera. Furnitur memakai foto berlatar transparan di `public/staging/` (katalog di `src/data/stagingFurniture.ts`); untuk mode preview ada tiga ruangan contoh (G-Land) di `src/data/demoStagingScenes.ts` yang ditempelkan ke listing pertama, hapus barisnya di `seedListings.ts` kalau tidak diperlukan. Pengunjung hanya memasang dan melepas furnitur (dengan animasi); posisinya terkunci. Fitur tampil kalau ada minimal satu foto dengan furnitur.
- **Calon pembeli**: formulir "Kabari aku" di beranda menyimpan data ke tabel `leads`. Lihat, hubungi lewat WhatsApp, ubah status, atau hapus di tab "Calon Pembeli" di admin. Publik hanya bisa menambah data; hanya admin yang bisa membaca.
- **Foto Isal**: taruh file di `public/isal.jpg`. Kalau belum ada, beranda menampilkan monogram.

## Deploy (hosting Node.js)

- Node.js 22.x
- Build command: `npm run build` (menghasilkan `dist/` dan `server.js`)
- Start command / entry file: `npm start` atau `server.js`
- Environment variables (isi sebelum build pertama): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `APP_URL=https://rumahisal.com`, `NODE_ENV=production`
- Jangan upload `.env`, `node_modules`, atau `dist`.
- Setelah live, daftarkan `https://rumahisal.com/sitemap.xml` di Google Search Console.

> Catatan: data kontak yang sudah tersimpan di tabel `site_settings` tidak berubah oleh `schema.sql`. Untuk database yang sudah berjalan, perbarui nomor WhatsApp, telepon, email, dan alamat lewat panel Pengaturan di admin.
