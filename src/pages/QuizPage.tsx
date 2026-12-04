import { useEffect, useMemo, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { PropertyCard } from '../components/PropertyCard';
import { useApp } from '../context/AppContext';
import { BRAND } from '../data/brand';
import { fetchPublishedListings } from '../services/propertyService';
import { Listing, ListingType } from '../types/property';
import { applySeoMetadata } from '../utils/seo';
import { waLink } from '../utils/wa';

interface Opt<T> { label: string; value: T }

const BUDGET: Record<ListingType, Opt<number>[]> = {
  Dijual: [
    { label: 'Di bawah Rp 1 M', value: 1e9 },
    { label: 'Rp 1 – 2,5 M', value: 2.5e9 },
    { label: 'Rp 2,5 – 5 M', value: 5e9 },
    { label: 'Di atas Rp 5 M', value: Infinity },
  ],
  Disewa: [
    { label: 'Di bawah Rp 3 jt/bulan', value: 3e6 },
    { label: 'Rp 3 – 8 jt/bulan', value: 8e6 },
    { label: 'Rp 8 – 20 jt/bulan', value: 20e6 },
    { label: 'Di atas Rp 20 jt/bulan', value: Infinity },
  ],
};

const WHO: Opt<number>[] = [
  { label: 'Sendiri atau berdua', value: 1 },
  { label: 'Keluarga kecil (2 kamar)', value: 2 },
  { label: 'Keluarga besar (3 kamar+)', value: 3 },
];

const FOCUS: Record<string, { label: string; fac: string[] }> = {
  anak: { label: 'Aman buat anak', fac: ['Taman', 'Security 24 Jam', 'Bebas Banjir', 'CCTV'] },
  wfh: { label: 'Kerja dari rumah', fac: ['Internet / Wi-Fi', 'AC'] },
  kumpul: { label: 'Sering kumpul tamu', fac: ['Taman', 'Kolam Renang', 'Balkon', 'Kitchen Set'] },
  praktis: { label: 'Praktis dan mobile', fac: ['Akses Tol Dekat', 'Security 24 Jam', 'Smart Home'] },
};

const monthlyPrice = (l: Listing) => (l.rent_period === 'per tahun' ? l.price / 12 : l.price);

export function QuizPage() {
  const { siteSettings } = useApp();
  const [all, setAll] = useState<Listing[]>([]);
  const [step, setStep] = useState(0);
  const [type, setType] = useState<ListingType>('Dijual');
  const [budget, setBudget] = useState<Opt<number> | null>(null);
  const [who, setWho] = useState<Opt<number> | null>(null);
  const [focus, setFocus] = useState('');
  const [area, setArea] = useState('');

  useEffect(() => {
    applySeoMetadata({
      title: `Kuis: rumah yang cocok buat kamu — ${siteSettings.site_name}`,
      description: `Jawab 5 pertanyaan santai, ${BRAND.name} kurasi 3 rumah yang paling masuk akal buat kamu.`,
    });
    fetchPublishedListings().then(setAll).catch(() => setAll([]));
  }, [siteSettings]);

  const pool = useMemo(() => all.filter((l) => l.listing_type === type), [all, type]);
  const cities = useMemo(() => Array.from(new Set(pool.map((l) => l.city))).slice(0, 6), [pool]);

  const results = useMemo(() => {
    if (step < 5 || !budget || !who) return [];
    const facs = FOCUS[focus]?.fac ?? [];
    return pool
      .map((l) => {
        let score = 0;
        const why: string[] = [];
        const p = type === 'Disewa' ? monthlyPrice(l) : l.price;
        if (p <= budget.value) { score += 3; why.push('Masuk budget kamu'); }
        else if (p <= budget.value * 1.2) { score += 1; why.push('Sedikit di atas budget'); }
        else score -= 3;
        if (l.bedrooms >= who.value) { score += 2; why.push(`${l.bedrooms} kamar tidur, cukup buat ${who.label.toLowerCase()}`); }
        else score -= 2;
        const hit = l.facilities.filter((f) => facs.includes(f));
        score += hit.length;
        if (hit.length) why.push(`Ada ${hit.slice(0, 2).join(' dan ').toLowerCase()}`);
        if (area && area !== '*' && l.city === area) { score += 2; why.push(`Di ${l.city}`); }
        return { l, score, why };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }, [step, budget, who, focus, area, pool, type]);

  const reset = () => { setStep(0); setBudget(null); setWho(null); setFocus(''); setArea(''); };

  const summary = `Halo ${BRAND.name}, aku habis isi kuis. Aku cari rumah ${type.toLowerCase()}, budget ${budget?.label}, ${who?.label.toLowerCase()}, prioritas ${FOCUS[focus]?.label.toLowerCase()}, area ${area === '*' || !area ? 'mana aja' : area}. Boleh bantu carikan?`;

  const Choice = ({ label, onPick }: { label: string; onPick: () => void }) => (
    <button
      type="button"
      onClick={onPick}
      className="w-full text-left min-h-[52px] px-4 rounded-xl bg-white border border-slate-300 hover:border-clay hover:bg-clay/5 font-semibold text-slate-800 cursor-pointer"
    >
      {label}
    </button>
  );

  const questions = [
    { q: 'Kamu mau beli atau sewa?', body: (['Dijual', 'Disewa'] as ListingType[]).map((t) => (
      <Choice key={t} label={t === 'Dijual' ? 'Beli' : 'Sewa'} onPick={() => { setType(t); setBudget(null); setStep(1); }} />)) },
    { q: 'Budget kamu kira-kira?', body: BUDGET[type].map((o) => (
      <Choice key={o.label} label={o.label} onPick={() => { setBudget(o); setStep(2); }} />)) },
    { q: 'Siapa aja yang bakal tinggal di sana?', body: WHO.map((o) => (
      <Choice key={o.label} label={o.label} onPick={() => { setWho(o); setStep(3); }} />)) },
    { q: 'Yang paling penting buat kamu?', body: Object.entries(FOCUS).map(([k, v]) => (
      <Choice key={k} label={v.label} onPick={() => { setFocus(k); setStep(4); }} />)) },
    { q: 'Area yang kamu mau?', body: [...cities.map((c) => (
      <Choice key={c} label={c} onPick={() => { setArea(c); setStep(5); }} />)),
      <Choice key="*" label="Mana aja, yang penting cocok" onPick={() => { setArea('*'); setStep(5); }} />] },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <h1 className="text-3xl sm:text-4xl text-forest">Rumah yang cocok buat kamu</h1>

      {step < 5 ? (
        <div className="mt-6">
          <p className="text-xs font-bold uppercase tracking-widest text-clay">Pertanyaan {step + 1} dari 5</p>
          <h2 className="mt-2 text-2xl text-forest">{questions[step].q}</h2>
          <div className="mt-5 grid gap-3">{questions[step].body}</div>
          {step > 0 && (
            <button type="button" onClick={() => setStep(step - 1)} className="mt-5 text-sm text-slate-600 underline cursor-pointer">
              Kembali
            </button>
          )}
        </div>
      ) : (
        <div className="mt-6">
          {results.length === 0 ? (
            <p className="text-slate-700">Belum ada listing {type.toLowerCase()} yang bisa dicocokkan. Chat aku aja, nanti aku carikan.</p>
          ) : (
            <>
              <p className="text-slate-700">Ini {results.length} pilihan yang menurut aku paling masuk akal buat kamu:</p>
              <div className="mt-5 space-y-8">
                {results.map(({ l, why }, i) => (
                  <div key={l.id}>
                    <p className="font-display text-xl text-forest mb-2">Pilihan {i + 1}</p>
                    <PropertyCard listing={l} />
                    <ul className="mt-3 text-sm text-slate-700 space-y-1">
                      {why.map((w) => <li key={w}>• {w}</li>)}
                    </ul>
                    {l.isal_notes?.verdict && (
                      <p className="mt-2 text-sm italic text-forest">&ldquo;{l.isal_notes.verdict}&rdquo;</p>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={waLink(siteSettings.whatsapp_number, summary)} target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-2 min-h-[46px] px-5 bg-clay hover:bg-clay-dark text-white font-bold rounded-full">
              <MessageCircle className="w-4 h-4" /> Kirim hasil ke {BRAND.name}
            </a>
            <button type="button" onClick={reset} className="min-h-[46px] px-5 rounded-full border border-slate-300 font-semibold cursor-pointer">
              Ulangi kuis
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
