import { useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { getDef, PALETTE_KINDS, type Kind } from '../data/stagingFurniture';
import type { StagingItem, StagingScene } from '../types/property';
import { DEFAULT_RATIO, newItemId } from '../utils/staging';
import { StageItem } from './StageItem';

interface Props {
  scene: StagingScene;
  onChange: (next: StagingScene) => void;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Admin menaruh furnitur sekali per foto ruangan kosong: tentukan garis cakrawala, taruh "kaki"
 * furnitur di lantai, atur sudut mengikuti dinding. Ukuran dihitung otomatis dari jarak ke kamera.
 */
export function StagingSceneEditor({ scene, onChange }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: string; dx: number; dy: number } | null>(null);

  const selected = scene.items.find((i) => i.id === selectedId) || null;
  const ratio = scene.ratio ?? DEFAULT_RATIO;

  const setItems = (items: StagingItem[]) => onChange({ ...scene, items });
  const patchItem = (id: string, patch: Partial<StagingItem>) =>
    setItems(
      scene.items.map((i) =>
        i.id === id ? { ...i, ...patch, ...('size' in patch ? { w: undefined } : null) } : i
      )
    );

  const addItem = (kind: Kind) => {
    const item: StagingItem = {
      id: newItemId(),
      kind,
      x: 0.5,
      y: clamp(scene.horizon + 0.3, 0.3, 0.92),
      yaw: 0,
      size: 1,
      flip: false,
    };
    setItems([...scene.items, item]);
    setSelectedId(item.id);
  };

  const removeSelected = () => {
    if (!selected) return;
    setItems(scene.items.filter((i) => i.id !== selected.id));
    setSelectedId(null);
  };

  const minY = (h: number) => clamp(h + 0.03, 0, 0.98);

  const onDown = (e: PointerEvent<HTMLDivElement>, it: StagingItem) => {
    const stage = stageRef.current;
    if (!stage) return;
    const r = stage.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      id: it.id,
      dx: (e.clientX - r.left) / r.width - it.x,
      dy: (e.clientY - r.top) / r.height - it.y,
    };
    setSelectedId(it.id);
    e.preventDefault();
  };

  const onMove = (e: PointerEvent<HTMLDivElement>, it: StagingItem) => {
    const d = dragRef.current;
    const stage = stageRef.current;
    if (!d || !stage || d.id !== it.id) return;
    const r = stage.getBoundingClientRect();
    patchItem(it.id, {
      x: clamp((e.clientX - r.left) / r.width - d.dx, 0.02, 0.98),
      y: clamp((e.clientY - r.top) / r.height - d.dy, minY(scene.horizon), 0.98),
    });
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>, it: StagingItem) => {
    const step = e.shiftKey ? 0.04 : 0.01;
    if (e.key === 'ArrowLeft') patchItem(it.id, { x: clamp(it.x - step, 0.02, 0.98) });
    else if (e.key === 'ArrowRight') patchItem(it.id, { x: clamp(it.x + step, 0.02, 0.98) });
    else if (e.key === 'ArrowUp') patchItem(it.id, { y: clamp(it.y - step, minY(scene.horizon), 0.98) });
    else if (e.key === 'ArrowDown') patchItem(it.id, { y: clamp(it.y + step, minY(scene.horizon), 0.98) });
    else if (e.key === 'Delete' || e.key === 'Backspace') removeSelected();
    else return;
    e.preventDefault();
  };

  const labelFor = (it: StagingItem) => {
    const base = getDef(it.kind)?.label ?? it.kind;
    const same = scene.items.filter((o) => getDef(o.kind)?.label === base);
    return same.length > 1 ? `${base} ${same.indexOf(it) + 1}` : base;
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
          <span>Garis cakrawala (setinggi lensa kamera)</span>
          <span className="font-mono-num text-slate-500">{Math.round(scene.horizon * 100)}%</span>
        </label>
        <input
          type="range"
          min={10}
          max={75}
          step={1}
          value={Math.round(scene.horizon * 100)}
          onChange={(e) => onChange({ ...scene, horizon: Number(e.target.value) / 100 })}
          className="w-full accent-[#B5532F]"
          aria-label="Garis cakrawala"
        />
        <p className="text-[11px] text-slate-500 mt-1">
          Geser sampai garis putus-putus sejajar pertemuan dinding jauh dengan atap atau setinggi mata kamera.
          Ini dasar ukuran otomatis: makin dekat ke garis, furnitur makin kecil.
        </p>
      </div>

      <div
        ref={stageRef}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) setSelectedId(null);
        }}
        className="relative rounded-xl overflow-hidden bg-slate-200 select-none"
        style={{ aspectRatio: `1 / ${ratio}` }}
      >
        <img
          src={scene.photo}
          alt="Foto ruangan kosong"
          referrerPolicy="no-referrer"
          draggable={false}
          onLoad={(e) => {
            // Panggung mengikuti rasio asli foto (tanpa crop); disimpan di scene supaya pengunjung melihat hal yang sama
            const img = e.currentTarget;
            if (!img.naturalWidth) return;
            const r = Math.round((img.naturalHeight / img.naturalWidth) * 1000) / 1000;
            if (!scene.ratio || Math.abs(scene.ratio - r) > 0.002) onChange({ ...scene, ratio: r });
          }}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
        <div
          className="absolute left-0 right-0 border-t-2 border-dashed border-white/80 pointer-events-none"
          style={{ top: `${scene.horizon * 100}%`, zIndex: 0, boxShadow: '0 0 0 1px rgba(0,0,0,.25)' }}
        />
        {scene.items.map((it) => (
          <StageItem
            key={it.id}
            item={it}
            horizon={scene.horizon}
            ratio={ratio}
            shown
            animate={false}
            interactive
            selected={it.id === selectedId}
            label={labelFor(it)}
            onPointerDown={(e) => onDown(e, it)}
            onPointerMove={(e) => onMove(e, it)}
            onPointerUp={() => (dragRef.current = null)}
            onKeyDown={(e) => onKey(e, it)}
            onFocus={() => setSelectedId(it.id)}
          />
        ))}
        {scene.items.length === 0 && (
          <span className="absolute top-3 left-3 bg-cream/95 text-forest text-xs font-semibold px-3 py-1.5 rounded-full shadow pointer-events-none">
            Tambah furnitur dari daftar di bawah, lalu seret ke lantai
          </span>
        )}
      </div>

      <div>
        <p className="text-xs font-semibold text-slate-700 mb-2">Tambah furnitur ke ruangan ini</p>
        <div className="flex flex-wrap gap-2">
          {PALETTE_KINDS.map((k: Kind) => {
            const def = getDef(k)!;
            return (
              <button
                key={k}
                type="button"
                onClick={() => addItem(k)}
                className="flex flex-col items-center gap-1 w-24 p-2 rounded-xl bg-cream hover:bg-clay/10 border border-forest/10 cursor-pointer"
              >
                <span className="w-full h-11 flex items-center justify-center">
                  <img src={def.src} alt="" className="max-w-full max-h-11 w-auto h-auto" />
                </span>
                <span className="text-[11px] font-semibold text-forest text-center leading-tight">{def.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {selected ? (
        <div className="rounded-xl border border-clay/40 bg-clay/5 p-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold text-forest">{labelFor(selected)}</p>
            <button
              type="button"
              onClick={removeSelected}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 text-xs font-semibold rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Hapus
            </button>
          </div>
          <div>
            <label className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>Sudut mengikuti dinding</span>
              <span className="font-mono-num text-slate-500">{selected.yaw}°</span>
            </label>
            <input
              type="range"
              min={-60}
              max={60}
              step={1}
              value={selected.yaw}
              onChange={(e) => patchItem(selected.id, { yaw: Number(e.target.value) })}
              className="w-full accent-[#B5532F]"
              aria-label="Sudut"
            />
          </div>
          <div>
            <label className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>Penyesuaian ukuran (di atas ukuran otomatis)</span>
              <span className="font-mono-num text-slate-500">{selected.size.toFixed(2)}×</span>
            </label>
            <input
              type="range"
              min={0.5}
              max={1.8}
              step={0.05}
              value={selected.size}
              onChange={(e) => patchItem(selected.id, { size: Number(e.target.value) })}
              className="w-full accent-[#B5532F]"
              aria-label="Ukuran"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-forest cursor-pointer">
            <input
              type="checkbox"
              checked={selected.flip}
              onChange={() => patchItem(selected.id, { flip: !selected.flip })}
              className="w-4 h-4 accent-[#B5532F]"
            />
            Balik arah gambar
          </label>
        </div>
      ) : (
        scene.items.length > 0 && (
          <p className="text-xs text-slate-500">
            Klik furnitur di foto untuk mengatur sudut dan ukurannya. Titik kaki furnitur harus di lantai.
          </p>
        )
      )}
    </div>
  );
}
