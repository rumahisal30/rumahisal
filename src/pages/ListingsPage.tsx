import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { LayoutGrid, List, Map as MapIcon, SlidersHorizontal, X } from 'lucide-react';
import { PropertyCard } from '../components/PropertyCard';
import { PropertyMap } from '../components/PropertyMap';
import { useApp } from '../context/AppContext';
import { applyListingFilters, fetchPublishedListings } from '../services/propertyService';
import {
  Listing,
  ListingFilters,
  ListingType,
  PROPERTY_TYPES,
  PropertyType,
} from '../types/property';
import { deslugifyCity } from '../utils/formatters';
import { applySeoMetadata } from '../utils/seo';

interface ListingsPageProps {
  forcedListingType?: ListingType;
}

function matchPropertyTypeFromSlug(slug?: string): PropertyType | '' {
  if (!slug) return '';
  const lower = slug.toLowerCase();
  const found = PROPERTY_TYPES.find((pt) => pt.toLowerCase() === lower);
  return found || '';
}

export function ListingsPage({ forcedListingType }: ListingsPageProps) {
  const { propertyType: routePropSlug, city: routeCitySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, lang, siteSettings } = useApp();

  const [allListings, setAllListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'map'>('grid');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Filter state
  const [listingType, setListingType] = useState<ListingType | ''>(
    forcedListingType || (searchParams.get('status') as ListingType) || ''
  );
  const [propertyType, setPropertyType] = useState<PropertyType | ''>(
    matchPropertyTypeFromSlug(routePropSlug) ||
      (searchParams.get('tipe') as PropertyType) ||
      ''
  );
  const [location, setLocation] = useState<string>(
    routeCitySlug ? deslugifyCity(routeCitySlug) : searchParams.get('lokasi') || ''
  );
  const [minPrice, setMinPrice] = useState<string>(searchParams.get('hargaMin') || '');
  const [maxPrice, setMaxPrice] = useState<string>(searchParams.get('hargaMax') || '');
  const [minBedrooms, setMinBedrooms] = useState<string>(searchParams.get('kt') || '');
  const [minLandArea, setMinLandArea] = useState<string>(searchParams.get('lt') || '');
  const [minBuildingArea, setMinBuildingArea] = useState<string>(searchParams.get('lb') || '');
  const [sort, setSort] = useState<'newest' | 'cheapest' | 'expensive'>(
    (searchParams.get('urut') as 'newest' | 'cheapest' | 'expensive') || 'newest'
  );

  // Sync route params when navigating between SEO landing URLs
  useEffect(() => {
    if (forcedListingType) {
      setListingType(forcedListingType);
    } else if (searchParams.get('status')) {
      setListingType(searchParams.get('status') as ListingType);
    } else {
      setListingType('');
    }

    if (routePropSlug) {
      setPropertyType(matchPropertyTypeFromSlug(routePropSlug));
    } else {
      setPropertyType((searchParams.get('tipe') as PropertyType) || '');
    }

    if (routeCitySlug) {
      setLocation(deslugifyCity(routeCitySlug));
    } else {
      setLocation(searchParams.get('lokasi') || '');
    }
  }, [forcedListingType, routePropSlug, routeCitySlug, searchParams]);

  // Dynamic SEO Metadata for SEO landing pages & listing pages
  const pageTitleText = useMemo(() => {
    const parts: string[] = [];
    if (propertyType) {
      parts.push(propertyType);
    } else {
      parts.push(lang === 'id' ? 'Properti' : 'Properties');
    }
    if (listingType) {
      parts.push(listingType === 'Dijual' ? (lang === 'id' ? 'Dijual' : 'For Sale') : (lang === 'id' ? 'Disewa' : 'For Rent'));
    }
    if (location) {
      parts.push(`${lang === 'id' ? 'di' : 'in'} ${location}`);
    }
    return parts.join(' ');
  }, [propertyType, listingType, location, lang]);

  useEffect(() => {
    applySeoMetadata({
      title: `${pageTitleText} — ${siteSettings.site_name}`,
      description: `Temukan daftar ${pageTitleText.toLowerCase()} terbaru dan terverifikasi lengkap dengan harga, spesifikasi, serta lokasi peta di ${siteSettings.site_name}.`,
    });
  }, [pageTitleText, siteSettings.site_name]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublishedListings()
      .then((data) => {
        if (active) setAllListings(data);
      })
      .catch(() => {
        if (active) setAllListings([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredListings = useMemo(() => {
    const filters: ListingFilters = {
      listingType,
      propertyType,
      location,
      minPrice: minPrice ? Number(minPrice) : '',
      maxPrice: maxPrice ? Number(maxPrice) : '',
      minBedrooms: minBedrooms ? Number(minBedrooms) : '',
      minLandArea: minLandArea ? Number(minLandArea) : '',
      minBuildingArea: minBuildingArea ? Number(minBuildingArea) : '',
      sort,
    };
    return applyListingFilters(allListings, filters);
  }, [
    allListings,
    listingType,
    propertyType,
    location,
    minPrice,
    maxPrice,
    minBedrooms,
    minLandArea,
    minBuildingArea,
    sort,
  ]);

  const handleReset = () => {
    setListingType(forcedListingType || '');
    setPropertyType(matchPropertyTypeFromSlug(routePropSlug));
    setLocation(routeCitySlug ? deslugifyCity(routeCitySlug) : '');
    setMinPrice('');
    setMaxPrice('');
    setMinBedrooms('');
    setMinLandArea('');
    setMinBuildingArea('');
    setSort('newest');
    if (!forcedListingType && !routePropSlug && !routeCitySlug) {
      setSearchParams({});
    }
  };

  const renderFilterFields = () => (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {t.hero.buy} / {t.hero.rent}
        </label>
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
          {(['', 'Dijual', 'Disewa'] as const).map((val) => (
            <button
              key={val || 'all'}
              type="button"
              onClick={() => setListingType(val)}
              className={`min-h-[38px] text-xs font-semibold rounded-md transition-colors ${
                listingType === val
                  ? 'bg-white text-[#0F2942] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F2942]'
              }`}
            >
              {val === '' ? (lang === 'id' ? 'Semua' : 'All') : val}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {t.hero.propertyType}
        </label>
        <select
          value={propertyType}
          onChange={(e) => setPropertyType(e.target.value as PropertyType | '')}
          className="w-full min-h-[44px] px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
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
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {t.hero.location}
        </label>
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder={t.hero.locationPlaceholder}
          className="w-full min-h-[44px] px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t.listing.priceMin}
          </label>
          <input
            type="number"
            min={0}
            step={100000000}
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="Rp 0"
            className="w-full min-h-[44px] px-3 text-sm bg-white border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t.listing.priceMax}
          </label>
          <input
            type="number"
            min={0}
            step={100000000}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Maks"
            className="w-full min-h-[44px] px-3 text-sm bg-white border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {t.listing.bedroomsMin}
        </label>
        <div className="grid grid-cols-5 gap-1">
          {['', '1', '2', '3', '4'].map((kt) => (
            <button
              key={kt || 'any'}
              type="button"
              onClick={() => setMinBedrooms(kt)}
              className={`min-h-[40px] text-xs font-semibold rounded-lg border transition-colors ${
                minBedrooms === kt
                  ? 'bg-[#0F2942] text-white border-[#0F2942]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {kt === '' ? (lang === 'id' ? 'Semua' : 'Any') : `${kt}+`}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t.listing.landAreaMin}
          </label>
          <input
            type="number"
            min={0}
            value={minLandArea}
            onChange={(e) => setMinLandArea(e.target.value)}
            placeholder="0 m²"
            className="w-full min-h-[44px] px-3 text-sm bg-white border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t.listing.buildingAreaMin}
          </label>
          <input
            type="number"
            min={0}
            value={minBuildingArea}
            onChange={(e) => setMinBuildingArea(e.target.value)}
            placeholder="0 m²"
            className="w-full min-h-[44px] px-3 text-sm bg-white border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={handleReset}
        className="w-full min-h-[44px] text-xs font-semibold text-slate-600 hover:text-[#0F2942] border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
      >
        {t.listing.resetFilter}
      </button>
    </div>
  );

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        {/* Header & Controls Bar */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
              {pageTitleText}
            </h1>
            <p className="text-sm text-slate-600 mt-1 tabular-nums">
              {filteredListings.length} {t.listing.found}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Mobile Filter Trigger */}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden min-h-[44px] inline-flex items-center gap-2 px-4 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-[#0F2942]"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#EA580C]" />
              <span>{t.listing.filter}</span>
            </button>

            {/* Sort */}
            <select
              value={sort}
              onChange={(e) =>
                setSort(e.target.value as 'newest' | 'cheapest' | 'expensive')
              }
              aria-label="Urutkan properti"
              className="min-h-[44px] px-3 text-sm bg-white border border-slate-200 rounded-lg font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
            >
              <option value="newest">{t.listing.sortNewest}</option>
              <option value="cheapest">{t.listing.sortCheapest}</option>
              <option value="expensive">{t.listing.sortExpensive}</option>
            </select>

            {/* View Toggle: Grid / List / Map */}
            <div className="inline-flex items-center p-1 bg-white border border-slate-200 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`min-h-[36px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-md transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[#0F2942] text-white'
                    : 'text-slate-600 hover:text-[#0F2942]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.listing.viewGrid}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`min-h-[36px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-md transition-colors ${
                  viewMode === 'list'
                    ? 'bg-[#0F2942] text-white'
                    : 'text-slate-600 hover:text-[#0F2942]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.listing.viewList}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`min-h-[36px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-md transition-colors ${
                  viewMode === 'map'
                    ? 'bg-[#0F2942] text-white'
                    : 'text-slate-600 hover:text-[#0F2942]'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>{t.listing.viewMap}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Desktop Sidebar Filter */}
          <aside className="hidden lg:block lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5 sticky top-24">
            <h2 className="text-sm font-bold text-[#0F2942] mb-4">{t.listing.filter}</h2>
            {renderFilterFields()}
          </aside>

          {/* Listings / Map Results */}
          <div className="lg:col-span-9">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-slate-200 rounded-xl h-80 animate-pulse"
                  />
                ))}
              </div>
            ) : filteredListings.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
                <h2 className="text-lg font-bold text-[#0F2942]">
                  {t.listing.noResultsTitle}
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  {t.listing.noResultsBody}
                </p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-2 inline-flex items-center justify-center min-h-[44px] px-5 bg-[#EA580C] text-white text-sm font-semibold rounded-lg hover:bg-[#C2410C] transition-colors"
                >
                  {t.listing.resetFilter}
                </button>
              </div>
            ) : viewMode === 'map' ? (
              <div className="space-y-4">
                <PropertyMap listings={filteredListings} heightClass="h-[520px]" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredListings.slice(0, 4).map((item) => (
                    <PropertyCard key={item.id} listing={item} />
                  ))}
                </div>
              </div>
            ) : viewMode === 'list' ? (
              <div className="space-y-4">
                {filteredListings.map((item) => (
                  <PropertyCard key={item.id} listing={item} layout="list" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredListings.map((item) => (
                  <PropertyCard key={item.id} listing={item} layout="grid" />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer / Bottom Sheet */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-black/50 backdrop-blur-xs flex items-end">
          <div className="w-full max-h-[88vh] bg-white rounded-t-3xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F2942]">{t.listing.filter}</h2>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1">{renderFilterFields()}</div>
            <div className="p-4 border-t border-slate-200 bg-white">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="w-full min-h-[48px] bg-[#EA580C] text-white font-bold text-sm rounded-xl"
              >
                {t.listing.applyFilter} ({filteredListings.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
