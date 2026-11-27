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
  facilities: string[];
  photos: string[];
  youtube_url: string;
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
