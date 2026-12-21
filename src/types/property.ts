export type ListingType = 'Dijual' | 'Disewa';

export type PropertyType =
  | 'Rumah'
  | 'Apartemen'
  | 'Tanah'
  | 'Ruko'
  | 'Kost'
  | 'Gudang'
  | 'Villa';

export type RentPeriod = 'per bulan' | 'per tahun';

export type CertificateType = 'SHM' | 'HGB' | 'Strata' | 'Lainnya';

export type FurnishingType = 'unfurnished' | 'semi' | 'full';

export type ListingStatus = 'Draft' | 'Published' | 'Terjual/Tersewa';

/** Satu furnitur yang posisinya dikunci admin di foto ruangan kosong. */
export interface StagingItem {
  id: string;
  /** Jenis furnitur (kunci di data/stagingFurniture) */
  kind: string;
  /** Titik "kaki" furnitur di lantai, pecahan 0..1 dari lebar/tinggi foto (setelah crop 16:10) */
  x: number;
  y: number;
  /** Sudut mengikuti dinding, derajat (-60..60) */
  yaw: number;
  /** Pengali ukuran di atas ukuran otomatis (0.5..1.8) */
  size: number;
  flip: boolean;
  /** Lebar tetap (pecahan lebar foto). Kosong = dihitung otomatis dari jarak ke kamera. */
  w?: number;
}

export interface StagingScene {
  /** URL foto (bagian dari `photos`) */
  photo: string;
  /** Baris cakrawala (setinggi mata kamera), pecahan 0..1 dari tinggi foto. Dasar perhitungan ukuran per jarak. */
  horizon: number;
  /** Tinggi/lebar foto. Kosong = 16:10 dengan crop. Diisi otomatis oleh editor admin. */
  ratio?: number;
  items: StagingItem[];
}

export interface IsalHotspot {
  photo: number; // index foto (0 = foto pertama)
  x: number; // posisi 0-100 (%)
  y: number; // posisi 0-100 (%)
  label: string;
  note: string;
  tone?: 'good' | 'watch';
}

export interface IsalNotes {
  verdict: string; // 1-2 kalimat, suara Isal sendiri
  good: string[];
  watch: string[];
  fit_for: string;
  hotspots?: IsalHotspot[];
}

export interface Listing {
  id: string;
  slug: string;
  title: string;
  description: string;
  listing_type: ListingType;
  property_type: PropertyType;
  price: number;
  rent_period: RentPeriod | null;
  province: string;
  city: string;
  district: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  land_area: number;
  building_area: number;
  bedrooms: number;
  bathrooms: number;
  floors: number;
  carport: number;
  certificate: CertificateType;
  furnishing: FurnishingType;
  /** Arah hadap bangunan (arah depan rumah menghadap). Kosong = tidak diisi. */
  facing?: FacingDirection | '';
  facilities: string[];
  photos: string[];
  youtube_url: string;
  isal_notes?: IsalNotes | null;
  /** Foto ruangan kosong yang bisa ditata pengunjung, lengkap dengan posisi furnitur yang dikunci admin */
  staging_scenes: StagingScene[];
  status: ListingStatus;
  featured: boolean;
  views_count: number;
  whatsapp_clicks: number;
  meta_title: string;
  meta_description: string;
  created_at: string;
  updated_at: string;
}

export interface SiteSettings {
  id: number;
  site_name: string;
  tagline: string;
  whatsapp_number: string;
  phone_number: string;
  email: string;
  office_address: string;
  instagram_url: string;
  facebook_url: string;
  youtube_url: string;
  tiktok_url: string;
  logo_url: string;
  about_text: string;
  updated_at?: string;
}

export interface ListingFilters {
  listingType?: ListingType | '';
  propertyType?: PropertyType | '';
  location?: string;
  minPrice?: number | '';
  maxPrice?: number | '';
  minBedrooms?: number | '';
  minLandArea?: number | '';
  minBuildingArea?: number | '';
  sort?: 'newest' | 'cheapest' | 'expensive';
}

export const PROPERTY_TYPES: PropertyType[] = [
  'Rumah',
  'Apartemen',
  'Tanah',
  'Ruko',
  'Kost',
  'Gudang',
  'Villa',
];

export type FacingDirection =
  | 'Utara'
  | 'Timur Laut'
  | 'Timur'
  | 'Tenggara'
  | 'Selatan'
  | 'Barat Daya'
  | 'Barat'
  | 'Barat Laut';

export const FACING_DIRECTIONS: FacingDirection[] = [
  'Utara',
  'Timur Laut',
  'Timur',
  'Tenggara',
  'Selatan',
  'Barat Daya',
  'Barat',
  'Barat Laut',
];

export const CERTIFICATE_TYPES: CertificateType[] = [
  'SHM',
  'HGB',
  'Strata',
  'Lainnya',
];

export const FACILITIES_OPTIONS: string[] = [
  'AC',
  'Kolam Renang',
  'Security 24 Jam',
  'CCTV',
  'Garasi',
  'Taman',
  'Water Heater',
  'Kitchen Set',
  'Balkon',
  'Gym / Fitness',
  'Akses Tol Dekat',
  'Bebas Banjir',
  'Internet / Wi-Fi',
  'Smart Home',
];

export const INDONESIAN_PROVINCES: string[] = [
  'DKI Jakarta',
  'Jawa Barat',
  'Banten',
  'Bali',
  'Jawa Timur',
  'DI Yogyakarta',
  'Jawa Tengah',
  'Sumatera Utara',
  'Sulawesi Selatan',
  'Kepulauan Riau',
];

export type LeadStatus = 'baru' | 'dihubungi' | 'selesai';
export type LeadSource = 'kabari' | 'kuis';

/** Calon pembeli dari formulir "Kabari aku kalau ada rumah yang cocok". */
export interface Lead {
  id: string;
  created_at: string;
  name: string;
  /** Nomor WhatsApp, sudah dinormalisasi (62...) */
  whatsapp: string;
  budget: string;
  area: string;
  note: string;
  source: LeadSource;
  listing_slug: string;
  status: LeadStatus;
}

export type LeadInput = Pick<Lead, 'name' | 'whatsapp' | 'budget' | 'area' | 'note' | 'source' | 'listing_slug'>;
