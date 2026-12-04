// Katalog furnitur "Coba tata sendiri": foto furnitur berlatar transparan (WebP) di public/staging/.
// `m` = lebar nyata furnitur dalam foto (meter), dipakai untuk menghitung ukuran otomatis dari jarak ke kamera
// (lihat utils/staging.ts). Varian (`variantOf`) adalah versi yang sudah dimiringkan untuk sudut foto tertentu;
// hanya dipakai oleh scene contoh dan tidak muncul di daftar tambah furnitur admin.

export type Kind =
  | 'sofa' | 'kursi' | 'meja' | 'karpet_bulat' | 'karpet_persegi' | 'tv' | 'kasur' | 'tanaman' | 'lampu'
  | 'sofa_0' | 'sofa_1' | 'tv_0' | 'kasur_2';

export interface FurnitureDef {
  label: string;
  src: string;
  /** tinggi / lebar gambar */
  ratio: number;
  /** lebar nyata (meter) */
  m: number;
  /** tampil di belakang furnitur lain (karpet) */
  back?: boolean;
  /** hanya satu furnitur per grup yang boleh terpasang (mis. satu karpet) */
  grp?: string;
  variantOf?: Kind;
}

const f = (n: string) => `/staging/${n}.webp`;

export const FURNITURE: Record<Kind, FurnitureDef> = {
  sofa: { label: 'Sofa', src: f('sofa'), ratio: 345 / 760, m: 2.2 },
  kursi: { label: 'Kursi santai', src: f('kursi'), ratio: 728 / 760, m: 0.85 },
  meja: { label: 'Meja kopi', src: f('meja'), ratio: 538 / 760, m: 1.0 },
  karpet_bulat: { label: 'Karpet bulat', src: f('karpet_bulat'), ratio: 324 / 760, m: 2.0, back: true, grp: 'karpet' },
  karpet_persegi: { label: 'Karpet motif', src: f('karpet_persegi'), ratio: 266 / 760, m: 2.4, back: true, grp: 'karpet' },
  tv: { label: 'Rak TV', src: f('tv'), ratio: 584 / 760, m: 1.6 },
  kasur: { label: 'Kasur + meja samping', src: f('kasur'), ratio: 434 / 760, m: 2.4 },
  tanaman: { label: 'Tanaman', src: f('tanaman'), ratio: 760 / 469, m: 0.6 },
  lampu: { label: 'Lampu lantai', src: f('lampu'), ratio: 760 / 296, m: 0.55 },
  sofa_0: { label: 'Sofa', src: f('sofa_0'), ratio: 389 / 760, m: 2.2, variantOf: 'sofa' },
  sofa_1: { label: 'Sofa', src: f('sofa_1'), ratio: 385 / 760, m: 2.2, variantOf: 'sofa' },
  tv_0: { label: 'Rak TV', src: f('tv_0'), ratio: 700 / 760, m: 1.6, variantOf: 'tv' },
  kasur_2: { label: 'Kasur + meja samping', src: f('kasur_2'), ratio: 475 / 760, m: 2.4, variantOf: 'kasur' },
};

/** Nama lama (katalog ilustrasi sebelumnya) supaya scene yang sudah tersimpan tetap terbaca. */
const LEGACY: Record<string, Kind> = {
  table: 'meja', chair: 'kursi', bed: 'kasur', plant: 'tanaman', lamp: 'lampu', rug: 'karpet_bulat',
};

export function getDef(kind: string): FurnitureDef | undefined {
  return FURNITURE[(LEGACY[kind] ?? kind) as Kind];
}

/** Furnitur yang bisa ditambahkan admin (tanpa varian). */
export const PALETTE_KINDS = (Object.keys(FURNITURE) as Kind[]).filter((k) => !FURNITURE[k].variantOf);
