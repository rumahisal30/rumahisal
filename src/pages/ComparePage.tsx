import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND } from '../data/brand';
import { fetchPublishedListings } from '../services/propertyService';
import { Listing } from '../types/property';
import { formatFurnishing, formatIDRCompact } from '../utils/formatters';
import { applySeoMetadata } from '../utils/seo';
import { waLink } from '../utils/wa';

const MAX = 3;

export function ComparePage() {
  const { siteSettings } = useApp();
  const [params, setParams] = useSearchParams();
  const [all, setAll] = useState<Listing[]>([]);
  const slugs = (params.get('s') ?? '').split(',').filter(Boolean).slice(0, MAX);

  useEffect(() => {
    applySeoMetadata({
      title: `Bandingkan rumah — ${siteSettings.site_name}`,
      description: `Bandingkan 2–3 rumah berdampingan, lengkap dengan catatan jujur dari ${BRAND.name}.`,
    });
    fetchPublishedListings().then(setAll).catch(() => setAll([]));
  }, [siteSettings]);

  const chosen = slugs.map((s) => all.find((l) => l.slug === s)).filter((l): l is Listing => !!l);

  const toggle = (slug: string) => {
    const next = slugs.includes(slug) ? slugs.filter((s) => s !== slug) : slugs.length < MAX ? [...slugs, slug] : slugs;
    setParams(next.length ? { s: next.join(',') } : {}, { replace: true });
  };

  const rows: { label: string; get: (l: Listing) => React.ReactNode }[] = [
    { label: 'Harga', get: (l) => <b className="text-forest">{formatIDRCompact(l.price, l.rent_period)}</b> },
    { label: 'Lokasi', get: (l) => `${l.district}, ${l.city}` },
    { label: 'Luas tanah', get: (l) => `${l.land_area} m²` },
    { label: 'Luas bangunan', get: (l) => `${l.building_area} m²` },
    { label: 'Kamar tidur', get: (l) => l.bedrooms },
    { label: 'Kamar mandi', get: (l) => l.bathrooms },
    { label: 'Sertifikat', get: (l) => l.certificate },
    { label: 'Furnitur', get: (l) => formatFurnishing(l.furnishing, 'id') },
    { label: 'Arah hadap', get: (l) => l.facing || '-' },
    { label: 'Fasilitas', get: (l) => l.facilities.join(', ') || '-' },
    { label: `Kata ${BRAND.name}`, get: (l) => (l.isal_notes?.verdict ? <i>&ldquo;{l.isal_notes.verdict}&rdquo;</i> : '-') },
    { label: 'Yang aku suka', get: (l) => l.isal_notes?.good?.join('; ') || '-' },
    { label: 'Perlu dipikirin', get: (l) => l.isal_notes?.watch?.join('; ') || '-' },
    { label: 'Cocok buat', get: (l) => l.isal_notes?.fit_for || '-' },
  ];

  const msg = `Halo ${BRAND.name}, aku lagi bandingin: ${chosen.map((l) => l.title).join(' vs ')}. Bantu aku pilih yang paling cocok ya.`;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <h1 className="text-3xl sm:text-4xl text-forest">Bandingkan rumah</h1>
      <p className="mt-2 text-slate-700">Pilih sampai {MAX} rumah. Linknya bisa dibagikan ke pasangan atau keluarga.</p>

      <div className="mt-5 flex flex-wrap gap-2">
        {all.map((l) => {
          const on = slugs.includes(l.slug);
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => toggle(l.slug)}
              className={`max-w-xs truncate px-4 min-h-[40px] rounded-full border text-sm font-semibold cursor-pointer ${
                on ? 'bg-forest text-cream border-forest' : 'bg-white border-slate-300 text-slate-800'
              }`}
            >
              {l.title}
            </button>
          );
        })}
      </div>

      {chosen.length >= 2 ? (
        <>
          <div className="mt-8 overflow-x-auto rounded-2xl border border-forest/10 bg-white">
            <table className="w-full text-sm min-w-[640px]">
              <thead>
                <tr>
                  <th className="sticky left-0 bg-white w-32" />
                  {chosen.map((l) => (
                    <th key={l.id} className="p-3 text-left align-top">
                      <img src={l.photos[0]} alt="" className="w-full aspect-[4/3] object-cover rounded-lg bg-slate-200" />
                      <span className="block mt-2 font-display text-base text-forest">{l.title}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.label} className="border-t border-slate-100 align-top">
                    <td className="sticky left-0 bg-cream p-3 font-semibold text-slate-700">{r.label}</td>
                    {chosen.map((l) => (
                      <td key={l.id} className="p-3 text-slate-800">{r.get(l)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <a href={waLink(siteSettings.whatsapp_number, msg)} target="_blank" rel="noreferrer"
            className="mt-6 inline-flex items-center gap-2 min-h-[46px] px-5 bg-clay hover:bg-clay-dark text-white font-bold rounded-full">
            <MessageCircle className="w-4 h-4" /> Bantu aku pilih, {BRAND.name}
          </a>
        </>
      ) : (
        <p className="mt-8 text-slate-600">Pilih minimal 2 rumah di atas buat mulai membandingkan.</p>
      )}
    </div>
  );
}
