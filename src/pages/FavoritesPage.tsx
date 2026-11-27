import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { PropertyCard } from '../components/PropertyCard';
import { useApp } from '../context/AppContext';
import { fetchPublishedListings } from '../services/propertyService';
import { Listing } from '../types/property';
import { applySeoMetadata } from '../utils/seo';

export function FavoritesPage() {
  const { t, favorites, siteSettings } = useApp();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    applySeoMetadata({
      title: `${t.favorites.title} — ${siteSettings.site_name}`,
      description: t.favorites.subtitle,
    });
  }, [t.favorites, siteSettings.site_name]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublishedListings()
      .then((all) => {
        if (active) {
          setListings(all.filter((item) => favorites.includes(item.id)));
        }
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
  }, [favorites]);

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
            {t.favorites.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t.favorites.subtitle}</p>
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
        ) : listings.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3 max-w-lg mx-auto">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-[#EA580C]">
              <Heart className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-[#0F2942]">{t.favorites.emptyTitle}</h2>
            <p className="text-sm text-slate-600">{t.favorites.emptyBody}</p>
            <Link
              to="/properti"
              className="mt-2 inline-flex items-center justify-center min-h-[44px] px-5 bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold rounded-lg transition-colors"
            >
              {t.favorites.browseBtn}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((item) => (
              <PropertyCard key={item.id} listing={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
