import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { BRAND } from '../data/brand';
import { fetchPublishedListings } from '../services/propertyService';
import { Listing } from '../types/property';
import { formatIDRCompact, formatIDRFull } from '../utils/formatters';
import { applySeoMetadata } from '../utils/seo';

// cicilan bulanan anuitas
const pmt = (loan: number, annualPct: number, years: number) => {
  const n = years * 12;
  const r = annualPct / 100 / 12;
  if (loan <= 0) return 0;
  if (r === 0) return loan / n;
  return (loan * r) / (1 - Math.pow(1 + r, -n));
};
const maxLoan = (payment: number, annualPct: number, years: number) => {
  const n = years * 12;
  const r = annualPct / 100 / 12;
  if (payment <= 0) return 0;
  if (r === 0) return payment * n;
  return (payment * (1 - Math.pow(1 + r, -n))) / r;
};

const num = (s: string) => Number(s.replace(/\D/g, '')) || 0;
const fmt = (s: string) => (s ? num(s).toLocaleString('id-ID') : '');

export function AffordabilityPage() {
  const { siteSettings } = useApp();
  const [income, setIncome] = useState('');
  const [debt, setDebt] = useState('');
  const [dp, setDp] = useState('');
  const [tenor, setTenor] = useState(20);
  const [rate, setRate] = useState(7.5);
  const [listings, setListings] = useState<Listing[]>([]);

  useEffect(() => {
    applySeoMetadata({
      title: `Mampu nggak? Cek rumah yang masuk kantong — ${siteSettings.site_name}`,
      description: 'Masukin gaji dan cicilan, lihat rumah mana yang masih nyaman buat kamu.',
    });
    fetchPublishedListings().then((d) => setListings(d.filter((l) => l.listing_type === 'Dijual'))).catch(() => {});
  }, [siteSettings]);

  const gaji = num(income);
  const comfy = Math.max(0, gaji * 0.3 - num(debt));
  const tight = Math.max(0, gaji * 0.4 - num(debt));
  const budgetPrice = maxLoan(comfy, rate, tenor) + num(dp);

  const rows = useMemo(
    () =>
      listings
        .map((l) => {
          const m = pmt(l.price - num(dp), rate, tenor);
          const status = m <= comfy ? 'nyaman' : m <= tight ? 'mepet' : 'jauh';
          return { l, m, status };
        })
        .sort((a, b) => a.l.price - b.l.price),
    [listings, dp, rate, tenor, comfy, tight]
  );

  const chip = {
    nyaman: 'bg-sage/15 text-sage',
    mepet: 'bg-amber-100 text-amber-800',
    jauh: 'bg-slate-100 text-slate-500',
  } as const;
  const chipText = { nyaman: 'Nyaman', mepet: 'Mepet', jauh: 'Di atas kemampuan' } as const;

  const field = 'mt-1 w-full min-h-[46px] px-3 bg-white border border-slate-300 rounded-lg font-normal';

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <h1 className="text-3xl sm:text-4xl text-forest">Mampu nggak?</h1>
      <p className="mt-2 text-slate-700">
        Isi data kamu, nanti kelihatan rumah mana yang masih nyaman. Hitungan ini tidak disimpan di mana pun.
      </p>

      <div className="mt-6 grid sm:grid-cols-2 gap-4">
        <label className="text-sm font-semibold text-slate-700">Penghasilan per bulan (Rp)
          <input inputMode="numeric" value={fmt(income)} onChange={(e) => setIncome(e.target.value)} placeholder="15.000.000" className={field} />
        </label>
        <label className="text-sm font-semibold text-slate-700">Cicilan lain per bulan (Rp)
          <input inputMode="numeric" value={fmt(debt)} onChange={(e) => setDebt(e.target.value)} placeholder="0" className={field} />
        </label>
        <label className="text-sm font-semibold text-slate-700">Dana DP yang ada (Rp)
          <input inputMode="numeric" value={fmt(dp)} onChange={(e) => setDp(e.target.value)} placeholder="100.000.000" className={field} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-semibold text-slate-700">Tenor
            <select value={tenor} onChange={(e) => setTenor(Number(e.target.value))} className={field}>
              {[10, 15, 20, 25].map((y) => <option key={y} value={y}>{y} tahun</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-700">Bunga %/thn
            <input type="number" step="0.1" min="0" value={rate} onChange={(e) => setRate(Number(e.target.value))} className={field} />
          </label>
        </div>
      </div>

      {gaji > 0 && (
        <>
          <div className="mt-8 rounded-2xl bg-forest text-cream p-6">
            <p className="text-xs font-bold uppercase tracking-widest text-clay-light">Perkiraan aman buat kamu</p>
            <p className="mt-2 font-display text-3xl">Rumah sampai {formatIDRCompact(budgetPrice)}</p>
            <p className="mt-2 text-sm text-cream/85">
              Cicilan nyaman sekitar {formatIDRFull(Math.round(comfy))} per bulan (30% penghasilan dikurangi cicilan lain).
            </p>
          </div>

          <div className="mt-6 space-y-3">
            {rows.length === 0 && <p className="text-slate-600">Belum ada listing dijual.</p>}
            {rows.map(({ l, m, status }) => (
              <Link key={l.id} to={`/properti/${l.slug}`} className="flex items-center gap-3 p-3 rounded-xl bg-white border border-forest/10 hover:border-clay">
                <img src={l.photos[0]} alt="" className="w-20 h-16 rounded-lg object-cover bg-slate-200" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-forest truncate">{l.title}</p>
                  <p className="text-sm text-slate-600">
                    {formatIDRCompact(l.price)} · cicilan ±{formatIDRFull(Math.round(m))}/bln
                  </p>
                </div>
                <span className={`shrink-0 text-xs font-bold px-2.5 py-1 rounded-full ${chip[status as keyof typeof chip]}`}>
                  {chipText[status as keyof typeof chipText]}
                </span>
              </Link>
            ))}
          </div>

          <p className="mt-6 text-xs text-slate-500 leading-relaxed">
            Ini perkiraan kasar pakai patokan umum cicilan 30% penghasilan (mepet sampai 40%). Persetujuan KPR tetap
            tergantung bank, riwayat kredit, dan kebijakan mereka. {BRAND.name} bisa bantu kamu nanya ke bank, tapi
            keputusan akhirnya di bank.
          </p>
        </>
      )}
    </div>
  );
}
