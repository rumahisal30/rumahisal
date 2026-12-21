import { useEffect, useState } from 'react';
import { VirtualStaging } from '../components/VirtualStaging';
import { IsalLightboxPhoto, IsalNotesCard, IsalPhoto } from '../components/IsalHotspots';
import { Link, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  Printer,
  Share2,
  X,
} from 'lucide-react';
import { KprCalculator } from '../components/KprCalculator';
import { PropertyCard } from '../components/PropertyCard';
import { PropertyMap } from '../components/PropertyMap';
import { useApp } from '../context/AppContext';
import {
  fetchListingBySlug,
  fetchSimilarListings,
  trackListingView,
  trackWhatsAppClick,
} from '../services/propertyService';
import { Listing } from '../types/property';
import {
  extractYouTubeEmbedUrl,
  formatFacing,
  formatFurnishing,
  formatIDRCompact,
  formatIDRFull,
  normalizeWhatsAppNumber,
} from '../utils/formatters';
import { applySeoMetadata } from '../utils/seo';

export function ListingDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { t, lang, isFavorite, toggleFavorite, siteSettings } = useApp();

  const [listing, setListing] = useState<Listing | null>(null);
  const [similar, setSimilar] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    if (!slug) return;
    let active = true;
    let viewTimer: ReturnType<typeof setTimeout> | undefined;
    setLoading(true);
    setActivePhotoIndex(0);

    fetchListingBySlug(slug)
      .then(async (found) => {
        if (!active) return;
        setListing(found);
        if (found) {
          // Dihitung sebagai kunjungan hanya kalau pengunjung bertahan 3 detik dan tab-nya terlihat
          viewTimer = setTimeout(() => {
            if (active && document.visibilityState === 'visible') void trackListingView(found.slug);
          }, 3000);
          const related = await fetchSimilarListings(found);
          if (active) setSimilar(related);
        }
      })
      .catch(() => {
        if (active) setListing(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (viewTimer) clearTimeout(viewTimer);
    };
  }, [slug]);

  useEffect(() => {
    if (!listing) return;
    const title = listing.meta_title || `${listing.title} — ${siteSettings.site_name}`;
    const description =
      listing.meta_description ||
      `${listing.listing_type} ${listing.property_type} di ${listing.city}. ${formatIDRCompact(
        listing.price,
        listing.rent_period
      )}.`;

    applySeoMetadata({
      title,
      description,
      image: listing.photos?.[0],
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'RealEstateListing',
        name: listing.title,
        description,
        url: window.location.href,
        image: listing.photos || [],
        offers: {
          '@type': 'Offer',
          price: listing.price,
          priceCurrency: 'IDR',
          availability:
            listing.status === 'Terjual/Tersewa'
              ? 'https://schema.org/SoldOut'
              : 'https://schema.org/InStock',
        },
      },
    });
  }, [listing, siteSettings.site_name]);

  // Keyboard navigation in lightbox
  useEffect(() => {
    if (!lightboxOpen || !listing?.photos?.length) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') {
        setActivePhotoIndex((prev) => (prev + 1) % listing.photos.length);
      }
      if (e.key === 'ArrowLeft') {
        setActivePhotoIndex(
          (prev) => (prev - 1 + listing.photos.length) % listing.photos.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, listing]);

  // QR code for the print flyer (links to this listing page)
  useEffect(() => {
    if (!listing || typeof window === 'undefined') return;
    let active = true;
    const pageUrl = `${window.location.origin}${window.location.pathname}`;
    QRCode.toDataURL(pageUrl, { width: 320, margin: 1, errorCorrectionLevel: 'M' })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [listing]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="h-8 w-48 bg-slate-200 rounded animate-pulse" />
        <div className="h-[360px] bg-slate-200 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-forest">
          {lang === 'id' ? 'Properti tidak ditemukan' : 'Property not found'}
        </h1>
        <p className="text-sm text-slate-600">
          {lang === 'id'
            ? 'Listing mungkin sudah tidak tersedia atau telah dihapus.'
            : 'This listing may no longer be available.'}
        </p>
        <Link
          to="/properti"
          className="inline-flex items-center justify-center min-h-[44px] px-5 bg-clay text-white text-sm font-semibold rounded-lg"
        >
          {t.detail.backToListings}
        </Link>
      </div>
    );
  }

  const photos = listing.photos?.length
    ? listing.photos
    : ['/src/assets/images/hero_jakarta_residence_1795589226743.jpg'];
  const saved = isFavorite(listing.id);

  // Print flyer: first photo is the hero on page 1; the rest go 6 per page.
  const PHOTOS_PER_PAGE = 6;
  const galleryPages: string[][] = [];
  for (let i = 1; i < photos.length; i += PHOTOS_PER_PAGE) {
    galleryPages.push(photos.slice(i, i + PHOTOS_PER_PAGE));
  }
  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  const whatsappMessage =
    lang === 'id'
      ? `Halo, saya tertarik dengan properti "${listing.title}" (${currentUrl}). Apakah masih tersedia?`
      : `Hello, I am interested in "${listing.title}" (${currentUrl}). Is it still available?`;

  const whatsappUrl = `https://wa.me/${normalizeWhatsAppNumber(
    siteSettings.whatsapp_number
  )}?text=${encodeURIComponent(whatsappMessage)}`;

  const phoneHref = `tel:${siteSettings.phone_number.replace(/\s+/g, '')}`;
  const youtubeEmbed = extractYouTubeEmbedUrl(listing.youtube_url);
  const stagingScenes = (listing.staging_scenes ?? []).filter((s) => s.items?.length > 0);

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: listing.title,
          url: currentUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2500);
    } catch {
      // ignore
    }
  };

  const handlePrint = async () => {
    if (typeof window === 'undefined') return;
    // Wait (max 6s) until all flyer photos are loaded so none is blank in the print.
    const imgs = Array.from(
      document.querySelectorAll<HTMLImageElement>('.print-flyer img')
    );
    await Promise.race([
      Promise.all(
        imgs.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise<void>((resolve) => {
                img.addEventListener('load', () => resolve(), { once: true });
                img.addEventListener('error', () => resolve(), { once: true });
              })
        )
      ),
      new Promise<void>((resolve) => setTimeout(resolve, 6000)),
    ]);
    window.print();
  };

  const shareWhatsAppText =
    lang === 'id'
      ? `${listing.title} - ${formatIDRCompact(listing.price, listing.rent_period)}\n${currentUrl}`
      : `${listing.title} - ${formatIDRCompact(listing.price, listing.rent_period)}\n${currentUrl}`;
  const shareWhatsAppUrl = `https://wa.me/?text=${encodeURIComponent(shareWhatsAppText)}`;

  const specs = [
    { label: t.detail.landArea, value: listing.land_area > 0 ? `${listing.land_area} m²` : '-' },
    {
      label: t.detail.buildingArea,
      value: listing.building_area > 0 ? `${listing.building_area} m²` : '-',
    },
    { label: t.detail.bedrooms, value: listing.bedrooms > 0 ? `${listing.bedrooms}` : '-' },
    { label: t.detail.bathrooms, value: listing.bathrooms > 0 ? `${listing.bathrooms}` : '-' },
    { label: t.detail.floors, value: listing.floors > 0 ? `${listing.floors}` : '-' },
    { label: t.detail.carport, value: listing.carport > 0 ? `${listing.carport}` : '-' },
    { label: t.detail.certificate, value: listing.certificate },
    { label: t.detail.furnishing, value: formatFurnishing(listing.furnishing, lang) },
    // Arah hadap hanya tampil kalau admin mengisinya
    ...(listing.facing ? [{ label: t.detail.facing, value: formatFacing(listing.facing, lang) }] : []),
  ];

  return (
    <>
    <div className="screen-only bg-slate-50 pb-24 lg:pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Top Breadcrumb & Actions */}
        <div className="no-print flex items-center justify-between gap-4 mb-5">
          <Link
            to="/properti"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-forest min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.detail.backToListings}</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleFavorite(listing.id)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:border-slate-300"
            >
              <Heart className={`w-4 h-4 ${saved ? 'fill-clay text-clay' : ''}`} />
              <span>{saved ? t.detail.saved : t.detail.save}</span>
            </button>
          </div>
        </div>

        {/* Photo Gallery */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 mb-8">
          <div className="lg:col-span-8">
            <IsalPhoto
              key={activePhotoIndex}
              src={photos[activePhotoIndex]}
              alt={`${listing.title} - foto ${activePhotoIndex + 1}`}
              index={activePhotoIndex}
              total={photos.length}
              notes={listing.isal_notes}
              onExpand={() => setLightboxOpen(true)}
            />
          </div>

          {photos.length > 1 && (
            <div className="lg:col-span-4 grid grid-cols-4 lg:grid-cols-2 gap-2.5 content-start">
              {photos.slice(0, 6).map((photoUrl, idx) => (
                <button
                  key={`${photoUrl}-${idx}`}
                  type="button"
                  onClick={() => {
                    setActivePhotoIndex(idx);
                    if (idx >= 5) setLightboxOpen(true);
                  }}
                  className={`relative aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                    activePhotoIndex === idx
                      ? 'border-clay'
                      : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  <img
                    src={photoUrl}
                    alt={`${listing.title} thumbnail ${idx + 1}`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  {idx === 5 && photos.length > 6 && (
                    <div className="absolute inset-0 bg-black/60 text-white flex items-center justify-center text-sm font-bold">
                      +{photos.length - 6}
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {listing.isal_notes && <IsalNotesCard notes={listing.isal_notes} />}
        {stagingScenes.length > 0 && (
          <VirtualStaging key={listing.id} scenes={stagingScenes} title={listing.title} />
        )}
        <div className="mb-8 flex flex-wrap gap-3">
          <Link to={`/survey?rumah=${encodeURIComponent(listing.slug)}`} className="inline-flex items-center min-h-[46px] px-5 bg-clay hover:bg-clay-dark text-white text-sm font-bold rounded-full">
            Survey rumah ini bareng Isal
          </Link>
          <Link to={`/bandingkan?s=${encodeURIComponent(listing.slug)}`} className="inline-flex items-center min-h-[46px] px-5 border border-forest/30 text-forest text-sm font-semibold rounded-full hover:bg-forest/5">
            Bandingkan dengan rumah lain
          </Link>
        </div>

        {/* Main 2-column Detail Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Content */}
          <div className="lg:col-span-8 space-y-8">
            {/* Title & Summary */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                  <span className="text-clay">{listing.listing_type}</span>
                  <span aria-hidden="true">·</span>
                  <span>{listing.property_type}</span>
                  <span aria-hidden="true">·</span>
                  <span>{listing.certificate}</span>
                  <span aria-hidden="true">·</span>
                  <span>{listing.city}</span>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:border-slate-300"
            >
              {copiedShare ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>{t.detail.linkCopied}</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" />
                  <span>{t.detail.share}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              aria-label={lang === 'id' ? 'Cetak halaman' : 'Print page'}
              title={lang === 'id' ? 'Cetak / simpan PDF' : 'Print / save as PDF'}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:border-slate-300"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">{lang === 'id' ? 'Cetak' : 'Print'}</span>
            </button>
            <a
              href={shareWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-green-700 hover:border-green-300"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Share WhatsApp</span>
            </a>
                </div>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-forest leading-snug">
                {listing.title}
              </h1>

              <div className="flex items-start gap-2 text-sm text-slate-600">
                <MapPin className="w-4 h-4 text-clay shrink-0 mt-0.5" />
                <span>
                  {listing.address || `${listing.district}, ${listing.city}, ${listing.province}`}
                </span>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-baseline gap-3">
                <span className="text-2xl sm:text-3xl font-extrabold text-forest font-mono-num">
                  {formatIDRCompact(listing.price, listing.rent_period)}
                </span>
                <span className="text-xs text-slate-500 font-mono-num">
                  ({formatIDRFull(listing.price)}
                  {listing.rent_period ? ` ${listing.rent_period}` : ''})
                </span>
              </div>
            </div>

            {/* Specs */}
            <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
              <h2 className="text-lg font-bold text-forest mb-4">{t.detail.specs}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {specs.map((spec) => (
                  <div key={spec.label} className="py-2 border-b border-slate-100">
                    <div className="text-xs text-slate-500">{spec.label}</div>
                    <div className="text-sm font-bold text-forest font-mono-num mt-0.5">
                      {spec.value}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Description */}
            <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
              <h2 className="text-lg font-bold text-forest">{t.detail.description}</h2>
              <div className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {listing.description}
              </div>
            </section>

            {/* Facilities */}
            {listing.facilities?.length > 0 && (
              <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                <h2 className="text-lg font-bold text-forest">{t.detail.facilities}</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {listing.facilities.map((fac) => (
                    <div
                      key={fac}
                      className="flex items-center gap-2 text-sm text-slate-700"
                    >
                      <Check className="w-4 h-4 text-clay shrink-0" />
                      <span>{fac}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Video Tour */}
            {youtubeEmbed && (
              <section className="no-print bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                <h2 className="text-lg font-bold text-forest">{t.detail.videoTour}</h2>
                <div className="aspect-video rounded-xl overflow-hidden bg-slate-900">
                  <iframe
                    src={youtubeEmbed}
                    title={listing.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full"
                  />
                </div>
              </section>
            )}

            {/* Map Location */}
            {typeof listing.latitude === 'number' && typeof listing.longitude === 'number' && (
              <section className="no-print bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-lg font-bold text-forest">{t.detail.locationMap}</h2>
                  <span className="text-xs text-slate-500">
                    {listing.district ? `${listing.district}, ` : ''}
                    {listing.city}
                  </span>
                </div>
                <PropertyMap listings={[listing]} heightClass="h-[320px]" zoom={15} />
              </section>
            )}

            {/* Simulasi KPR Calculator (for Dijual) */}
            {listing.listing_type === 'Dijual' && (
              <div className="no-print">
                <KprCalculator defaultPrice={listing.price} />
              </div>
            )}
          </div>

          {/* Right Sticky Contact Sidebar (Desktop) */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-24 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <div className="text-xs text-slate-500 font-medium">
                  {siteSettings.site_name}
                </div>
                <div className="text-2xl font-extrabold text-forest font-mono-num mt-1">
                  {formatIDRCompact(listing.price, listing.rent_period)}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {listing.district ? `${listing.district}, ` : ''}
                  {listing.city}
                </p>
              </div>

              <div className="pt-2 space-y-2.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => void trackWhatsAppClick(listing.slug)}
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 bg-clay hover:bg-clay-dark text-white text-sm font-bold rounded-xl transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t.detail.chatWhatsApp}</span>
                </a>
                <a
                  href={phoneHref}
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 bg-forest hover:bg-[#163020] text-white text-sm font-semibold rounded-xl transition-colors"
                >
                  <Phone className="w-4 h-4" />
                  <span>{t.detail.callPhone}</span>
                </a>
              </div>

              <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                {siteSettings.office_address}
              </p>
            </div>
          </aside>
        </div>

        {/* Similar Properties */}
        {similar.length > 0 && (
          <section className="no-print mt-14 pt-10 border-t border-slate-200">
            <h2 className="text-2xl font-bold text-forest mb-6">
              {t.detail.similarProperties}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {similar.map((item) => (
                <PropertyCard key={item.id} listing={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Sticky Bottom CTA Bar (<= 15% viewport height) */}
      <div className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 flex items-center gap-2.5">
        <a
          href={phoneHref}
          aria-label={t.detail.callPhone}
          className="min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 bg-forest text-white text-xs font-semibold rounded-xl shrink-0"
        >
          <Phone className="w-4 h-4" />
          <span>{lang === 'id' ? 'Telepon' : 'Call'}</span>
        </a>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => void trackWhatsAppClick(listing.slug)}
          className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 bg-clay text-white text-sm font-bold rounded-xl"
        >
          <MessageCircle className="w-4 h-4" />
          <span>{t.detail.chatWhatsApp}</span>
        </a>
      </div>

      {/* Photo Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="no-print fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex items-center justify-between text-white">
            <span className="text-sm font-mono-num">
              {activePhotoIndex + 1} / {photos.length}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Tutup galeri"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative flex-1 flex items-center justify-center my-4">
            <IsalLightboxPhoto
              key={activePhotoIndex}
              src={photos[activePhotoIndex]}
              alt={`${listing.title} - ${activePhotoIndex + 1}`}
              index={activePhotoIndex}
              notes={listing.isal_notes}
            />

            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActivePhotoIndex(
                      (prev) => (prev - 1 + photos.length) % photos.length
                    )
                  }
                  aria-label="Foto sebelumnya"
                  className="absolute left-2 sm:left-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActivePhotoIndex((prev) => (prev + 1) % photos.length)
                  }
                  aria-label="Foto berikutnya"
                  className="absolute right-2 sm:right-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
          </div>

          {photos.length > 1 && (
            <div className="flex items-center justify-center gap-2 overflow-x-auto pb-2">
              {photos.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setActivePhotoIndex(idx)}
                  className={`w-16 h-12 rounded-md overflow-hidden border-2 shrink-0 ${
                    idx === activePhotoIndex ? 'border-clay' : 'border-transparent opacity-60'
                  }`}
                >
                  <img
                    src={url}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
    {/* ===================== PRINT FLYER (only visible when printing) ===================== */}
    <div className="print-flyer print-only">
      {/* Page 1: flyer */}
      <div className="flyer-page">
        <div className="flex items-center justify-between bg-forest text-white px-5 py-3">
          <div className="text-xl font-extrabold tracking-tight">{siteSettings.site_name}</div>
          <div className="text-xs font-semibold uppercase tracking-wider bg-clay px-3 py-1 rounded">
            {listing.listing_type} · {listing.property_type}
          </div>
        </div>

        <img
          src={photos[0]}
          alt={listing.title}
          loading="eager"
          referrerPolicy="no-referrer"
          className="w-full h-[95mm] object-cover"
        />

        <div className="px-5 pt-4 space-y-2">
          <h1 className="text-2xl font-extrabold text-forest leading-tight">{listing.title}</h1>
          <div className="text-sm text-slate-700">
            {listing.address || `${listing.district}, ${listing.city}, ${listing.province}`}
          </div>
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-clay">
              {formatIDRCompact(listing.price, listing.rent_period)}
            </span>
            <span className="text-xs text-slate-500">
              ({formatIDRFull(listing.price)}
              {listing.rent_period ? ` ${listing.rent_period}` : ''})
            </span>
          </div>
        </div>

        <div className="px-5 pt-3">
          <div className="grid grid-cols-4 gap-2">
            {specs.map((spec) => (
              <div key={spec.label} className="border border-slate-300 rounded px-2 py-1.5">
                <div className="text-[10px] text-slate-500">{spec.label}</div>
                <div className="text-sm font-bold text-forest">{spec.value}</div>
              </div>
            ))}
          </div>
        </div>

        {listing.description && (
          <div className="px-5 pt-3">
            <div className="text-sm font-bold text-forest mb-1">{t.detail.description}</div>
            <div className="text-[12px] text-slate-800 leading-snug whitespace-pre-line">
              {listing.description}
            </div>
          </div>
        )}

        {listing.facilities?.length > 0 && (
          <div className="px-5 pt-3">
            <div className="text-sm font-bold text-forest mb-1">{t.detail.facilities}</div>
            <div className="flex flex-wrap gap-1.5">
              {listing.facilities.map((fac) => (
                <span
                  key={fac}
                  className="text-[11px] border border-slate-300 rounded-full px-2.5 py-0.5 text-slate-800"
                >
                  {fac}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mx-5 mt-4 bg-forest text-white rounded-lg px-4 py-3 flex items-center gap-4">
          {qrDataUrl && (
            <div className="shrink-0 text-center">
              <img src={qrDataUrl} alt="QR" className="w-[28mm] h-[28mm] bg-white p-1 rounded" />
              <div className="text-[9px] mt-1 opacity-90">
                {lang === 'id' ? 'Scan untuk lihat listing' : 'Scan to view listing'}
              </div>
            </div>
          )}
          <div className="flex-1">
            <div className="text-xs opacity-80">
              {lang === 'id' ? 'Hubungi kami untuk survei & info harga' : 'Contact us for viewing & pricing'}
            </div>
            <div className="text-lg font-extrabold">WhatsApp {siteSettings.phone_number}</div>
            <div className="text-[11px] leading-snug mt-1">
              <div>{siteSettings.email}</div>
              <div>{siteSettings.office_address}</div>
              <div className="break-all opacity-80">{currentUrl}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Page 2+: remaining photos, 6 per page (2 columns x 3 rows) */}
      {galleryPages.map((pagePhotos, pageIdx) => (
        <div key={`flyer-gallery-${pageIdx}`} className="flyer-page">
          <div className="flex items-center justify-between bg-forest text-white px-5 py-2">
            <div className="text-sm font-bold">{siteSettings.site_name}</div>
            <div className="text-[11px] opacity-90">
              {lang === 'id' ? 'Galeri Foto' : 'Photo Gallery'} · {pageIdx + 1}/{galleryPages.length}
            </div>
          </div>
          <div className="px-5 pt-3 grid grid-cols-2 gap-2">
            {pagePhotos.map((photoUrl, idx) => (
              <img
                key={`flyer-${photoUrl}-${pageIdx}-${idx}`}
                src={photoUrl}
                alt={`${listing.title} - foto ${pageIdx * PHOTOS_PER_PAGE + idx + 2}`}
                loading="eager"
                referrerPolicy="no-referrer"
                className="flyer-photo w-full h-[78mm] object-cover rounded"
              />
            ))}
          </div>
          <div className="px-5 pt-2 text-[10px] text-slate-600">
            {listing.title} · {siteSettings.phone_number} · {currentUrl}
          </div>
        </div>
      ))}
    </div>
    </>
  );
}

