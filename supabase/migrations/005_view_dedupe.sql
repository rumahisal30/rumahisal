-- Jalankan SEKALI di Supabase SQL Editor (database yang sudah berjalan). Aman dijalankan ulang.
-- Project baru tidak perlu: sudah ada di schema.sql.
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
