-- ============================================================================
-- rumahisal.com — Supabase Database Schema, RLS Policies, Storage & Seed
-- ============================================================================
-- Petunjuk Setup:
-- 1. Buat proyek baru di Supabase (https://supabase.com)
-- 2. Di Dashboard Supabase: Authentication -> Providers -> Email ->
--    MATIKAN "Allow new users to sign up" (Disable public signup)
-- 3. Buat 1 user Admin secara manual di Authentication -> Users -> Add user
--    (gunakan password kuat, dan opsional aktifkan MFA/2FA di Dashboard Admin)
-- 4. Jalankan seluruh script SQL ini di SQL Editor Supabase
-- 5. Jalankan query ini dengan UUID user Admin Anda:
--    INSERT INTO public.admin_access (user_id, email)
--    VALUES ('UUID-ADMIN-ANDA', 'email-admin@domain.com');
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Single-Admin Whitelist Table
CREATE TABLE IF NOT EXISTS public.admin_access (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_access ENABLE ROW LEVEL SECURITY;

-- Enforce at most ONE admin row in the table
CREATE OR REPLACE FUNCTION public.enforce_single_admin()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT count(*) FROM public.admin_access) >= 1 THEN
    RAISE EXCEPTION 'Hanya satu akun admin yang diizinkan.';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enforce_single_admin ON public.admin_access;
CREATE TRIGGER trg_enforce_single_admin
  BEFORE INSERT ON public.admin_access
  FOR EACH ROW EXECUTE FUNCTION public.enforce_single_admin();

-- Helper function used across RLS policies
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_access WHERE user_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

CREATE POLICY "Admin can read own admin_access"
  ON public.admin_access
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 2. Listings Table
CREATE TABLE IF NOT EXISTS public.listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  listing_type TEXT NOT NULL CHECK (listing_type IN ('Dijual', 'Disewa')),
  property_type TEXT NOT NULL CHECK (property_type IN ('Rumah', 'Apartemen', 'Tanah', 'Ruko', 'Kost', 'Gudang', 'Villa')),
  price BIGINT NOT NULL CHECK (price >= 0),
  rent_period TEXT CHECK (rent_period IN ('per bulan', 'per tahun') OR rent_period IS NULL),
  province TEXT NOT NULL,
  city TEXT NOT NULL,
  district TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  land_area INTEGER NOT NULL DEFAULT 0 CHECK (land_area >= 0),
  building_area INTEGER NOT NULL DEFAULT 0 CHECK (building_area >= 0),
  bedrooms INTEGER NOT NULL DEFAULT 0 CHECK (bedrooms >= 0),
  bathrooms INTEGER NOT NULL DEFAULT 0 CHECK (bathrooms >= 0),
  floors INTEGER NOT NULL DEFAULT 1 CHECK (floors >= 0),
  carport INTEGER NOT NULL DEFAULT 0 CHECK (carport >= 0),
  certificate TEXT NOT NULL DEFAULT 'SHM' CHECK (certificate IN ('SHM', 'HGB', 'Strata', 'Lainnya')),
  furnishing TEXT NOT NULL DEFAULT 'unfurnished' CHECK (furnishing IN ('unfurnished', 'semi', 'full')),
  facing TEXT NOT NULL DEFAULT '' CHECK (facing IN ('', 'Utara', 'Timur Laut', 'Timur', 'Tenggara', 'Selatan', 'Barat Daya', 'Barat', 'Barat Laut')),
  facilities TEXT[] NOT NULL DEFAULT '{}',
  photos TEXT[] NOT NULL DEFAULT '{}',
  youtube_url TEXT DEFAULT '',
  isal_notes JSONB,
  staging_scenes JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Published', 'Terjual/Tersewa')),
  featured BOOLEAN NOT NULL DEFAULT false,
  views_count INTEGER NOT NULL DEFAULT 0,
  whatsapp_clicks INTEGER NOT NULL DEFAULT 0,
  meta_title TEXT DEFAULT '',
  meta_description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_listings_status ON public.listings (status);
CREATE INDEX IF NOT EXISTS idx_listings_type_city ON public.listings (listing_type, property_type, city);
CREATE INDEX IF NOT EXISTS idx_listings_featured ON public.listings (featured) WHERE status = 'Published';
CREATE INDEX IF NOT EXISTS idx_listings_created_at ON public.listings (created_at DESC);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_listings_updated_at ON public.listings;
CREATE TRIGGER trg_listings_updated_at
  BEFORE UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;

-- Public can ONLY read Published listings; Admin can read ALL listings
CREATE POLICY "Public reads published listings or admin reads all"
  ON public.listings
  FOR SELECT
  TO anon, authenticated
  USING (status = 'Published' OR public.is_admin());

-- Only Admin can insert/update/delete listings
CREATE POLICY "Admin inserts listings"
  ON public.listings
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admin updates listings"
  ON public.listings
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admin deletes listings"
  ON public.listings
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 3. Public Telemetry RPCs (safe view & WhatsApp click increments without write access)
-- (increment_listing_view versi lengkap ada di bagian 3b, setelah tabel listings dan fungsi is_admin tersedia)

CREATE OR REPLACE FUNCTION public.increment_whatsapp_click(p_slug TEXT)
RETURNS VOID AS $$
BEGIN
  UPDATE public.listings
  SET whatsapp_clicks = whatsapp_clicks + 1
  WHERE slug = p_slug AND status = 'Published';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.increment_whatsapp_click(TEXT) TO anon, authenticated;

-- 3b. Hitung kunjungan: unik per hari, tanpa bot dan admin
-- Hitung kunjungan listing dengan lebih jujur:
--  * satu pengunjung dihitung sekali per listing per hari (sidik satu arah dari IP + jenis browser, bukan IP mentah)
--  * bot yang mengaku bot (crawler, pratinjau link, alat otomatis) dan kunjungan admin tidak dihitung
--  * catatan sidik dihapus otomatis setelah 2 hari
-- Kalau IP pengunjung tidak terbaca, kunjungan tetap dihitung seperti biasa (tanpa dedupe).

-- Garam rahasia untuk sidik (dibuat sekali; tidak bisa dibaca lewat API publik)
CREATE TABLE IF NOT EXISTS public.app_private (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
ALTER TABLE public.app_private ENABLE ROW LEVEL SECURITY; -- tanpa policy = tertutup untuk publik
INSERT INTO public.app_private (key, value)
VALUES ('view_salt', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
ON CONFLICT (key) DO NOTHING;

-- Catatan sidik pengunjung per listing per hari
CREATE TABLE IF NOT EXISTS public.listing_view_log (
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  visitor_hash TEXT NOT NULL,
  day DATE NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Jakarta')::date),
  PRIMARY KEY (listing_id, visitor_hash, day)
);
ALTER TABLE public.listing_view_log ENABLE ROW LEVEL SECURITY; -- tanpa policy = hanya fungsi di bawah yang bisa menulis

CREATE OR REPLACE FUNCTION public.increment_listing_view(p_slug TEXT)
RETURNS VOID AS $$
DECLARE
  v_headers JSON;
  v_ip TEXT := '';
  v_ua TEXT := '';
  v_salt TEXT;
  v_hash TEXT;
  v_id UUID;
  v_rows INTEGER;
BEGIN
  -- Kunjungan admin tidak dihitung
  IF public.is_admin() THEN
    RETURN;
  END IF;

  BEGIN
    v_headers := COALESCE(NULLIF(current_setting('request.headers', true), ''), '{}')::json;
  EXCEPTION WHEN OTHERS THEN
    v_headers := '{}'::json;
  END;

  v_ua := lower(COALESCE(v_headers->>'user-agent', ''));
  -- Tanpa user agent, atau jelas-jelas bot / alat otomatis / pratinjau link: abaikan
  IF v_ua = '' OR v_ua ~ '(bot|crawl|spider|slurp|headless|lighthouse|pagespeed|gtmetrix|preview|facebookexternalhit|telegram|whatsapp/|curl|wget|python|axios|node-fetch|go-http|java/|okhttp|scrapy|monitor|uptime)' THEN
    RETURN;
  END IF;

  SELECT id INTO v_id FROM public.listings WHERE slug = p_slug AND status = 'Published';
  IF v_id IS NULL THEN
    RETURN;
  END IF;

  -- IP pengunjung: Cloudflare dulu, lalu elemen pertama X-Forwarded-For
  v_ip := trim(COALESCE(
    NULLIF(v_headers->>'cf-connecting-ip', ''),
    split_part(COALESCE(v_headers->>'x-forwarded-for', ''), ',', 1)
  ));

  IF v_ip <> '' THEN
    SELECT value INTO v_salt FROM public.app_private WHERE key = 'view_salt';
    v_hash := encode(sha256(convert_to(COALESCE(v_salt, '') || '|' || v_ip || '|' || v_ua, 'UTF8')), 'hex');

    INSERT INTO public.listing_view_log (listing_id, visitor_hash)
    VALUES (v_id, v_hash)
    ON CONFLICT DO NOTHING;
    GET DIAGNOSTICS v_rows = ROW_COUNT;

    -- Sudah tercatat hari ini: jangan tambah lagi
    IF v_rows = 0 THEN
      RETURN;
    END IF;

    -- Bersih-bersih sesekali: sidik lebih dari 2 hari tidak diperlukan
    IF random() < 0.02 THEN
      DELETE FROM public.listing_view_log
      WHERE day < ((now() AT TIME ZONE 'Asia/Jakarta')::date - 2);
    END IF;
  END IF;

  UPDATE public.listings SET views_count = views_count + 1 WHERE id = v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.increment_listing_view(TEXT) TO anon, authenticated;

-- 4. Site Settings Table (Singleton id = 1)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  site_name TEXT NOT NULL DEFAULT 'rumahisal.com',
  tagline TEXT NOT NULL DEFAULT 'Kurator Properti Pilihan di Indonesia',
  whatsapp_number TEXT NOT NULL DEFAULT '6285183236934',
  phone_number TEXT NOT NULL DEFAULT '+62 851 8323 6934',
  email TEXT NOT NULL DEFAULT 'rumahisal30@gmail.com',
  office_address TEXT NOT NULL DEFAULT 'Bandung Barat, Jawa Barat',
  instagram_url TEXT NOT NULL DEFAULT 'https://instagram.com/rumahisal.com',
  facebook_url TEXT NOT NULL DEFAULT 'https://facebook.com/rumahisal.com',
  youtube_url TEXT NOT NULL DEFAULT 'https://youtube.com/@rumahisal',
  tiktok_url TEXT NOT NULL DEFAULT 'https://tiktok.com/@rumahisal.com',
  logo_url TEXT NOT NULL DEFAULT '',
  about_text TEXT NOT NULL DEFAULT 'rumahisal.com membantu keluarga dan investor menemukan hunian serta aset komersial terkurasi di kota-kota utama Indonesia dengan proses transparan dari survei hingga serah terima.',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read site settings"
  ON public.site_settings
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admin updates site settings"
  ON public.site_settings
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admin inserts site settings"
  ON public.site_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

INSERT INTO public.site_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 4b. Calon pembeli (formulir "Kabari aku")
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

-- 5. Storage Bucket for Property Images (Public read, Admin write, max 5MB)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'property-images',
  'property-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

CREATE POLICY "Public can view property images"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'property-images');

CREATE POLICY "Admin can upload property images"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'property-images' AND public.is_admin());

CREATE POLICY "Admin can update property images"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'property-images' AND public.is_admin());

CREATE POLICY "Admin can delete property images"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'property-images' AND public.is_admin());
