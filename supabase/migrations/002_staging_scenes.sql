-- Jalankan SEKALI di Supabase SQL Editor (database yang sudah berjalan), SEBELUM deploy kode yang memakai fitur tata ruangan.
-- Aman dijalankan ulang. Tidak mengubah data listing yang ada.
-- (Kalau kemarin sempat menjalankan versi lama 002_staging_photos.sql, kolom staging_photos itu tidak dipakai lagi dan boleh dibiarkan.)
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS staging_scenes JSONB NOT NULL DEFAULT '[]'::jsonb;
