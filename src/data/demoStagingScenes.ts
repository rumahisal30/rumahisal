import type { StagingItem, StagingScene } from '../types/property';

// Contoh scene "Coba tata sendiri" untuk mode preview: tiga ruangan kosong dengan posisi, ukuran, dan sudut
// furnitur yang sudah disetel manual (varian gambar dimiringkan sesuai sudut foto). Nilai: [kiri, kaki, lebar, kind].
// Semuanya pecahan dari lebar/tinggi foto penuh (rasio 4:3).
type Row = [number, number, number, string];
const ROOMS: { photo: string; rows: Record<string, Row> }[] = [
  {
    photo: '/staging/gland-1.jpg',
    rows: {
      karpet_bulat: [0.1228, 0.9878, 0.4145, 'karpet_bulat'],
      karpet_persegi: [0.0862, 0.9838, 0.4876, 'karpet_persegi'],
      sofa: [0.043, 0.745, 0.2941, 'sofa_0'],
      meja: [0.2248, 0.865, 0.1704, 'meja'],
      kursi: [0.4465, 0.89, 0.207, 'kursi'],
      tv: [0.6169, 0.735, 0.1761, 'tv_0'],
      tanaman: [0.7916, 0.89, 0.1568, 'tanaman'],
      lampu: [0.3436, 0.715, 0.0827, 'lampu'],
    },
  },
  {
    photo: '/staging/gland-2.jpg',
    rows: {
      karpet_bulat: [0.2572, 0.9753, 0.4056, 'karpet_bulat'],
      karpet_persegi: [0.2214, 0.9713, 0.4772, 'karpet_persegi'],
      sofa: [0.54, 0.705, 0.26, 'sofa_1'],
      tv: [0.0514, 0.77, 0.2373, 'tv'],
      meja: [0.3675, 0.905, 0.185, 'meja'],
      kursi: [0.6512, 0.915, 0.2175, 'kursi'],
      tanaman: [0.421, 0.675, 0.088, 'tanaman'],
      lampu: [0.8323, 0.725, 0.0854, 'lampu'],
    },
  },
  {
    photo: '/staging/gland-3.jpg',
    rows: {
      karpet_bulat: [0.2104, 0.9578, 0.3792, 'karpet_bulat'],
      karpet_persegi: [0.177, 0.9541, 0.4461, 'karpet_persegi'],
      kasur: [0.5782, 0.75, 0.3637, 'kasur_2'],
      kursi: [0.3486, 0.9, 0.2027, 'kursi'],
      tanaman: [0.1612, 0.85, 0.1376, 'tanaman'],
      lampu: [0.4306, 0.72, 0.0788, 'lampu'],
    },
  },
];

export const GLAND_DEMO_SCENES: StagingScene[] = ROOMS.map((room, ri) => ({
  photo: room.photo,
  horizon: 0.45,
  ratio: 0.75,
  items: Object.entries(room.rows).map(([key, [left, bottom, w, kind]]): StagingItem => ({
    id: `gl${ri}-${key}`,
    kind,
    x: left + w / 2,
    y: bottom,
    yaw: 0,
    size: 1,
    flip: false,
    w,
  })),
}));
