import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Mail, MapPin, MessageCircle, Phone, Search } from 'lucide-react';
import { PropertyCard } from '../components/PropertyCard';
import { useApp } from '../context/AppContext';
import { POPULAR_AREAS } from '../data/seedListings';
import { fetchPublishedListings } from '../services/propertyService';
import { Listing, ListingType, PROPERTY_TYPES, PropertyType } from '../types/property';
import { normalizeWhatsAppNumber } from '../utils/formatters';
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

  const featuredListings = listings.filter((item) => item.featured).slice(0, 3);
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

  return (
    <div className="bg-slate-50">
      {/* 1. Hero + Search Bar */}
      <section className="relative bg-[#0F2942] overflow-hidden">
        <img
          src="/src/assets/images/hero_jakarta_residence_1795589226743.jpg"
          alt="Hunian modern tropis di Indonesia"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F2942]/95 via-[#0F2942]/80 to-[#0F2942]/50" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="max-w-2xl space-y-4">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-[1.15]">
              {t.hero.headline}
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
              {t.hero.subheadline}
            </p>
          </div>

          {/* Search Card */}
          <form
            onSubmit={handleSearch}
            className="mt-8 sm:mt-10 bg-white rounded-2xl p-4 sm:p-5 shadow-xl border border-slate-200 max-w-5xl"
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
                      ? 'bg-[#0F2942] text-white shadow-sm'
                      : 'text-slate-600 hover:text-[#0F2942]'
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
                  className="w-full min-h-[46px] px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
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
                  className="w-full min-h-[46px] px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {t.hero.priceRange}
                </label>
                <select
                  value={priceRangeId}
                  onChange={(e) => setPriceRangeId(e.target.value)}
                  className="w-full min-h-[46px] px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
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
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold rounded-lg transition-colors cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  <span>{t.hero.searchBtn}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* 2. Featured Listings */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F2942] tracking-tight">
              {t.sections.featuredTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              {t.sections.featuredSubtitle}
            </p>
          </div>
          <Link
            to="/properti"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#EA580C] hover:text-[#C2410C] whitespace-nowrap shrink-0"
          >
            <span>{t.sections.viewAll}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-xl h-80 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(featuredListings.length > 0 ? featuredListings : latestListings.slice(0, 3)).map(
              (item) => (
                <PropertyCard key={item.id} listing={item} />
              )
            )}
          </div>
        )}
      </section>

      {/* 3. Popular Areas (SEO Landing Routes) */}
      <section className="bg-white border-y border-slate-200 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F2942] tracking-tight">
              {t.sections.areasTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              {t.sections.areasSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {POPULAR_AREAS.map((area) => (
              <Link
                key={area.slug}
                to={`/${area.listingTypeSlug}/${area.propertyTypeSlug}/${area.slug}`}
                className="group relative aspect-[4/3] sm:aspect-[3/4] rounded-xl overflow-hidden bg-slate-900 block"
              >
                <img
                  src={area.image}
                  alt={area.name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F2942]/90 via-[#0F2942]/30 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4">
                  <h3 className="text-base font-bold text-white">{area.name}</h3>
                  <p className="text-xs text-slate-200 mt-0.5 line-clamp-1">{area.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Latest Listings */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F2942] tracking-tight">
              {t.sections.latestTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              {t.sections.latestSubtitle}
            </p>
          </div>
          <Link
            to="/properti"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#EA580C] hover:text-[#C2410C] whitespace-nowrap shrink-0"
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

      {/* 5. About Us & Direct Contact */}
      <section className="bg-white border-t border-slate-200 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* About */}
            <div className="lg:col-span-6 space-y-4">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0F2942] tracking-tight">
                {t.sections.aboutTitle}
              </h2>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                {siteSettings.about_text}
              </p>
              <div className="pt-2 grid grid-cols-3 gap-4 border-t border-slate-100">
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold text-[#0F2942] font-mono-num">
                    SHM / HGB
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {lang === 'id' ? 'Legalitas Terverifikasi' : 'Verified Certificates'}
                  </div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold text-[#0F2942] font-mono-num">
                    Bandung Barat
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {lang === 'id' ? 'Fokus Wilayah' : 'Main Area'}
                  </div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold text-[#0F2942] font-mono-num">
                    WhatsApp
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {lang === 'id' ? 'Konsultasi Langsung' : 'Direct Consultation'}
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Block */}
            <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#0F2942]">
                  {t.sections.contactTitle}
                </h2>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  {t.sections.contactSubtitle}
                </p>
              </div>

              <div className="space-y-2.5 text-sm text-slate-700">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                  <span>{siteSettings.office_address}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#EA580C] shrink-0" />
                  <span className="font-mono-num">{siteSettings.phone_number}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#EA580C] shrink-0" />
                  <span>{siteSettings.email}</span>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-5 bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold rounded-lg transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t.sections.whatsappChat}</span>
                </a>
                <a
                  href={`tel:${siteSettings.phone_number.replace(/\s+/g, '')}`}
                  className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-5 bg-white border border-slate-300 hover:border-[#0F2942] text-[#0F2942] text-sm font-semibold rounded-lg transition-colors"
                >
                  <Phone className="w-4 h-4" />
                  <span>{t.sections.callNow}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
