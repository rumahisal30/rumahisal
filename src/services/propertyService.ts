import { DEFAULT_SITE_SETTINGS, SEED_LISTINGS } from '../data/seedListings';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  Lead,
  LeadInput,
  LeadStatus,
  Listing,
  ListingFilters,
  ListingStatus,
  SiteSettings,
} from '../types/property';
import { slugify } from '../utils/formatters';

// In-memory preview store ONLY used when Supabase env vars are not configured yet
let previewListings: Listing[] = [...SEED_LISTINGS];
let previewSettings: SiteSettings = { ...DEFAULT_SITE_SETTINGS };
let previewLeads: Lead[] = [];

export async function fetchPublishedListings(filters?: ListingFilters): Promise<Listing[]> {
  let items: Listing[] = [];

  if (supabase && isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .eq('status', 'Published')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }
    items = (data || []) as Listing[];
  } else {
    items = previewListings.filter((l) => l.status === 'Published');
  }

  return applyListingFilters(items, filters);
}

export function applyListingFilters(items: Listing[], filters?: ListingFilters): Listing[] {
  if (!filters) return items;

  let result = [...items];

  if (filters.listingType) {
    result = result.filter((item) => item.listing_type === filters.listingType);
  }
  if (filters.propertyType) {
    result = result.filter((item) => item.property_type === filters.propertyType);
  }
  if (filters.location && filters.location.trim() !== '') {
    const q = filters.location.trim().toLowerCase();
    result = result.filter(
      (item) =>
        item.city.toLowerCase().includes(q) ||
        item.district.toLowerCase().includes(q) ||
        item.province.toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q)
    );
  }
  if (typeof filters.minPrice === 'number' && filters.minPrice > 0) {
    result = result.filter((item) => item.price >= (filters.minPrice as number));
  }
  if (typeof filters.maxPrice === 'number' && filters.maxPrice > 0) {
    result = result.filter((item) => item.price <= (filters.maxPrice as number));
  }
  if (typeof filters.minBedrooms === 'number' && filters.minBedrooms > 0) {
    result = result.filter((item) => item.bedrooms >= (filters.minBedrooms as number));
  }
  if (typeof filters.minLandArea === 'number' && filters.minLandArea > 0) {
    result = result.filter((item) => item.land_area >= (filters.minLandArea as number));
  }
  if (typeof filters.minBuildingArea === 'number' && filters.minBuildingArea > 0) {
    result = result.filter((item) => item.building_area >= (filters.minBuildingArea as number));
  }

  if (filters.sort === 'cheapest') {
    result.sort((a, b) => a.price - b.price);
  } else if (filters.sort === 'expensive') {
    result.sort((a, b) => b.price - a.price);
  } else {
    result.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  return result;
}

export async function fetchListingBySlug(slug: string): Promise<Listing | null> {
  if (supabase && isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .eq('slug', slug)
      .eq('status', 'Published')
      .maybeSingle();

    if (error) throw new Error(error.message);
    return (data as Listing) || null;
  }

  return (
    previewListings.find((l) => l.slug === slug && l.status === 'Published') || null
  );
}

export async function fetchSimilarListings(listing: Listing): Promise<Listing[]> {
  const all = await fetchPublishedListings();
  const candidates = all.filter((item) => item.id !== listing.id);
  const scored = candidates.map((item) => {
    let score = 0;
    if (item.city.toLowerCase() === listing.city.toLowerCase()) score += 3;
    if (item.property_type === listing.property_type) score += 2;
    if (item.listing_type === listing.listing_type) score += 1;
    return { item, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 3).map((s) => s.item);
}

export async function trackListingView(slug: string): Promise<void> {
  // Browser otomatis (Selenium, Puppeteer, dll.) tidak dihitung
  if (typeof navigator !== 'undefined' && navigator.webdriver) return;
  // Satu kali per tab per listing per hari; penyaringan per IP dilakukan di database
  const key = `rumahisal:view:${slug}:${new Date().toISOString().slice(0, 10)}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch {
    /* sessionStorage tidak tersedia: lanjut saja, database yang menyaring */
  }
  if (supabase && isSupabaseConfigured) {
    await supabase.rpc('increment_listing_view', { p_slug: slug });
    return;
  }
  previewListings = previewListings.map((l) =>
    l.slug === slug ? { ...l, views_count: l.views_count + 1 } : l
  );
}

export async function trackWhatsAppClick(slug: string): Promise<void> {
  if (supabase && isSupabaseConfigured) {
    await supabase.rpc('increment_whatsapp_click', { p_slug: slug });
    return;
  }
  previewListings = previewListings.map((l) =>
    l.slug === slug ? { ...l, whatsapp_clicks: l.whatsapp_clicks + 1 } : l
  );
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  if (supabase && isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (!error && data) {
      return data as SiteSettings;
    }
  }
  return previewSettings;
}

// ============================================================================
// Admin Operations (Require Authenticated Admin when Supabase is configured)
// ============================================================================

export async function fetchAllListingsAdmin(): Promise<Listing[]> {
  if (supabase && isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data || []) as Listing[];
  }
  return [...previewListings].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export type ListingInput = Omit<
  Listing,
  'id' | 'views_count' | 'whatsapp_clicks' | 'created_at' | 'updated_at'
>;

export async function createListingAdmin(input: ListingInput): Promise<Listing> {
  const uniqueSlug = input.slug || `${slugify(input.title)}-${Date.now().toString().slice(-4)}`;

  if (supabase && isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('listings')
      .insert([{ ...input, slug: uniqueSlug }])
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as Listing;
  }

  const now = new Date().toISOString();
  const created: Listing = {
    ...input,
    slug: uniqueSlug,
    id: `local-${Date.now()}`,
    views_count: 0,
    whatsapp_clicks: 0,
    created_at: now,
    updated_at: now,
  };
  previewListings = [created, ...previewListings];
  return created;
}

export async function updateListingAdmin(
  id: string,
  input: Partial<ListingInput>
): Promise<Listing> {
  if (supabase && isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('listings')
      .update(input)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as Listing;
  }

  let updatedItem: Listing | null = null;
  previewListings = previewListings.map((item) => {
    if (item.id === id) {
      updatedItem = { ...item, ...input, updated_at: new Date().toISOString() };
      return updatedItem;
    }
    return item;
  });

  if (!updatedItem) throw new Error('Listing tidak ditemukan.');
  return updatedItem;
}

export async function updateListingStatusAdmin(
  id: string,
  status: ListingStatus
): Promise<void> {
  await updateListingAdmin(id, { status });
}

export async function deleteListingAdmin(id: string): Promise<void> {
  if (supabase && isSupabaseConfigured) {
    const { error } = await supabase.from('listings').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  previewListings = previewListings.filter((item) => item.id !== id);
}

export async function duplicateListingAdmin(listing: Listing): Promise<Listing> {
  const { id: _id, views_count: _v, whatsapp_clicks: _w, created_at: _c, updated_at: _u, ...rest } =
    listing;
  return createListingAdmin({
    ...rest,
    title: `${listing.title} (Salinan)`,
    slug: `${slugify(listing.title)}-salinan-${Date.now().toString().slice(-4)}`,
    status: 'Draft',
    featured: false,
  });
}

export async function uploadPropertyPhoto(file: File): Promise<string> {
  if (supabase && isSupabaseConfigured) {
    const ext = file.name.split('.').pop() || 'webp';
    const filePath = `listings/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage
      .from('property-images')
      .upload(filePath, file, {
        cacheControl: '31536000',
        upsert: false,
        contentType: file.type,
      });

    if (error) throw new Error(error.message);
    const { data } = supabase.storage.from('property-images').getPublicUrl(filePath);
    return data.publicUrl;
  }

  // In preview mode without Supabase configured, read compressed file as data URL
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

export async function updateSiteSettingsAdmin(
  settings: Partial<SiteSettings>
): Promise<SiteSettings> {
  if (supabase && isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('site_settings')
      .upsert({ id: 1, ...settings })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as SiteSettings;
  }

  previewSettings = { ...previewSettings, ...settings, updated_at: new Date().toISOString() };
  return previewSettings;
}

// ============================================================================
// Calon pembeli (leads)
// ============================================================================

/** Publik: hanya menambah. Tidak ada select, jadi pengunjung tidak bisa membaca data orang lain. */
export async function submitLead(input: LeadInput): Promise<void> {
  if (supabase && isSupabaseConfigured) {
    const { error } = await supabase.from('leads').insert({ ...input, status: 'baru' });
    if (error) throw new Error(error.message);
    return;
  }
  previewLeads = [
    { ...input, id: `lead-${Date.now()}`, created_at: new Date().toISOString(), status: 'baru' },
    ...previewLeads,
  ];
}

export async function fetchLeadsAdmin(): Promise<Lead[]> {
  if (supabase && isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as Lead[];
  }
  return [...previewLeads];
}

export async function updateLeadStatusAdmin(id: string, status: LeadStatus): Promise<void> {
  if (supabase && isSupabaseConfigured) {
    const { error } = await supabase.from('leads').update({ status }).eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  previewLeads = previewLeads.map((l) => (l.id === id ? { ...l, status } : l));
}

export async function deleteLeadAdmin(id: string): Promise<void> {
  if (supabase && isSupabaseConfigured) {
    const { error } = await supabase.from('leads').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  previewLeads = previewLeads.filter((l) => l.id !== id);
}
