import { useState } from 'react';
import { Check, Maximize2, TriangleAlert, X } from 'lucide-react';
import type { IsalNotes } from '../types/property';
import { BRAND } from '../data/brand';

interface PhotoProps {
  src: string;
  alt: string;
  index: number;
  total: number;
  notes?: IsalNotes | null;
  onExpand: () => void;
}

interface LightboxProps {
  src: string;
  alt: string;
  index: number;
  notes?: IsalNotes | null;
}

/** Bingkai tempat admin menaruh titik (16:10, object-cover). Dipakai untuk memetakan titik ke foto utuh. */
const FRAME_ASPECT = 16 / 10;

/**
 * Foto layar penuh dengan titik Catatan Isal. Titik disimpan terhadap bingkai 16:10 yang terpotong (object-cover),
 * sedangkan di layar penuh foto tampil utuh (object-contain), jadi posisinya dihitung ulang mengikuti rasio foto.
 */
export function IsalLightboxPhoto({ src, alt, index, notes }: LightboxProps) {
  const spots = (notes?.hotspots ?? []).filter((h) => h.photo === index);
  const [aspect, setAspect] = useState(0); // lebar / tinggi foto asli
  const [open, setOpen] = useState<number | null>(null);
  const active = open !== null ? spots[open] : null;

  const toFull = (x: number, y: number) => {
    if (!aspect) return { x, y };
    if (aspect > FRAME_ASPECT) {
      const vw = FRAME_ASPECT / aspect; // bagian lebar foto yang terlihat di bingkai
      return { x: ((1 - vw) / 2 + (x / 100) * vw) * 100, y };
    }
    const vh = aspect / FRAME_ASPECT; // bagian tinggi foto yang terlihat di bingkai
    return { x, y: ((1 - vh) / 2 + (y / 100) * vh) * 100 };
  };

  return (
    <div className="relative inline-block max-w-full">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onLoad={(e) => {
          const img = e.currentTarget;
          if (img.naturalHeight) setAspect(img.naturalWidth / img.naturalHeight);
        }}
        className="block max-h-[75vh] max-w-full object-contain rounded-lg"
      />

      {aspect > 0 &&
        spots.map((h, i) => {
          const watch = h.tone === 'watch';
          const pos = toFull(h.x, h.y);
          return (
            <button
              key={i}
              type="button"
              aria-label={`Catatan ${BRAND.name}: ${h.label}`}
              onClick={() => setOpen(open === i ? null : i)}
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 cursor-pointer"
            >
              {open !== i && (
                <span className={`absolute inset-0 rounded-full animate-ping ${watch ? 'bg-clay/60' : 'bg-white/70'}`} />
              )}
              <span
                className={`relative flex items-center justify-center w-9 h-9 m-1 rounded-full border-2 border-white shadow-lg text-white ${
                  watch ? 'bg-clay' : 'bg-sage'
                } ${open === i ? 'scale-110' : ''} transition-transform`}
              >
                {watch ? <TriangleAlert className="w-4 h-4" /> : <Check className="w-4 h-4" />}
              </span>
            </button>
          );
        })}

      {aspect > 0 && spots.length > 0 && !active && (
        <span className="absolute top-3 left-3 bg-cream/95 text-forest text-xs font-semibold px-3 py-1.5 rounded-full shadow pointer-events-none">
          Tap titiknya, ada catatan {BRAND.name}
        </span>
      )}

      {active && (
        <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-sm bg-cream rounded-xl p-4 shadow-xl">
          <button
            type="button"
            aria-label="Tutup catatan"
            onClick={() => setOpen(null)}
            className="absolute top-2 right-2 p-1 text-slate-500 hover:text-forest cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <p className="text-xs font-bold uppercase tracking-wide text-clay">{active.label}</p>
          <p className="mt-1 text-sm text-slate-800 leading-relaxed pr-5">{active.note}</p>
        </div>
      )}
    </div>
  );
}

/** Foto utama dengan titik interaktif: tap titik untuk baca catatan Isal di spot itu. */
export function IsalPhoto({ src, alt, index, total, notes, onExpand }: PhotoProps) {
  const spots = (notes?.hotspots ?? []).filter((h) => h.photo === index);
  const [open, setOpen] = useState<number | null>(null);
  const active = open !== null ? spots[open] : null;

  return (
    <div className="relative aspect-[16/10] bg-slate-200 rounded-2xl overflow-hidden">
      <img src={src} alt={alt} referrerPolicy="no-referrer" className="w-full h-full object-cover" />

      {spots.map((h, i) => {
        const watch = h.tone === 'watch';
        return (
          <button
            key={i}
            type="button"
            aria-label={`Catatan Isal: ${h.label}`}
            onClick={() => setOpen(open === i ? null : i)}
            style={{ left: `${h.x}%`, top: `${h.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-9 h-9 cursor-pointer"
          >
            {open !== i && (
              <span className={`absolute inset-0 rounded-full animate-ping ${watch ? 'bg-clay/60' : 'bg-white/70'}`} />
            )}
            <span
              className={`relative flex items-center justify-center w-9 h-9 rounded-full border-2 border-white shadow-lg text-white ${
                watch ? 'bg-clay' : 'bg-sage'
              } ${open === i ? 'scale-110' : ''} transition-transform`}
            >
              {watch ? <TriangleAlert className="w-4 h-4" /> : <Check className="w-4 h-4" />}
            </span>
          </button>
        );
      })}

      {spots.length > 0 && !active && (
        <span className="absolute top-3 left-3 bg-cream/95 text-forest text-xs font-semibold px-3 py-1.5 rounded-full shadow">
          Tap titiknya, ada catatan {BRAND.name}
        </span>
      )}

      {active && (
        <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-sm bg-cream rounded-xl p-4 shadow-xl">
          <button
            type="button"
            aria-label="Tutup catatan"
            onClick={() => setOpen(null)}
            className="absolute top-2 right-2 p-1 text-slate-500 hover:text-forest cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <p className="text-xs font-bold uppercase tracking-wide text-clay">{active.label}</p>
          <p className="mt-1 text-sm text-slate-800 leading-relaxed pr-5">{active.note}</p>
        </div>
      )}

      <button
        type="button"
        onClick={onExpand}
        aria-label="Perbesar foto"
        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 bg-black/70 text-white text-xs font-mono-num px-3 py-1.5 rounded-lg cursor-pointer"
        style={{ display: active ? 'none' : undefined }}
      >
        <Maximize2 className="w-3.5 h-3.5" />
        {index + 1} / {total}
      </button>
    </div>
  );
}

/** Kartu "Kata Isal": penilaian jujur per listing. */
export function IsalNotesCard({ notes }: { notes: IsalNotes }) {
  return (
    <section className="mb-8 rounded-2xl bg-forest text-cream p-6 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-widest text-clay-light">Kata {BRAND.name} soal rumah ini</p>
      <p className="mt-3 font-display text-xl sm:text-2xl leading-snug">&ldquo;{notes.verdict}&rdquo;</p>

      <div className="mt-6 grid sm:grid-cols-2 gap-6">
        <div>
          <h3 className="text-sm font-bold text-cream flex items-center gap-2">
            <Check className="w-4 h-4 text-clay-light" /> Yang aku suka
          </h3>
          <ul className="mt-2 space-y-1.5 text-sm text-cream/85">
            {notes.good.map((g) => (
              <li key={g}>• {g}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-bold text-cream flex items-center gap-2">
            <TriangleAlert className="w-4 h-4 text-clay-light" /> Yang perlu kamu pikirin
          </h3>
          <ul className="mt-2 space-y-1.5 text-sm text-cream/85">
            {notes.watch.map((w) => (
              <li key={w}>• {w}</li>
            ))}
          </ul>
        </div>
      </div>

      {notes.fit_for && (
        <p className="mt-6 pt-5 border-t border-cream/20 text-sm">
          <span className="font-bold text-clay-light">Cocok buat: </span>
          {notes.fit_for}
        </p>
      )}
    </section>
  );
}
