import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND, SURVEY_DAYS, SURVEY_SLOTS } from '../data/brand';
import { fetchListingBySlug } from '../services/propertyService';
import { applySeoMetadata } from '../utils/seo';
import { waLink } from '../utils/wa';

export function SurveyPage() {
  const { siteSettings } = useApp();
  const [params] = useSearchParams();
  const slug = params.get('rumah');
  const [listingTitle, setListingTitle] = useState('');
  const [free, setFree] = useState('');
  const [date, setDate] = useState<Date | null>(null);
  const [slot, setSlot] = useState('');
  const [name, setName] = useState('');
  const [note, setNote] = useState('');

  const days = useMemo(
    () =>
      Array.from({ length: SURVEY_DAYS }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() + i + 1);
        return d;
      }),
    []
  );

  useEffect(() => {
    applySeoMetadata({
      title: `Survey bareng ${BRAND.name} — ${siteSettings.site_name}`,
      description: `Pilih jadwal survey rumah bareng ${BRAND.name}. Ditemenin, dicatat plus minusnya, tanpa tekanan buat beli.`,
    });
  }, [siteSettings]);

  useEffect(() => {
    if (!slug) return;
    fetchListingBySlug(slug).then((l) => l && setListingTitle(l.title)).catch(() => {});
  }, [slug]);

  const target = listingTitle || free.trim();
  const ready = !!(date && slot && name.trim());
  const dateText = date?.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }) ?? '';
  const message =
    `Halo ${BRAND.name}, aku ${name.trim()} mau survey bareng.` +
    (target ? `\nRumah/area: ${target}` : '') +
    `\nJadwal: ${dateText}, jam ${slot}` +
    (note.trim() ? `\nCatatan: ${note.trim()}` : '') +
    `\nBisa ya?`;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <h1 className="text-3xl sm:text-4xl text-forest">Survey bareng {BRAND.name}</h1>
      <p className="mt-2 text-slate-700">
        Pilih waktu yang enak buat kamu. Ini permintaan jadwal, nanti aku konfirmasi lewat WhatsApp.
      </p>

      {slug && listingTitle ? (
        <p className="mt-5 rounded-xl bg-white border border-forest/10 px-4 py-3 text-sm">
          Rumah yang mau dilihat: <b className="text-forest">{listingTitle}</b>
        </p>
      ) : (
        <label className="block mt-5 text-sm font-semibold text-slate-700">
          Rumah atau area yang mau dilihat (boleh dikosongkan)
          <input
            value={free}
            onChange={(e) => setFree(e.target.value)}
            placeholder="Contoh: daerah Cimahi, 3 kamar"
            className="mt-1 w-full min-h-[46px] px-3 bg-white border border-slate-300 rounded-lg font-normal"
          />
        </label>
      )}

      <h2 className="mt-8 text-xl text-forest">1. Pilih tanggal</h2>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
        {days.map((d) => {
          const on = date?.toDateString() === d.toDateString();
          return (
            <button
              key={d.toISOString()}
              type="button"
              onClick={() => setDate(d)}
              className={`shrink-0 w-16 py-2 rounded-xl border text-center cursor-pointer ${
                on ? 'bg-forest text-cream border-forest' : 'bg-white border-slate-300 text-slate-800'
              }`}
            >
              <span className="block text-[11px] uppercase">{d.toLocaleDateString('id-ID', { weekday: 'short' })}</span>
              <span className="block text-lg font-bold">{d.getDate()}</span>
              <span className="block text-[11px]">{d.toLocaleDateString('id-ID', { month: 'short' })}</span>
            </button>
          );
        })}
      </div>

      <h2 className="mt-6 text-xl text-forest">2. Pilih jam</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {SURVEY_SLOTS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSlot(s)}
            className={`px-5 min-h-[44px] rounded-full border text-sm font-semibold cursor-pointer ${
              slot === s ? 'bg-clay text-white border-clay' : 'bg-white border-slate-300 text-slate-800'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <h2 className="mt-6 text-xl text-forest">3. Kenalan dikit</h2>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Nama kamu"
        className="mt-3 w-full min-h-[46px] px-3 bg-white border border-slate-300 rounded-lg"
      />
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Ada yang mau aku perhatiin pas survey? (opsional)"
        rows={3}
        className="mt-3 w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
      />

      <button
        type="button"
        disabled={!ready}
        onClick={() => window.open(waLink(siteSettings.whatsapp_number, message), '_blank')}
        className="mt-6 inline-flex items-center gap-2 min-h-[48px] px-6 bg-clay hover:bg-clay-dark disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-full cursor-pointer"
      >
        <CalendarCheck className="w-5 h-5" /> Kirim ke {BRAND.name} lewat WhatsApp
      </button>
      {!ready && <p className="mt-2 text-xs text-slate-500">Pilih tanggal, jam, dan isi nama dulu.</p>}
    </div>
  );
}
