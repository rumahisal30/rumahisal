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

## Deploy (hosting Node.js)

- Node.js 22.x
- Build command: `npm run build` (menghasilkan `dist/` dan `server.js`)
- Start command / entry file: `npm start` atau `server.js`
- Environment variables (isi sebelum build pertama): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `APP_URL=https://rumahisal.com`, `NODE_ENV=production`
- Jangan upload `.env`, `node_modules`, atau `dist`.
- Setelah live, daftarkan `https://rumahisal.com/sitemap.xml` di Google Search Console.
