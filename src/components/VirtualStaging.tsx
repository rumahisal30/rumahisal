import { useMemo, useRef, useState } from 'react';
import { Download, Eye, MessageCircle, RotateCcw, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND } from '../data/brand';
import { getDef } from '../data/stagingFurniture';
import type { StagingItem, StagingScene } from '../types/property';
import { normalizeWhatsAppNumber } from '../utils/formatters';
import { DEFAULT_RATIO, itemWidth, yawMatrix, zIndexOf } from '../utils/staging';
import { StageItem } from './StageItem';

interface Props {
  /** Hanya scene yang sudah punya furnitur */
  scenes: StagingScene[];
  title: string;
}

const loadImg = (src: string, cors = false) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image();
    if (cors) img.crossOrigin = 'anonymous';
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('img'));
    img.src = src;
  });

/**
 * "Coba tata sendiri": posisi, ukuran, dan sudut furnitur dikunci oleh admin; pengunjung cukup memasang
 * dan melepas furnitur (jatuh masuk / terangkat keluar).
 */
export function VirtualStaging({ scenes, title }: Props) {
  const { siteSettings } = useApp();
  const [sceneIdx, setSceneIdx] = useState(0);
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [bulk, setBulk] = useState(false);
  const [peek, setPeek] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState('');
  const stageRef = useRef<HTMLDivElement>(null);

  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    []
  );

  const scene = scenes[Math.min(sceneIdx, scenes.length - 1)];
  if (!scene) return null;
  const ratio = scene.ratio ?? DEFAULT_RATIO;

  // Label tombol: "Kursi santai 1", "Kursi santai 2" kalau ada beberapa furnitur sejenis
  const labels = scene.items.map((it) => {
    const base = getDef(it.kind)?.label ?? it.kind;
    const same = scene.items.filter((o) => getDef(o.kind)?.label === base);
    return same.length > 1 ? `${base} ${same.indexOf(it) + 1}` : base;
  });

  const shownItems = scene.items.filter((it) => shown[it.id]);
  const allShown = scene.items.length > 0 && scene.items.every((it) => shown[it.id] || isLosingGroup(scene, it));

  /** Item yang kalah di grupnya saat "pasang semua" (mis. karpet kedua) dianggap tidak perlu terpasang. */
  function isLosingGroup(sc: StagingScene, it: StagingItem) {
    const g = getDef(it.kind)?.grp;
    return !!g && sc.items.find((o) => getDef(o.kind)?.grp === g) !== it;
  }

  const toggle = (id: string) => {
    setBulk(false);
    setShown((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      const g = getDef(scene.items.find((i) => i.id === id)?.kind ?? '')?.grp;
      if (next[id] && g) {
        scene.items.forEach((o) => {
          if (o.id !== id && getDef(o.kind)?.grp === g) next[o.id] = false;
        });
      }
      return next;
    });
  };

  const setAll = (on: boolean) => {
    setBulk(true);
    setShown(
      Object.fromEntries(scene.items.map((it) => [it.id, on && !isLosingGroup(scene, it)]))
    );
  };

  const switchScene = (i: number) => {
    setSceneIdx(i);
    setShown({});
    setBulk(false);
    setSaveErr('');
  };

  // Urutan animasi saat "pasang semua": karpet (di belakang) dulu
  const orderIndex = (it: StagingItem) =>
    [...scene.items].sort((p, q) => Number(!!getDef(q.kind)?.back) - Number(!!getDef(p.kind)?.back)).indexOf(it);

  /** Gambar foto + furnitur ke canvas, lalu simpan (atau bagikan di HP). */
  const save = async () => {
    if (saving || shownItems.length === 0) return;
    setSaving(true);
    setSaveErr('');
    const W = 1600;
    const H = Math.round(W * ratio);
    try {
      const bg = await loadImg(scene.photo, true);
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d')!;
      // crop ala object-cover supaya sama persis dengan yang terlihat di layar
      const k = Math.max(W / bg.naturalWidth, H / bg.naturalHeight);
      const sw = W / k;
      const sh = H / k;
      ctx.drawImage(bg, (bg.naturalWidth - sw) / 2, (bg.naturalHeight - sh) / 2, sw, sh, 0, 0, W, H);

      const ordered = [...shownItems].sort((p, q) => zIndexOf(p) - zIndexOf(q));
      for (const it of ordered) {
        const def = getDef(it.kind);
        if (!def) continue;
        const art = await loadImg(def.src);
        const w = itemWidth(it, scene.horizon, ratio) * W;
        const h = w * def.ratio;
        const { a, b } = yawMatrix(it.yaw, it.flip);

        ctx.save();
        ctx.translate(it.x * W, it.y * H);
        if (!def.back) {
          // bayangan lembut di bawah furnitur
          ctx.save();
          ctx.scale(1, Math.max(0.05, (h * 0.045) / (w * 0.46)));
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.46);
          g.addColorStop(0, 'rgba(20,20,20,0.38)');
          g.addColorStop(1, 'rgba(20,20,20,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, w * 0.46, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.transform(a, b, 0, 1, 0, 0);
        ctx.filter = 'brightness(0.97) saturate(0.94)';
        ctx.drawImage(art, -w / 2, -h, w, h);
        ctx.restore();
      }

      // cap kecil di pojok: bikin hasil gampang dikenali kalau dibagikan
      const mark = 'Ilustrasi · ditata di rumahisal.com';
      ctx.font = '600 26px sans-serif';
      const mw = ctx.measureText(mark).width + 36;
      ctx.fillStyle = 'rgba(246,240,228,0.92)';
      ctx.beginPath();
      ctx.roundRect(24, H - 68, mw, 44, 22);
      ctx.fill();
      ctx.fillStyle = '#1F3D2B';
      ctx.fillText(mark, 42, H - 38);

      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.92));
      if (!blob) throw new Error('blob');
      const file = new File([blob], 'tata-ruang-rumahisal.jpg', { type: 'image/jpeg' });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title });
        } catch {
          /* dibatalkan pengguna */
        }
      } else {
        const a2 = document.createElement('a');
        a2.href = URL.createObjectURL(blob);
        a2.download = file.name;
        a2.click();
        setTimeout(() => URL.revokeObjectURL(a2.href), 2000);
      }
    } catch {
      setSaveErr('Gambar ini belum bisa disimpan. Coba lagi, atau screenshot layarnya.');
    } finally {
      setSaving(false);
    }
  };

  const names = Array.from(
    new Set(shownItems.map((it) => (getDef(it.kind)?.label ?? it.kind).toLowerCase()))
  );
  const waHref = `https://wa.me/${normalizeWhatsAppNumber(siteSettings.whatsapp_number)}?text=${encodeURIComponent(
    `Halo ${BRAND.name}, aku iseng nata ${names.join(', ')} di "${title}". Menurut kamu ruangannya cocok nggak buat aku?`
  )}`;

  return (
    <section className="no-print mb-8 rounded-2xl bg-white border border-forest/10 p-4 sm:p-6">
      <h2 className="text-2xl text-forest">Coba tata sendiri</h2>
      <p className="text-sm text-slate-700 mt-1">
        Bayangin ruangan ini sudah kamu isi. Tap nama furnitur di bawah, dan lihat dia jatuh ke tempatnya. Tap lagi untuk mengangkatnya.
      </p>

      {scenes.length > 1 && (
        <div className="flex gap-2 overflow-x-auto mt-4 pb-1">
          {scenes.map((s, i) => (
            <button
              key={s.photo + i}
              type="button"
              onClick={() => switchScene(i)}
              aria-label={`Ruangan ${i + 1}`}
              className={`shrink-0 w-20 aspect-[4/3] rounded-lg overflow-hidden border-2 cursor-pointer ${
                i === sceneIdx ? 'border-clay' : 'border-transparent opacity-70'
              }`}
            >
              <img src={s.photo} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <div
        ref={stageRef}
        className="relative mt-3 rounded-xl overflow-hidden bg-slate-200 select-none"
        style={{ aspectRatio: `1 / ${ratio}` }}
      >
        <img
          src={scene.photo}
          alt="Ruangan kosong untuk ditata"
          crossOrigin="anonymous"
          referrerPolicy="no-referrer"
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
        <div style={{ visibility: peek ? 'hidden' : 'visible' }} className="absolute inset-0">
          {scene.items.map((it) => (
            <StageItem
              key={it.id}
              item={it}
              horizon={scene.horizon}
              ratio={ratio}
              shown={!!shown[it.id]}
              animate={!reducedMotion}
              delayMs={bulk ? orderIndex(it) * 260 : 0}
            />
          ))}
        </div>
        {shownItems.length === 0 && (
          <span className="absolute left-3 right-3 bottom-3 bg-cream/95 text-forest text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow pointer-events-none">
            Tap nama furnitur di bawah, dan lihat dia jatuh ke ruangan.
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setAll(!allShown)}
          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] text-sm font-semibold rounded-lg bg-clay text-white hover:bg-clay-dark cursor-pointer"
        >
          {allShown ? (
            <>
              <RotateCcw className="w-4 h-4" /> Kosongkan
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" /> Isi otomatis
            </>
          )}
        </button>
        <button
          type="button"
          aria-pressed={peek}
          onPointerDown={() => setPeek(true)}
          onPointerUp={() => setPeek(false)}
          onPointerLeave={() => setPeek(false)}
          onPointerCancel={() => setPeek(false)}
          onContextMenu={(e) => e.preventDefault()}
          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] text-sm font-semibold rounded-lg border border-slate-300 cursor-pointer select-none"
        >
          <Eye className="w-4 h-4" /> Tahan: lihat kosong
        </button>
        <button
          type="button"
          onClick={save}
          disabled={saving || shownItems.length === 0}
          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] text-sm font-semibold rounded-lg border border-slate-300 hover:border-clay disabled:opacity-40 cursor-pointer"
        >
          <Download className="w-4 h-4" /> {saving ? 'Menyimpan...' : 'Buat gambar'}
        </button>
      </div>

      <h3 className="mt-5 mb-2 text-sm font-bold text-forest">Tap furnitur untuk menaruhnya</h3>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-2.5">
        {scene.items.map((it, idx) => {
          const def = getDef(it.kind);
          const on = !!shown[it.id];
          return (
            <button
              key={it.id}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(it.id)}
              className={`min-h-[104px] flex flex-col items-center justify-between gap-1.5 p-2 rounded-2xl border-[1.5px] cursor-pointer transition-colors ${
                on ? 'bg-forest/10 border-clay' : 'bg-white border-forest/15 hover:border-clay'
              }`}
            >
              <span className="w-full h-[60px] flex items-center justify-center">
                {def && <img src={def.src} alt="" className="max-w-full max-h-[60px] w-auto h-auto" />}
              </span>
              <span className="text-xs font-semibold text-forest text-center">{labels[idx]}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {shownItems.length > 0 && (
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] text-sm font-bold text-white bg-clay hover:bg-clay-dark rounded-full"
          >
            <MessageCircle className="w-4 h-4" /> Tanya {BRAND.name} soal ini
          </a>
        )}
      </div>
      {saveErr && <p className="mt-2 text-sm text-clay">{saveErr}</p>}
      <p className="mt-3 text-xs text-slate-500">
        Ini ilustrasi untuk gambaran ide, bukan ukuran atau warna asli. Posisi dan perspektif furnitur hanya perkiraan.
      </p>
    </section>
  );
}
