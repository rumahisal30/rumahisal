import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { Check, Trash2, TriangleAlert } from 'lucide-react';
import type { IsalHotspot, IsalNotes } from '../types/property';

interface Props {
  /** Foto listing (urutan sama dengan galeri; indeks foto dipakai oleh titik) */
  photos: string[];
  value: IsalNotes | null;
  onChange: (next: IsalNotes | null) => void;
}

const toLines = (text: string) =>
  text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

const round1 = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

const fieldCls =
  'w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest bg-white';

/**
 * Formulir Catatan Isal untuk satu listing: kesimpulan, yang bagus, yang perlu dipikirin,
 * cocok untuk siapa, dan titik di foto. Semua kosong = listing tanpa Catatan Isal.
 */
export function IsalNotesEditor({ photos, value, onChange }: Props) {
  const [verdict, setVerdict] = useState(value?.verdict ?? '');
  // Teks mentah disimpan lokal supaya baris kosong saat mengetik tidak hilang
  const [goodText, setGoodText] = useState((value?.good ?? []).join('\n'));
  const [watchText, setWatchText] = useState((value?.watch ?? []).join('\n'));
  const [fitFor, setFitFor] = useState(value?.fit_for ?? '');

  const [photoIdx, setPhotoIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<number | null>(null);

  const hotspots: IsalHotspot[] = value?.hotspots ?? [];

  const emit = (next: {
    verdict?: string;
    goodText?: string;
    watchText?: string;
    fitFor?: string;
    hotspots?: IsalHotspot[];
  }) => {
    const v = next.verdict ?? verdict;
    const good = toLines(next.goodText ?? goodText);
    const watch = toLines(next.watchText ?? watchText);
    const fit = next.fitFor ?? fitFor;
    const spots = next.hotspots ?? hotspots;
    const empty = !v.trim() && !good.length && !watch.length && !fit.trim() && !spots.length;
    onChange(
      empty
        ? null
        : {
            verdict: v.trim(),
            good,
            watch,
            fit_for: fit.trim(),
            hotspots: spots.length ? spots : undefined,
          }
    );
  };

  const setSpots = (spots: IsalHotspot[]) => emit({ hotspots: spots });

  const patchSpot = (i: number, patch: Partial<IsalHotspot>) =>
    setSpots(hotspots.map((h, idx) => (idx === i ? { ...h, ...patch } : h)));

  const removeSpot = (i: number) => {
    setSpots(hotspots.filter((_, idx) => idx !== i));
    setSelected(null);
  };

  const pointFromEvent = (clientX: number, clientY: number) => {
    const rect = stageRef.current!.getBoundingClientRect();
    return {
      x: round1(clamp(((clientX - rect.left) / rect.width) * 100, 0, 100)),
      y: round1(clamp(((clientY - rect.top) / rect.height) * 100, 0, 100)),
    };
  };

  const addSpotAt = (clientX: number, clientY: number) => {
    const p = pointFromEvent(clientX, clientY);
    const next = [...hotspots, { photo: photoIdx, x: p.x, y: p.y, label: '', note: '', tone: 'good' as const }];
    setSpots(next);
    setSelected(next.length - 1);
  };

  const onDotDown = (e: PointerEvent<HTMLButtonElement>, i: number) => {
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = i;
    setSelected(i);
  };

  const onDotMove = (e: PointerEvent<HTMLButtonElement>, i: number) => {
    if (dragRef.current !== i) return;
    patchSpot(i, pointFromEvent(e.clientX, e.clientY));
  };

  const spotsOnPhoto = hotspots
    .map((h, i) => ({ h, i }))
    .filter(({ h }) => h.photo === photoIdx);

  return (
    <div className="space-y-5">
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          Kesimpulan Isal (1-2 kalimat, pakai suara sendiri)
        </label>
        <textarea
          value={verdict}
          onChange={(e) => {
            setVerdict(e.target.value);
            emit({ verdict: e.target.value });
          }}
          rows={2}
          maxLength={300}
          placeholder="Contoh: Rumah yang jujur dan siap huni, tapi parkirnya sempit."
          className={fieldCls}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Yang aku suka (satu poin per baris)
          </label>
          <textarea
            value={goodText}
            onChange={(e) => {
              setGoodText(e.target.value);
              emit({ goodText: e.target.value });
            }}
            rows={5}
            className={fieldCls}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Yang perlu kamu pikirin (satu poin per baris)
          </label>
          <textarea
            value={watchText}
            onChange={(e) => {
              setWatchText(e.target.value);
              emit({ watchText: e.target.value });
            }}
            rows={5}
            className={fieldCls}
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">Cocok buat</label>
        <input
          type="text"
          value={fitFor}
          onChange={(e) => {
            setFitFor(e.target.value);
            emit({ fitFor: e.target.value });
          }}
          maxLength={200}
          placeholder="Contoh: Pasangan muda dengan satu anak, budget KPR sekitar 3 juta/bulan"
          className={`${fieldCls} min-h-[44px]`}
        />
      </div>

      {/* Titik di foto */}
      <div className="border-t border-slate-200 pt-4 space-y-3">
        <div>
          <h4 className="text-sm font-bold text-forest">Titik di foto (opsional)</h4>
          <p className="text-xs text-slate-500">
            Pilih foto, lalu klik di foto untuk menambah titik. Seret titik untuk memindahkan. Hijau =
            yang bagus, terakota = yang perlu dipikirkan. Urutan foto mengikuti galeri, jadi atur
            urutan foto dulu sebelum menaruh titik.
          </p>
        </div>

        {photos.length === 0 ? (
          <p className="text-xs text-slate-500">Unggah foto properti dulu untuk menaruh titik.</p>
        ) : (
          <>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {photos.map((url, i) => (
                <button
                  key={`${url}-${i}`}
                  type="button"
                  onClick={() => {
                    setPhotoIdx(i);
                    setSelected(null);
                  }}
                  className={`relative shrink-0 w-20 aspect-[4/3] rounded-lg overflow-hidden border-2 cursor-pointer ${
                    i === photoIdx ? 'border-clay' : 'border-transparent opacity-70'
                  }`}
                  aria-label={`Foto ${i + 1}`}
                >
                  <img src={url} alt="" className="w-full h-full object-cover" />
                  <span className="absolute bottom-0.5 left-0.5 bg-black/70 text-white text-[10px] px-1 rounded">
                    {i + 1}
                  </span>
                </button>
              ))}
            </div>

            <div
              ref={stageRef}
              onClick={(e) => {
                if (e.target === e.currentTarget) addSpotAt(e.clientX, e.clientY);
              }}
              className="relative aspect-[16/10] rounded-xl overflow-hidden bg-slate-200 cursor-crosshair select-none"
            >
              <img
                src={photos[photoIdx]}
                alt={`Foto ${photoIdx + 1}`}
                draggable={false}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              />
              {spotsOnPhoto.map(({ h, i }) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Titik: ${h.label || 'tanpa judul'}`}
                  onPointerDown={(e) => onDotDown(e, i)}
                  onPointerMove={(e) => onDotMove(e, i)}
                  onPointerUp={() => (dragRef.current = null)}
                  onPointerCancel={() => (dragRef.current = null)}
                  onClick={(e) => e.stopPropagation()}
                  style={{ left: `${h.x}%`, top: `${h.y}%`, touchAction: 'none' }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full border-2 border-white shadow-lg text-white flex items-center justify-center cursor-grab active:cursor-grabbing ${
                    h.tone === 'watch' ? 'bg-clay' : 'bg-sage'
                  } ${selected === i ? 'ring-2 ring-forest ring-offset-2' : ''}`}
                >
                  {h.tone === 'watch' ? (
                    <TriangleAlert className="w-4 h-4" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                </button>
              ))}
            </div>
          </>
        )}

        {hotspots.length > 0 && (
          <div className="space-y-3">
            {hotspots.map((h, i) => (
              <div
                key={i}
                className={`rounded-xl border p-3 space-y-2 ${
                  selected === i ? 'border-clay bg-clay/5' : 'border-slate-200'
                }`}
                onFocus={() => {
                  setSelected(i);
                  if (h.photo !== photoIdx && h.photo < photos.length) setPhotoIdx(h.photo);
                }}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600">Foto {h.photo + 1}</span>
                  <select
                    value={h.tone ?? 'good'}
                    onChange={(e) => patchSpot(i, { tone: e.target.value as 'good' | 'watch' })}
                    className="min-h-[36px] px-2 text-xs border border-slate-200 rounded-lg bg-white"
                    aria-label="Jenis titik"
                  >
                    <option value="good">Bagus</option>
                    <option value="watch">Perlu dipikirkan</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => removeSpot(i)}
                    aria-label="Hapus titik"
                    className="ml-auto min-h-[36px] min-w-[36px] flex items-center justify-center rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <input
                  type="text"
                  value={h.label}
                  maxLength={40}
                  onChange={(e) => patchSpot(i, { label: e.target.value })}
                  placeholder="Judul singkat, mis. Atap dan plafon"
                  className={`${fieldCls} min-h-[40px]`}
                />
                <textarea
                  value={h.note}
                  maxLength={280}
                  rows={2}
                  onChange={(e) => patchSpot(i, { note: e.target.value })}
                  placeholder="Catatan Isal di spot ini"
                  className={fieldCls}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---- Penyesuaian titik saat urutan foto di admin berubah ----

/** Foto dipindah dari indeks `from` ke `to` (splice): sesuaikan indeks foto tiap titik. */
export function remapHotspotsOnMove(
  spots: IsalHotspot[],
  from: number,
  to: number
): IsalHotspot[] {
  return spots.map((h) => {
    const i = h.photo;
    let next = i;
    if (i === from) next = to;
    else if (from < to && i > from && i <= to) next = i - 1;
    else if (from > to && i >= to && i < from) next = i + 1;
    return next === i ? h : { ...h, photo: next };
  });
}

/** Foto dihapus: titik pada foto itu ikut dihapus, indeks sesudahnya digeser. */
export function remapHotspotsOnRemove(spots: IsalHotspot[], removed: number): IsalHotspot[] {
  return spots
    .filter((h) => h.photo !== removed)
    .map((h) => (h.photo > removed ? { ...h, photo: h.photo - 1 } : h));
}
