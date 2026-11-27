import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface SitemapListing {
  slug: string;
  title: string;
  description?: string;
  listing_type: string;
  property_type: string;
  city: string;
  price: number;
  photos?: string[];
  meta_title?: string;
  meta_description?: string;
  updated_at?: string;
}

const FALLBACK_LISTINGS: SitemapListing[] = [
  {
    slug: 'rumah-tropis-modern-kemang-jakarta-selatan',
    title: 'Rumah Tropis Modern dengan Kolam Renang di Kemang Timur',
    listing_type: 'Dijual',
    property_type: 'Rumah',
    city: 'Jakarta Selatan',
    price: 12500000000,
    photos: ['/src/assets/images/hero_jakarta_residence_1795589226743.jpg'],
    meta_title: 'Rumah Tropis Modern Dijual di Kemang Jakarta Selatan | rumahisal.com',
    meta_description:
      'Rumah tropis modern LT 420m² LB 380m² dengan kolam renang pribadi dan SHM di Kemang Timur, Jakarta Selatan.',
  },
  {
    slug: 'rumah-minimalis-view-pegunungan-dago-bandung',
    title: 'Rumah Minimalis View Lembah Hijau di Dago Pakar Bandung',
    listing_type: 'Dijual',
    property_type: 'Rumah',
    city: 'Bandung',
    price: 4650000000,
    photos: ['/src/assets/images/prop_house_bandung_1795589228718.jpg'],
    meta_title: 'Rumah Minimalis Dijual di Dago Pakar Bandung | rumahisal.com',
    meta_description:
      'Rumah minimalis modern 2 lantai LT 260m² di Dago Pakar Bandung dengan view pegunungan dan SHM.',
  },
  {
    slug: 'apartemen-skyline-3-kamar-scbd-jakarta-selatan',
    title: 'Apartemen 3 Kamar Full Furnished Lantai Tinggi di Senopati SCBD',
    listing_type: 'Disewa',
    property_type: 'Apartemen',
    city: 'Jakarta Selatan',
    price: 38000000,
    photos: ['/src/assets/images/prop_apartment_jaksel_1795589228528.jpg'],
    meta_title: 'Sewa Apartemen Full Furnished di SCBD Jakarta Selatan | rumahisal.com',
    meta_description:
      'Apartemen 3 KT luas 148m² full furnished di kawasan Senopati SCBD Jakarta Selatan, siap huni.',
  },
  {
    slug: 'villa-tropis-kolam-renang-berawa-canggu-bali',
    title: 'Villa Kayu Jati Tropis dengan Kolam Renang di Berawa Canggu',
    listing_type: 'Disewa',
    property_type: 'Villa',
    city: 'Badung',
    price: 495000000,
    photos: ['/src/assets/images/prop_villa_bali_1795589229306.jpg'],
    meta_title: 'Villa Disewa Tahunan di Berawa Canggu Bali | rumahisal.com',
    meta_description:
      'Sewa tahunan villa 3 kamar tidur dengan kolam renang pribadi di Berawa, Canggu, Bali.',
  },
  {
    slug: 'ruko-3-lantai-boulevard-bsd-city-tangerang-selatan',
    title: 'Ruko 3 Lantai Boulevard Utama Koridor Komersial BSD City',
    listing_type: 'Dijual',
    property_type: 'Ruko',
    city: 'Tangerang Selatan',
    price: 5800000000,
    photos: ['/src/assets/images/prop_ruko_commercial_1795589230391.jpg'],
  },
  {
    slug: 'kost-eksklusif-18-kamar-dekat-ugm-sleman-yogyakarta',
    title: 'Kost Eksklusif Produktif 18 Kamar Full Terisi Dekat Kampus UGM',
    listing_type: 'Dijual',
    property_type: 'Kost',
    city: 'Yogyakarta',
    price: 6200000000,
    photos: ['/src/assets/images/prop_kost_yogyakarta_1795589230483.jpg'],
  },
  {
    slug: 'tanah-kavling-siap-bangun-citraland-surabaya-barat',
    title: 'Tanah Kavling Sudut Siap Bangun di Klaster Utama CitraLand Surabaya',
    listing_type: 'Dijual',
    property_type: 'Tanah',
    city: 'Surabaya',
    price: 3900000000,
    photos: ['/src/assets/images/hero_jakarta_residence_1795589226743.jpg'],
  },
  {
    slug: 'rumah-sewa-tahunan-keluarga-bintaro-jaya-tangerang-selatan',
    title: 'Rumah Asri 3 Kamar Tidur Dekat Stasiun Jurangmangu Bintaro',
    listing_type: 'Disewa',
    property_type: 'Rumah',
    city: 'Tangerang Selatan',
    price: 115000000,
    photos: ['/src/assets/images/prop_house_bandung_1795589228718.jpg'],
  },
];

function slugifyCity(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function fetchPublishedFromSupabase(): Promise<SitemapListing[]> {
  const url = (process.env.VITE_SUPABASE_URL || '').trim();
  const key = (process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (!url || !key || url.includes('your-project-id')) {
    return FALLBACK_LISTINGS;
  }

  try {
    const endpoint = `${url.replace(/\/$/, '')}/rest/v1/listings?select=slug,title,description,listing_type,property_type,city,price,photos,meta_title,meta_description,updated_at&status=eq.Published`;
    const resp = await fetch(endpoint, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
    });
    if (!resp.ok) return FALLBACK_LISTINGS;
    const rows = (await resp.json()) as SitemapListing[];
    return Array.isArray(rows) && rows.length > 0 ? rows : FALLBACK_LISTINGS;
  } catch {
    return FALLBACK_LISTINGS;
  }
}

function getBaseUrl(req: Request): string {
  if (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL') {
    return process.env.APP_URL.replace(/\/$/, '');
  }
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.get('host') || 'localhost:3000';
  return `${proto}://${host}`;
}

function injectMetaTags(
  html: string,
  meta: { title: string; description: string; image?: string; url: string }
): string {
  const safeTitle = escapeHtmlAttr(meta.title);
  const safeDesc = escapeHtmlAttr(meta.description);
  const safeUrl = escapeHtmlAttr(meta.url);
  const safeImg = escapeHtmlAttr(
    meta.image || '/og-default.png'
  );

  let out = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  out = out.replace(
    /<meta\s+name="description"[^>]*>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  out = out.replace(
    /<meta\s+property="og:title"[^>]*>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  out = out.replace(
    /<meta\s+property="og:description"[^>]*>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:title"[^>]*>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:description"[^>]*>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );

  const extraTags = `<meta property="og:url" content="${safeUrl}" />\n    <meta property="og:image" content="${safeImg}" />\n    <link rel="canonical" href="${safeUrl}" />`;
  return out.replace('</head>', `    ${extraTags}\n  </head>`);
}

async function resolveRouteMeta(
  pathname: string,
  baseUrl: string
): Promise<{ title: string; description: string; image?: string; url: string }> {
  const fullUrl = `${baseUrl}${pathname}`;
  const defaultMeta = {
    title: 'rumahisal.com — Jual Beli & Sewa Properti Pilihan di Indonesia',
    description:
      'Jelajahi rumah, apartemen, villa, ruko, kost, dan tanah pilihan dijual maupun disewa di Bandung Barat, Cimahi, Bandung, dan sekitarnya.',
    image: `${baseUrl}/og-default.png`,
    url: fullUrl,
  };

  const propMatch = pathname.match(/^\/properti\/([^/]+)$/);
  if (propMatch) {
    const slug = decodeURIComponent(propMatch[1]);
    const listings = await fetchPublishedFromSupabase();
    const item = listings.find((l) => l.slug === slug);
    if (item) {
      const firstPhoto = item.photos?.[0];
      const imgUrl = firstPhoto
        ? firstPhoto.startsWith('http')
          ? firstPhoto
          : `${baseUrl}${firstPhoto}`
        : defaultMeta.image;
      return {
        title: item.meta_title || `${item.title} — rumahisal.com`,
        description:
          item.meta_description ||
          `${item.listing_type} ${item.property_type} di ${item.city}. Lihat foto, spesifikasi lengkap, dan lokasi peta di rumahisal.com.`,
        image: imgUrl,
        url: fullUrl,
      };
    }
  }

  const seoAreaMatch = pathname.match(/^\/(dijual|disewa)(?:\/([^/]+))?(?:\/([^/]+))?$/i);
  if (seoAreaMatch) {
    const lt = seoAreaMatch[1].toLowerCase() === 'dijual' ? 'Dijual' : 'Disewa';
    const pt = seoAreaMatch[2]
      ? seoAreaMatch[2].charAt(0).toUpperCase() + seoAreaMatch[2].slice(1)
      : 'Properti';
    const city = seoAreaMatch[3]
      ? seoAreaMatch[3]
          .split('-')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ')
      : '';
    const title = city
      ? `${pt} ${lt} di ${city} — rumahisal.com`
      : `${pt} ${lt} di Indonesia — rumahisal.com`;
    return {
      title,
      description: `Temukan daftar ${pt.toLowerCase()} ${lt.toLowerCase()}${
        city ? ` di ${city}` : ''
      } terverifikasi lengkap dengan harga, foto, dan peta lokasi.`,
      image: defaultMeta.image,
      url: fullUrl,
    };
  }

  return defaultMeta;
}

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT) || 3000;

  // Dynamic XML Sitemap
  app.get('/sitemap.xml', async (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    const listings = await fetchPublishedFromSupabase();

    const urls = new Set<string>([
      `${baseUrl}/`,
      `${baseUrl}/properti`,
      `${baseUrl}/dijual`,
      `${baseUrl}/disewa`,
      `${baseUrl}/privasi`,
      `${baseUrl}/dijual/rumah/bandung`,
      `${baseUrl}/disewa/apartemen/jakarta-selatan`,
      `${baseUrl}/dijual/rumah/jakarta-selatan`,
      `${baseUrl}/disewa/villa/badung`,
      `${baseUrl}/dijual/ruko/tangerang-selatan`,
      `${baseUrl}/dijual/kost/yogyakarta`,
    ]);

    const listingEntries: Array<{ loc: string; lastmod?: string }> = [];

    for (const item of listings) {
      const ltSlug = item.listing_type.toLowerCase();
      const ptSlug = item.property_type.toLowerCase();
      const citySlug = slugifyCity(item.city);
      urls.add(`${baseUrl}/${ltSlug}/${ptSlug}`);
      if (citySlug) {
        urls.add(`${baseUrl}/${ltSlug}/${ptSlug}/${citySlug}`);
      }
      listingEntries.push({
        loc: `${baseUrl}/properti/${encodeURIComponent(item.slug)}`,
        lastmod: item.updated_at ? item.updated_at.slice(0, 10) : undefined,
      });
    }

    const staticXml = Array.from(urls)
      .map((loc) => `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <changefreq>daily</changefreq>\n  </url>`)
      .join('\n');

    const listingXml = listingEntries
      .map(
        (entry) =>
          `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>${
            entry.lastmod ? `\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : ''
          }\n    <changefreq>weekly</changefreq>\n  </url>`
      )
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${staticXml}\n${listingXml}\n</urlset>`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.status(200).send(xml);
  });

  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res
      .status(200)
      .send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req: Request, res: Response) => {
      try {
        const url = req.originalUrl;
        const templatePath = path.resolve(__dirname, 'index.html');
        let template = fs.readFileSync(templatePath, 'utf-8');
        template = await vite.transformIndexHtml(url, template);

        const pathname = url.split('?')[0];
        const meta = await resolveRouteMeta(pathname, getBaseUrl(req));
        const html = injectMetaTags(template, meta);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        res.status(500).end(err instanceof Error ? err.message : 'Server error');
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));

    app.use('*', async (req: Request, res: Response) => {
      try {
        const indexPath = path.resolve(distDir, 'index.html');
        const template = fs.readFileSync(indexPath, 'utf-8');
        const pathname = req.originalUrl.split('?')[0];
        const meta = await resolveRouteMeta(pathname, getBaseUrl(req));
        const html = injectMetaTags(template, meta);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        res.status(500).end(err instanceof Error ? err.message : 'Server error');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`rumahisal.com server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
