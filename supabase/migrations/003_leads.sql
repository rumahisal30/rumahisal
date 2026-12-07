-- Jalankan SEKALI di Supabase SQL Editor (database yang sudah berjalan), SEBELUM deploy kode yang memakai formulir "Kabari aku".
-- Aman dijalankan ulang. Project baru tidak perlu: sudah ada di schema.sql.
-- Calon pembeli yang mengisi formulir "Kabari aku kalau ada rumah yang cocok".
-- Publik hanya boleh MENAMBAH data (tidak bisa membaca); hanya admin yang bisa melihat, mengubah status, dan menghapus.
CREATE TABLE IF NOT EXISTS public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  whatsapp TEXT NOT NULL CHECK (whatsapp ~ '^[0-9]{9,16}$'),
  budget TEXT NOT NULL DEFAULT '' CHECK (char_length(budget) <= 80),
  area TEXT NOT NULL DEFAULT '' CHECK (char_length(area) <= 120),
  note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  source TEXT NOT NULL DEFAULT 'kabari' CHECK (source IN ('kabari', 'kuis')),
  listing_slug TEXT NOT NULL DEFAULT '' CHECK (char_length(listing_slug) <= 200),
  status TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru', 'dihubungi', 'selesai'))
);

CREATE INDEX IF NOT EXISTS leads_created_at_idx ON public.leads (created_at DESC);

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can submit leads" ON public.leads;
CREATE POLICY "Public can submit leads"
  ON public.leads
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'baru');

DROP POLICY IF EXISTS "Admin reads leads" ON public.leads;
CREATE POLICY "Admin reads leads"
  ON public.leads
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admin updates leads" ON public.leads;
CREATE POLICY "Admin updates leads"
  ON public.leads
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin deletes leads" ON public.leads;
CREATE POLICY "Admin deletes leads"
  ON public.leads
  FOR DELETE
  TO authenticated
  USING (public.is_admin());
