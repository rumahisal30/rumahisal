import { useState } from 'react';
import type { FormEvent } from 'react';
import { CheckCircle2, Loader2, MessageCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND } from '../data/brand';
import { submitLead } from '../services/propertyService';
import type { LeadSource } from '../types/property';
import { normalizeWhatsAppNumber } from '../utils/formatters';

interface Props {
  source?: LeadSource;
  /** Slug listing terkait (opsional), supaya Isal tahu rumah apa yang diminati */
  listingSlug?: string;
}

const BUDGETS = [
  'Di bawah Rp300 juta',
  'Rp300 – 500 juta',
  'Rp500 – 800 juta',
  'Rp800 juta – 1,2 miliar',
  'Di atas Rp1,2 miliar',
  'Belum tahu',
];

const LAST_KEY = 'rumahisal:lead-last';
const COOLDOWN_MS = 60_000;

const fieldCls =
  'w-full min-h-[48px] px-4 py-3 text-[15px] bg-white border border-forest/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-clay';

/**
 * Formulir "Kabari aku kalau ada rumah yang cocok". Data masuk ke tabel `leads` (publik hanya bisa menambah).
 * Perlindungan spam ringan: kolom jebakan (honeypot) dan jeda 1 menit per browser.
 */
export function LeadForm({ source = 'kabari', listingSlug = '' }: Props) {
  const { siteSettings } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [budget, setBudget] = useState('');
  const [area, setArea] = useState('');
  const [note, setNote] = useState('');
  const [trap, setTrap] = useState(''); // honeypot: manusia tidak melihat kolom ini
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [doneName, setDoneName] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = name.trim();
    const digits = normalizeWhatsAppNumber(phone);
    if (!cleanName) return setError('Isi namamu dulu ya.');
    if (!/^[0-9]{9,16}$/.test(digits)) return setError('Nomor WhatsApp kelihatannya belum benar. Contoh: 0812 3456 7890.');

    // Bot biasanya mengisi semua kolom: pura-pura berhasil, tanpa menyimpan apa pun
    if (trap) {
      setDoneName(cleanName);
      return;
    }

    try {
      const last = Number(localStorage.getItem(LAST_KEY) || 0);
      if (Date.now() - last < COOLDOWN_MS) {
        return setError('Barusan sudah terkirim. Tunggu semenit kalau mau kirim lagi.');
      }
    } catch {
      /* localStorage tidak tersedia: lanjut saja */
    }

    setBusy(true);
    try {
      await submitLead({
        name: cleanName.slice(0, 80),
        whatsapp: digits,
        budget,
        area: area.trim().slice(0, 120),
        note: note.trim().slice(0, 500),
        source,
        listing_slug: listingSlug,
      });
      try {
        localStorage.setItem(LAST_KEY, String(Date.now()));
      } catch {
        /* abaikan */
      }
      setDoneName(cleanName);
    } catch {
      setError(`Belum berhasil terkirim. Coba lagi, atau chat ${BRAND.name} langsung lewat WhatsApp.`);
    } finally {
      setBusy(false);
    }
  };

  if (doneName) {
    const waHref = `https://wa.me/${normalizeWhatsAppNumber(siteSettings.whatsapp_number)}?text=${encodeURIComponent(
      `Halo ${BRAND.name}, aku ${doneName}. Barusan aku isi formulir di rumahisal.com.`
    )}`;
    return (
      <div className="text-center py-4" role="status">
        <CheckCircle2 className="w-10 h-10 text-sage mx-auto" />
        <h3 className="mt-3 font-display text-2xl text-forest">Makasih, {doneName}!</h3>
        <p className="mt-2 text-slate-700">
          Aku kabari lewat WhatsApp kalau ada rumah yang cocok. Kalau mau ngobrol sekarang, langsung chat aja.
        </p>
        <a
          href={waHref}
          target="_blank"
          rel="noreferrer"
          className="mt-5 inline-flex items-center gap-2 min-h-[48px] px-6 bg-clay hover:bg-clay-dark text-white text-[15px] font-semibold rounded-full transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          Chat {BRAND.name}
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="lead-name" className="block text-sm font-semibold text-forest mb-1.5">
            Nama
          </label>
          <input
            id="lead-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            autoComplete="name"
            className={fieldCls}
          />
        </div>
        <div>
          <label htmlFor="lead-phone" className="block text-sm font-semibold text-forest mb-1.5">
            Nomor WhatsApp
          </label>
          <input
            id="lead-phone"
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={20}
            autoComplete="tel"
            placeholder="0812 3456 7890"
            className={fieldCls}
          />
        </div>
        <div>
          <label htmlFor="lead-budget" className="block text-sm font-semibold text-forest mb-1.5">
            Kira-kira budget kamu <span className="font-normal text-slate-500">(boleh dikosongkan)</span>
          </label>
          <select
            id="lead-budget"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className={fieldCls}
          >
            <option value="">Pilih</option>
            {BUDGETS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="lead-area" className="block text-sm font-semibold text-forest mb-1.5">
            Area yang kamu mau <span className="font-normal text-slate-500">(boleh dikosongkan)</span>
          </label>
          <input
            id="lead-area"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            maxLength={120}
            placeholder="Contoh: Padalarang, Cimahi"
            className={fieldCls}
          />
        </div>
      </div>

      <div>
        <label htmlFor="lead-note" className="block text-sm font-semibold text-forest mb-1.5">
          Cerita singkat soal rumah impianmu <span className="font-normal text-slate-500">(boleh dikosongkan)</span>
        </label>
        <textarea
          id="lead-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="Contoh: 2 kamar tidur, dekat stasiun, mau KPR"
          className={fieldCls}
        />
      </div>

      {/* Kolom jebakan untuk bot, disembunyikan dari manusia dan pembaca layar */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', height: 0, overflow: 'hidden' }}>
        <label>
          Jangan diisi
          <input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
        </label>
      </div>

      {error && (
        <p role="alert" className="text-sm text-clay font-medium">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="inline-flex items-center justify-center gap-2 min-h-[52px] px-8 bg-clay hover:bg-clay-dark text-white text-[16px] font-semibold rounded-full transition-colors disabled:opacity-60 cursor-pointer"
      >
        {busy && <Loader2 className="w-4 h-4 animate-spin" />}
        {busy ? 'Mengirim...' : `Kabari aku, ${BRAND.name}`}
      </button>
      <p className="text-xs text-slate-500">
        Nomormu cuma dipakai {BRAND.name} untuk menghubungi soal rumah, dan nggak dibagikan ke pihak lain.
      </p>
    </form>
  );
}
