import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Listing } from '../types/property';
import { formatIDRCompact } from '../utils/formatters';

interface PropertyCardProps {
  listing: Listing;
  layout?: 'grid' | 'list';
}

export function PropertyCard({ listing, layout = 'grid' }: PropertyCardProps) {
  const { isFavorite, toggleFavorite, t } = useApp();
  const [imgError, setImgError] = useState(false);

  const saved = isFavorite(listing.id);
  const coverUrl = listing.photos?.[0] || '';

  const specParts: string[] = [];
  if (listing.bedrooms > 0) {
    specParts.push(`${listing.bedrooms} ${t.listing.bedroomsShort}`);
  }
  if (listing.bathrooms > 0) {
    specParts.push(`${listing.bathrooms} ${t.listing.bathroomsShort}`);
  }
  if (listing.land_area > 0) {
    specParts.push(`${t.listing.landAreaShort} ${listing.land_area} m²`);
  }
  if (listing.building_area > 0) {
    specParts.push(`${t.listing.buildingAreaShort} ${listing.building_area} m²`);
  }

  return (
    <article
      className={`group bg-white border border-slate-200 rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        layout === 'list' ? 'flex flex-col sm:flex-row' : 'flex flex-col'
      }`}
    >
      {/* Photo container */}
      <div
        className={`relative bg-slate-100 overflow-hidden shrink-0 ${
          layout === 'list' ? 'w-full sm:w-72 aspect-[4/3] sm:aspect-auto sm:min-h-[210px]' : 'aspect-[4/3]'
        }`}
      >
        <Link to={`/properti/${listing.slug}`} className="block w-full h-full">
          {coverUrl && !imgError ? (
            <img
              src={coverUrl}
              alt={listing.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400 p-4 text-center">
              <Building2 className="w-8 h-8 mb-2" />
              <span className="text-xs font-medium text-slate-500 line-clamp-2">
                {listing.property_type} · {listing.city}
              </span>
            </div>
          )}
        </Link>

        {/* Favorite button */}
        <button
          type="button"
          onClick={() => toggleFavorite(listing.id)}
          aria-label={saved ? t.detail.saved : t.detail.save}
          className="absolute top-3 right-3 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-white/90 backdrop-blur-sm text-slate-700 hover:text-[#EA580C] shadow-sm transition-colors"
        >
          <Heart className={`w-4 h-4 ${saved ? 'fill-[#EA580C] text-[#EA580C]' : ''}`} />
        </button>

        {/* Subtle 1-item corner status indicator when Sold or Featured */}
        {listing.status === 'Terjual/Tersewa' ? (
          <div className="absolute bottom-0 left-0 right-0 bg-[#0F2942]/85 text-white text-xs font-semibold px-3 py-1.5">
            {t.listing.soldLabel}
          </div>
        ) : null}
      </div>

      {/* Content */}
      <div className="p-4 sm:p-5 flex flex-col justify-between flex-1 gap-3">
        <div className="space-y-1.5">
          {/* Clean unboxed metadata kicker (Zero-Pill Discipline) */}
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 truncate">
            <span className="text-[#EA580C] font-semibold">{listing.listing_type}</span>
            <span aria-hidden="true">·</span>
            <span>{listing.property_type}</span>
            <span aria-hidden="true">·</span>
            <span>{listing.certificate}</span>
            {listing.featured ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#0F2942] font-semibold">{t.listing.featuredLabel}</span>
              </>
            ) : null}
          </div>

          <Link to={`/properti/${listing.slug}`} className="block">
            <h3 className="text-base font-bold text-[#0F2942] group-hover:text-[#EA580C] transition-colors line-clamp-2 leading-snug">
              {listing.title}
            </h3>
          </Link>

          <p className="text-xs text-slate-500 truncate">
            {listing.district ? `${listing.district}, ` : ''}
            {listing.city}, {listing.province}
          </p>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-baseline justify-between gap-3">
          <div className="text-lg font-extrabold text-[#0F2942] font-mono-num whitespace-nowrap">
            {formatIDRCompact(listing.price, listing.rent_period)}
          </div>
          {specParts.length > 0 && (
            <div className="text-xs text-slate-600 tabular-nums truncate text-right">
              {specParts.slice(0, 3).join(' · ')}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
