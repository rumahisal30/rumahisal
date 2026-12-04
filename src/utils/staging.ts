import { getDef } from '../data/stagingFurniture';
import type { StagingItem } from '../types/property';

/** Tinggi lensa kamera dari lantai (meter) — asumsi foto properti diambil setinggi dada/mata. */
export const CAMERA_HEIGHT_M = 1.5;
/** Tinggi/lebar panggung bila foto belum diketahui rasionya (16:10). */
export const DEFAULT_RATIO = 0.625;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Lebar furnitur sebagai pecahan lebar foto, dihitung dari jarak ke kamera: titik lantai di baris foto `y`
 * berjarak ∝ 1 / (y - horizon), jadi ukuran di foto ∝ (y - horizon). `ratio` = tinggi/lebar foto.
 */
export function widthFraction(kind: string, size: number, y: number, horizon: number, ratio = DEFAULT_RATIO): number {
  const def = getDef(kind);
  if (!def) return 0;
  const depth = Math.max(0.02, y - horizon);
  return clamp((def.m * size * depth * ratio) / CAMERA_HEIGHT_M, 0.03, 0.7);
}

/** Lebar akhir: nilai tetap `w` (mis. scene contoh) kalau ada, kalau tidak dihitung otomatis. */
export function itemWidth(item: StagingItem, horizon: number, ratio = DEFAULT_RATIO): number {
  return typeof item.w === 'number' ? item.w : widthFraction(item.kind, item.size, item.y, horizon, ratio);
}

/** Matriks affine sudut (yaw): menyempitkan lebar dan memiringkan sisi jauh. Dipakai sama di CSS dan canvas. */
export function yawMatrix(yaw: number, flip: boolean): { a: number; b: number } {
  const a = Math.cos((yaw * Math.PI) / 180) * (flip ? -1 : 1);
  const b = Math.tan((yaw * 0.3 * Math.PI) / 180) * a;
  return { a, b };
}

/** Urutan tumpukan: furnitur yang titik kakinya lebih bawah tampil di depan; karpet paling belakang. */
export function zIndexOf(item: StagingItem): number {
  return getDef(item.kind)?.back ? 1 : Math.round(item.y * 1000) + 10;
}

export function newItemId(): string {
  return `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
