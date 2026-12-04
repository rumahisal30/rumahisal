-- Jalankan SEKALI di Supabase SQL Editor (database yang sudah berjalan).
-- Aman dijalankan ulang. Project baru tidak perlu: kolom ini sudah ada di schema.sql.
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS isal_notes JSONB;
