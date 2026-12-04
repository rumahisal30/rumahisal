import { useEffect, useState } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { getDef } from '../data/stagingFurniture';
import type { StagingItem } from '../types/property';
import { itemWidth, yawMatrix, zIndexOf } from '../utils/staging';

interface Props {
  item: StagingItem;
  horizon: number;
  /** Tinggi/lebar foto latar (dipakai untuk ukuran otomatis dan jarak jatuh) */
  ratio: number;
  /** Terpasang di ruangan. false = sedang/sudah diangkat keluar. */
  shown: boolean;
  /** Animasi masuk/keluar (dimatikan di admin dan saat pengunjung memilih kurangi gerakan) */
  animate?: boolean;
  delayMs?: number;
  // khusus editor admin
  interactive?: boolean;
  selected?: boolean;
  label?: string;
  onPointerDown?: (e: PointerEvent<HTMLDivElement>) => void;
  onPointerMove?: (e: PointerEvent<HTMLDivElement>) => void;
  onPointerUp?: () => void;
  onKeyDown?: (e: KeyboardEvent<HTMLDivElement>) => void;
  onFocus?: () => void;
}

type Phase = 'hidden' | 'in' | 'idle' | 'out';

/**
 * Satu furnitur di atas foto. Posisi dikunci: titik kaki (x, y), lebar otomatis dari jarak ke kamera
 * (atau lebar tetap), dan sudut dari `yaw`. Saat dipasang furnitur jatuh dari atas, saat dilepas terangkat dan memudar.
 */
export function StageItem({
  item,
  horizon,
  ratio,
  shown,
  animate = true,
  delayMs = 0,
  interactive = false,
  selected = false,
  label,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onKeyDown,
  onFocus,
}: Props) {
  const def = getDef(item.kind);
  const [phase, setPhase] = useState<Phase>(shown ? 'idle' : 'hidden');

  useEffect(() => {
    setPhase((p) => {
      if (!animate) return shown ? 'idle' : 'hidden';
      if (shown) return p === 'hidden' || p === 'out' ? 'in' : p;
      return p === 'in' || p === 'idle' ? 'out' : p;
    });
  }, [shown, animate]);

  if (!def || phase === 'hidden') return null;

  const w = itemWidth(item, horizon, ratio);
  const heightFrac = (w * def.ratio) / ratio;
  // jarak jatuh dalam persen tinggi furnitur sendiri: cukup untuk mulai dari luar tepi atas foto
  const fall = (item.y / Math.max(heightFrac, 0.01) + 0.2) * 100;
  const { a, b } = yawMatrix(item.yaw, item.flip);
  const tilted = item.yaw !== 0 || item.flip;

  const animClass = phase === 'in' ? 'stage-in' : phase === 'out' ? 'stage-out' : undefined;
  const animStyle: CSSProperties = {
    ['--fall' as string]: `${fall}%`,
    animationDelay: phase === 'in' || phase === 'out' ? `${delayMs}ms` : undefined,
  };

  return (
    <div
      data-stage-item={item.id}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? label ?? def.label : undefined}
      aria-hidden={interactive ? undefined : !shown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
      className={interactive ? 'cursor-grab active:cursor-grabbing focus:outline-none' : undefined}
      style={{
        position: 'absolute',
        left: `${item.x * 100}%`,
        top: `${item.y * 100}%`,
        width: `${w * 100}%`,
        aspectRatio: `1 / ${def.ratio}`,
        transform: 'translate(-50%, -100%)',
        zIndex: zIndexOf(item),
        pointerEvents: interactive ? 'auto' : 'none',
        touchAction: interactive ? 'none' : undefined,
        outline: selected ? '2px dashed #B5532F' : 'none',
        outlineOffset: 4,
      }}
    >
      <div
        className={animClass}
        style={{ ...animStyle, width: '100%', height: '100%' }}
        onAnimationEnd={() =>
          setPhase((p) => (p === 'in' ? 'idle' : p === 'out' ? 'hidden' : p))
        }
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            transformOrigin: '50% 100%',
            transform: tilted ? `matrix(${a}, ${b}, 0, 1, 0, 0)` : undefined,
          }}
        >
          {!def.back && (
            <div
              style={{
                position: 'absolute',
                left: '3%',
                right: '3%',
                bottom: '-2%',
                height: '9%',
                background:
                  'radial-gradient(ellipse at center, rgba(20,20,20,0.38) 0%, rgba(20,20,20,0) 70%)',
                filter: 'blur(2px)',
                zIndex: 0,
              }}
            />
          )}
          <img
            src={def.src}
            alt=""
            draggable={false}
            style={{
              position: 'relative',
              zIndex: 1,
              display: 'block',
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              filter: 'brightness(0.97) saturate(0.94)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
