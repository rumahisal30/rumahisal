import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, MessageCircle, Search } from 'lucide-react';
import { PropertyCard } from '../components/PropertyCard';
import { useApp } from '../context/AppContext';
import { fetchPublishedListings, trackWhatsAppClick } from '../services/propertyService';
import { Listing, ListingType, PROPERTY_TYPES, PropertyType } from '../types/property';
import { BRAND } from '../data/brand';
import { LeadForm } from '../components/LeadForm';
import { formatIDRCompact, normalizeWhatsAppNumber } from '../utils/formatters';
import { applySeoMetadata } from '../utils/seo';

const PRICE_RANGES = [
  { id: '', labelId: 'Semua Harga', labelEn: 'All Prices', min: '', max: '' },
  { id: 'under-2b', labelId: '< Rp 2 Miliar', labelEn: '< IDR 2B', min: '', max: '2000000000' },
  {
    id: '2b-5b',
    labelId: 'Rp 2 M – 5 M',
    labelEn: 'IDR 2B – 5B',
    min: '2000000000',
    max: '5000000000',
  },
  {
    id: '5b-10b',
    labelId: 'Rp 5 M – 10 M',
    labelEn: 'IDR 5B – 10B',
    min: '5000000000',
    max: '10000000000',
  },
  { id: 'above-10b', labelId: '> Rp 10 Miliar', labelEn: '> IDR 10B', min: '10000000000', max: '' },
];

export function HomePage() {
  const { t, lang, siteSettings } = useApp();
  const navigate = useNavigate();

  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [photoOk, setPhotoOk] = useState(true);

  // Hero search state
  const [listingType, setListingType] = useState<ListingType>('Dijual');
  const [propertyType, setPropertyType] = useState<PropertyType | ''>('');
  const [locationQuery, setLocationQuery] = useState('');
  const [priceRangeId, setPriceRangeId] = useState('');

  useEffect(() => {
    applySeoMetadata({
      title: `${siteSettings.site_name} — ${siteSettings.tagline}`,
      description:
        'Temukan rumah, apartemen, villa, ruko, kost, dan tanah pilihan dijual maupun disewa di seluruh Indonesia.',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'RealEstateAgent',
        name: siteSettings.site_name,
        description: siteSettings.about_text,
        telephone: siteSettings.phone_number,
        email: siteSettings.email,
        address: {
          '@type': 'PostalAddress',
          streetAddress: siteSettings.office_address,
          addressCountry: 'ID',
        },
      },
    });
  }, [siteSettings]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublishedListings()
      .then((data) => {
        if (active) setListings(data);
      })
      .catch(() => {
        if (active) setListings([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Rumah yang disorot minggu ini: prioritas yang punya Catatan Isal dan ditandai unggulan
  const spotlight =
    listings.find((l) => l.featured && l.isal_notes) ??
    listings.find((l) => l.isal_notes) ??
    listings.find((l) => l.featured) ??
    listings[0];
  const latestListings = listings.slice(0, 6);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set('status', listingType);
    if (propertyType) params.set('tipe', propertyType);
    if (locationQuery.trim()) params.set('lokasi', locationQuery.trim());
    const chosenRange = PRICE_RANGES.find((r) => r.id === priceRangeId);
    if (chosenRange?.min) params.set('hargaMin', chosenRange.min);
    if (chosenRange?.max) params.set('hargaMax', chosenRange.max);
    navigate(`/properti?${params.toString()}`);
  };

  const whatsappHref = `https://wa.me/${normalizeWhatsAppNumber(
    siteSettings.whatsapp_number
  )}?text=${encodeURIComponent(
    lang === 'id'
      ? `Halo ${siteSettings.site_name}, saya ingin berkonsultasi mengenai pembelian atau sewa properti.`
      : `Hello ${siteSettings.site_name}, I would like to inquire about buying or renting a property.`
  )}`;

  const spotlightHref = spotlight
    ? `https://wa.me/${normalizeWhatsAppNumber(siteSettings.whatsapp_number)}?text=${encodeURIComponent(
        `Halo ${BRAND.name}, aku tertarik sama "${spotlight.title}" (${
          typeof window !== 'undefined' ? window.location.origin : ''
        }/properti/${spotlight.slug}). Boleh tanya-tanya?`
      )}`
    : whatsappHref;

  return (
    <div className="bg-cream">
      {/* 1. Hero personal + Search Bar */}
      <section className="relative bg-cream overflow-hidden">
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-12 sm:pb-16 lg:pb-20">
          <div className="grid lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-16 items-center">
            <div className="flex flex-col gap-6 sm:gap-7">
              <span className="self-start bg-[#E3EAD9] text-forest px-4 py-2 rounded-full text-[13px] font-semibold">
                {BRAND.badge}
              </span>
              <h1 className="text-5xl sm:text-6xl lg:text-7xl text-forest leading-[1.02] tracking-tight">
                {BRAND.headline}
                <br />
                {BRAND.headlineLead} <span className="italic text-clay">{BRAND.headlineAccent}</span>
              </h1>
              <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-lg">{BRAND.intro}</p>
              <div className="flex flex-wrap gap-3">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 min-h-[48px] px-6 bg-clay hover:bg-clay-dark text-white text-[15px] font-semibold rounded-full transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Ngobrol sama {BRAND.name}
                </a>
                <a
                  href="#pilihan"
                  className="inline-flex items-center min-h-[48px] px-6 text-forest text-[15px] font-semibold rounded-full border-[1.5px] border-forest hover:bg-forest/5 transition-colors"
                >
                  Lihat rumah pilihan {BRAND.name}
                </a>
              </div>
            </div>
            <div className="relative justify-self-center lg:justify-self-end">
              <div className="w-72 sm:w-80 lg:w-[420px] aspect-[420/540] rounded-t-[999px] rounded-b-[28px] overflow-hidden bg-[#E3EAD9] flex items-center justify-center">
                {photoOk ? (
                  <img
                    src={BRAND.photo}
                    alt={`${BRAND.name}, pemilik rumahisal.com`}
                    fetchPriority="high"
                    onError={() => setPhotoOk(false)}
                    className="w-full h-full object-cover object-[50%_20%]"
                  />
                ) : (
                  <span className="font-display text-8xl text-forest/80">{BRAND.name[0]}</span>
                )}
              </div>
              <div className="absolute left-2 sm:-left-9 bottom-6 sm:bottom-9 bg-white rounded-[18px] px-5 py-4 shadow-[0_12px_32px_rgba(31,58,46,.14)]">
                <div className="font-display text-lg font-semibold text-forest">{BRAND.name}</div>
                <div className="text-[13px] text-slate-600 mt-0.5">Teman cari rumah kamu</div>
              </div>
            </div>
          </div>

          {/* Search Card */}
          <form
            onSubmit={handleSearch}
            className="mt-10 sm:mt-14 bg-white rounded-2xl p-4 sm:p-5 shadow-lg border border-forest/10 max-w-5xl"
          >
            {/* Segmented Listing Type Tabs */}
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg mb-4">
              {(['Dijual', 'Disewa'] as ListingType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setListingType(type)}
                  className={`min-h-[40px] px-5 py-1.5 text-sm font-semibold rounded-md transition-colors ${
                    listingType === type
                      ? 'bg-forest text-white shadow-sm'
                      : 'text-slate-600 hover:text-forest'
                  }`}
                >
                  {type === 'Dijual' ? t.hero.buy : t.hero.rent}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {t.hero.propertyType}
                </label>
                <select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value as PropertyType | '')}
                  className="w-full min-h-[46px] px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-forest"
                >
                  <option value="">{t.hero.allTypes}</option>
                  {PROPERTY_TYPES.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {t.hero.location}
                </label>
                <input
                  type="text"
                  value={locationQuery}
                  onChange={(e) => setLocationQuery(e.target.value)}
                  placeholder={t.hero.locationPlaceholder}
                  className="w-full min-h-[46px] px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-forest"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {t.hero.priceRange}
                </label>
                <select
                  value={priceRangeId}
                  onChange={(e) => setPriceRangeId(e.target.value)}
                  className="w-full min-h-[46px] px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-forest"
                >
                  {PRICE_RANGES.map((range) => (
                    <option key={range.id} value={range.id}>
                      {lang === 'id' ? range.labelId : range.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 bg-clay hover:bg-clay-dark text-white text-sm font-bold rounded-lg transition-colors cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  <span>{t.hero.searchBtn}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* 1b. Kenapa tanpa ribet */}
      <section id="janji" className="bg-[#E3EAD9] py-16 sm:py-24 scroll-mt-4">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl sm:text-4xl lg:text-[44px] text-forest leading-[1.1] tracking-tight mb-10 sm:mb-12">
            {BRAND.promisesTitle}
          </h2>
          <div className="grid md:grid-cols-3 gap-5 sm:gap-6">
            {BRAND.promises.map((item, i) => (
              <div key={item.title} className="bg-cream rounded-3xl p-7 sm:p-8">
                <div className="font-display text-4xl text-clay">{String(i + 1).padStart(2, '0')}</div>
                <h3 className="mt-4 mb-2 font-display text-[22px] font-semibold text-forest">{item.title}</h3>
                <p className="text-slate-700 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 1c. Kenapa tanya & survey bareng, dan cara kerjanya */}
      <section id="cara-kerja" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 scroll-mt-4">
        <div className="max-w-2xl">
          <h2 className="text-3xl sm:text-4xl lg:text-[44px] text-forest leading-[1.1] tracking-tight">
            {BRAND.reasonsTitle}
          </h2>
          <p className="mt-3 text-slate-700">{BRAND.reasonsIntro}</p>
        </div>
        <div className="mt-8 grid sm:grid-cols-2 gap-5">
          {BRAND.reasons.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-3xl bg-white border border-forest/10 p-6 sm:p-7">
              <span className="inline-flex w-10 h-10 items-center justify-center rounded-full bg-clay/10 text-clay">
                <Icon className="w-5 h-5" />
              </span>
              <h3 className="mt-4 font-display text-xl text-forest">{title}</h3>
              <p className="mt-2 text-sm sm:text-base text-slate-700 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
        <ol className="mt-10 grid sm:grid-cols-3 gap-6">
          {BRAND.steps.map((st) => (
            <li key={st.n} className="flex gap-4">
              <span className="font-display text-4xl text-clay leading-none">{st.n}</span>
              <div>
                <p className="font-bold text-forest">{st.title}</p>
                <p className="text-sm text-slate-700 mt-1">{st.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* 2. Pilihan Isal minggu ini */}
      {!loading && spotlight && (
        <section id="pilihan" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 scroll-mt-4">
          <div className="flex items-end justify-between gap-4 mb-8 sm:mb-10">
            <h2 className="text-3xl sm:text-4xl lg:text-[44px] text-forest leading-[1.1] tracking-tight">
              Pilihan {BRAND.name} minggu ini
            </h2>
            <Link to="/properti" className="font-semibold text-clay hover:text-clay-dark whitespace-nowrap">
              Lihat semua rumah
            </Link>
          </div>
          <div className="grid md:grid-cols-2 bg-white rounded-[28px] overflow-hidden shadow-[0_10px_36px_rgba(31,58,46,.08)]">
            <Link to={`/properti/${spotlight.slug}`} className="block bg-[#E3EAD9] min-h-[260px] md:min-h-[380px]">
              {spotlight.photos?.[0] && (
                <img
                  src={spotlight.photos[0]}
                  alt={spotlight.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              )}
            </Link>
            <div className="p-7 sm:p-11 flex flex-col gap-4">
              <span className="text-[13px] font-bold tracking-wider text-clay uppercase">
                {[spotlight.listing_type, spotlight.property_type, spotlight.certificate]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
              <h3 className="text-2xl sm:text-[32px] leading-[1.15] text-forest">{spotlight.title}</h3>
              <div className="text-slate-600">
                {[spotlight.district, spotlight.city].filter(Boolean).join(', ')}
              </div>
              <div className="font-display text-3xl sm:text-[34px] font-semibold text-forest">
                {formatIDRCompact(spotlight.price, spotlight.rent_period)}
              </div>
              {spotlight.isal_notes?.verdict && (
                <div className="rounded-2xl bg-cream px-5 py-4 leading-relaxed text-sm sm:text-base text-slate-800">
                  <b className="text-clay">Catatan {BRAND.name}:</b> {spotlight.isal_notes.verdict}
                </div>
              )}
              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href={spotlightHref}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => void trackWhatsAppClick(spotlight.slug)}
                  className="inline-flex items-center gap-2 min-h-[48px] px-6 bg-forest hover:opacity-90 text-cream text-[15px] font-semibold rounded-full transition-opacity"
                >
                  <MessageCircle className="w-4 h-4" />
                  Tanya {BRAND.name} tentang rumah ini
                </a>
                <Link
                  to={`/properti/${spotlight.slug}`}
                  className="inline-flex items-center min-h-[48px] px-6 text-forest text-[15px] font-semibold rounded-full border-[1.5px] border-forest hover:bg-forest/5 transition-colors"
                >
                  Lihat detail
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 1c. Alat bantu dari Isal */}
      <section className="bg-forest/[0.04] border-y border-forest/10 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl text-forest">Alat bantu dari {BRAND.name}</h2>
          <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { to: '/kuis', t: 'Kuis rumah cocok', d: '5 pertanyaan, 3 pilihan yang masuk akal.' },
              { to: '/mampu', t: 'Mampu nggak?', d: 'Cek rumah mana yang masuk kantong.' },
              { to: '/bandingkan', t: 'Bandingkan rumah', d: 'Sampai 3 rumah, plus catatan jujur.' },
              { to: '/survey', t: 'Survey bareng', d: 'Pilih jadwal, aku temenin.' },
            ].map((x) => (
              <Link key={x.to} to={x.to} className="rounded-2xl bg-white border border-forest/10 p-5 hover:border-clay transition-colors">
                <p className="font-display text-xl text-forest">{x.t}</p>
                <p className="mt-1 text-sm text-slate-700">{x.d}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-clay">Coba <ArrowRight className="w-4 h-4" /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Rumah terbaru */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-forest tracking-tight">
              {t.sections.latestTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              {t.sections.latestSubtitle}
            </p>
          </div>
          <Link
            to="/properti"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-clay hover:text-clay-dark whitespace-nowrap shrink-0"
          >
            <span>{t.sections.viewAll}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {latestListings.map((item) => (
            <PropertyCard key={item.id} listing={item} />
          ))}
        </div>
      </section>

      {/* Kabari aku kalau ada rumah yang cocok */}
      <section id="kabari" className="bg-[#E3EAD9] py-16 sm:py-24 scroll-mt-4">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl sm:text-4xl lg:text-[44px] text-forest leading-[1.1] tracking-tight">
            Belum nemu yang cocok? Biar aku kabari.
          </h2>
          <p className="mt-3 text-slate-700 text-lg">
            Tinggalkan nomor WhatsApp-mu dan sedikit cerita soal rumah yang kamu cari. Kalau ada yang masuk, aku kabari duluan.
          </p>
          <div className="mt-8 bg-cream rounded-[28px] p-6 sm:p-9 shadow-[0_10px_36px_rgba(31,58,46,.08)]">
            <LeadForm />
          </div>
        </div>
      </section>

      {/* 3. Cerita Isal */}
      <section id="cerita" className="bg-forest text-cream py-16 sm:py-24 scroll-mt-4">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-[1fr_1.3fr] gap-10 md:gap-16 items-center">
          <div className="h-80 sm:h-[380px] rounded-[28px] overflow-hidden bg-clay/90 flex items-center justify-center">
            {photoOk ? (
              <img
                src={BRAND.photo}
                alt={BRAND.name}
                onError={() => setPhotoOk(false)}
                className="w-full h-full object-cover object-[50%_30%]"
              />
            ) : (
              <span className="font-display text-8xl text-cream/90">{BRAND.name[0]}</span>
            )}
          </div>
          <div className="flex flex-col gap-5">
            <span className="text-[13px] font-bold tracking-wider text-clay-light">CERITA {BRAND.name.toUpperCase()}</span>
            <h2 className="text-3xl sm:text-4xl lg:text-[44px] text-cream leading-[1.1] tracking-tight">{BRAND.story.title}</h2>
            <p className="text-lg leading-relaxed text-cream/85">{BRAND.story.body}</p>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="self-start inline-flex items-center gap-2 min-h-[48px] px-6 bg-clay hover:bg-clay-dark text-white text-[15px] font-semibold rounded-full transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Kenalan lewat WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* 4. Ajakan akhir */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 text-center">
        <h2 className="text-4xl sm:text-5xl text-forest leading-[1.1] tracking-tight mb-4">{BRAND.cta.title}</h2>
        <p className="text-lg text-slate-700 mb-8">{BRAND.cta.body}</p>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 min-h-[56px] px-9 bg-clay hover:bg-clay-dark text-white text-[17px] font-semibold rounded-full transition-colors"
        >
          <MessageCircle className="w-5 h-5" />
          {BRAND.cta.button}
        </a>
      </section>
    </div>
  );
}
