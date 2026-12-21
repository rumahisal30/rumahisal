-- Jalankan SEKALI di Supabase SQL Editor (database yang sudah berjalan), SEBELUM deploy kode yang memakai "Arah Hadap".
-- Aman dijalankan ulang. Tidak mengubah listing yang sudah ada (kolom baru berisi kosong = tidak diisi).
-- Project baru tidak perlu: kolom ini sudah ada di schema.sql.
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS facing TEXT NOT NULL DEFAULT ''
  CHECK (facing IN ('', 'Utara', 'Timur Laut', 'Timur', 'Tenggara', 'Selatan', 'Barat Daya', 'Barat', 'Barat Laut'));
