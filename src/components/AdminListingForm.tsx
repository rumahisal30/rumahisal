import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  GripVertical,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import { MapPinPicker } from './MapPinPicker';
import {
  createListingAdmin,
  ListingInput,
  updateListingAdmin,
  uploadPropertyPhoto,
} from '../services/propertyService';
import {
  CERTIFICATE_TYPES,
  CertificateType,
  FACILITIES_OPTIONS,
  FurnishingType,
  INDONESIAN_PROVINCES,
  Listing,
  ListingStatus,
  ListingType,
  PROPERTY_TYPES,
  PropertyType,
  RentPeriod,
} from '../types/property';
import { slugify } from '../utils/formatters';
import { compressImageFile } from '../utils/imageCompression';

interface AdminListingFormProps {
  initialListing?: Listing | null;
  onSaved: (saved: Listing) => void;
  onCancel: () => void;
}

export function AdminListingForm({
  initialListing,
  onSaved,
  onCancel,
}: AdminListingFormProps) {
  const isEditing = Boolean(initialListing);

  const [title, setTitle] = useState(initialListing?.title || '');
  const [slug, setSlug] = useState(initialListing?.slug || '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initialListing));
  const [description, setDescription] = useState(initialListing?.description || '');
  const [listingType, setListingType] = useState<ListingType>(
    initialListing?.listing_type || 'Dijual'
  );
  const [propertyType, setPropertyType] = useState<PropertyType>(
    initialListing?.property_type || 'Rumah'
  );
  const [price, setPrice] = useState<string>(
    initialListing?.price ? String(initialListing.price) : ''
  );
  const [rentPeriod, setRentPeriod] = useState<RentPeriod>(
    initialListing?.rent_period || 'per tahun'
  );

  const [province, setProvince] = useState(initialListing?.province || 'DKI Jakarta');
  const [city, setCity] = useState(initialListing?.city || '');
  const [district, setDistrict] = useState(initialListing?.district || '');
  const [address, setAddress] = useState(initialListing?.address || '');
  const [latitude, setLatitude] = useState<number | null>(
    initialListing?.latitude ?? -6.2088
  );
  const [longitude, setLongitude] = useState<number | null>(
    initialListing?.longitude ?? 106.8456
  );

  const [landArea, setLandArea] = useState<string>(
    String(initialListing?.land_area ?? 0)
  );
  const [buildingArea, setBuildingArea] = useState<string>(
    String(initialListing?.building_area ?? 0)
  );
  const [bedrooms, setBedrooms] = useState<string>(
    String(initialListing?.bedrooms ?? 0)
  );
  const [bathrooms, setBathrooms] = useState<string>(
    String(initialListing?.bathrooms ?? 0)
  );
  const [floors, setFloors] = useState<string>(String(initialListing?.floors ?? 1));
  const [carport, setCarport] = useState<string>(String(initialListing?.carport ?? 0));

  const [certificate, setCertificate] = useState<CertificateType>(
    initialListing?.certificate || 'SHM'
  );
  const [furnishing, setFurnishing] = useState<FurnishingType>(
    initialListing?.furnishing || 'unfurnished'
  );
  const [facilities, setFacilities] = useState<string[]>(
    initialListing?.facilities || []
  );
  const [photos, setPhotos] = useState<string[]>(initialListing?.photos || []);
  const [youtubeUrl, setYoutubeUrl] = useState(initialListing?.youtube_url || '');
  const [status, setStatus] = useState<ListingStatus>(
    initialListing?.status || 'Draft'
  );
  const [featured, setFeatured] = useState<boolean>(initialListing?.featured || false);
  const [metaTitle, setMetaTitle] = useState(initialListing?.meta_title || '');
  const [metaDescription, setMetaDescription] = useState(
    initialListing?.meta_description || ''
  );

  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
  };

  const toggleFacility = (fac: string) => {
    setFacilities((prev) =>
      prev.includes(fac) ? prev.filter((item) => item !== fac) : [...prev, fac]
    );
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const remaining = 20 - photos.length;
    if (remaining <= 0) {
      setErrorMsg('Maksimal 20 foto per properti.');
      return;
    }

    const files = Array.from(fileList).slice(0, remaining);
    setUploadingPhotos(true);
    setErrorMsg('');

    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const compressed = await compressImageFile(file);
        const url = await uploadPropertyPhoto(compressed.file);
        URL.revokeObjectURL(compressed.previewUrl);
        uploadedUrls.push(url);
      }
      setPhotos((prev) => [...prev, ...uploadedUrls]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunggah foto.');
    } finally {
      setUploadingPhotos(false);
      e.target.value = '';
    }
  };

  const movePhoto = (from: number, to: number) => {
    if (to < 0 || to >= photos.length) return;
    setPhotos((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(from, 1);
      copy.splice(to, 0, item);
      return copy;
    });
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!title.trim()) {
      setErrorMsg('Judul properti wajib diisi.');
      return;
    }
    if (!city.trim()) {
      setErrorMsg('Kota / Kabupaten wajib diisi.');
      return;
    }
    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setErrorMsg('Harga properti harus lebih dari 0.');
      return;
    }

    const payload: ListingInput = {
      slug: slug.trim() || slugify(title),
      title: title.trim(),
      description: description.trim(),
      listing_type: listingType,
      property_type: propertyType,
      price: Math.round(numericPrice),
      rent_period: listingType === 'Disewa' ? rentPeriod : null,
      province: province.trim(),
      city: city.trim(),
      district: district.trim(),
      address: address.trim(),
      latitude,
      longitude,
      land_area: Math.max(0, Number(landArea) || 0),
      building_area: Math.max(0, Number(buildingArea) || 0),
      bedrooms: Math.max(0, Number(bedrooms) || 0),
      bathrooms: Math.max(0, Number(bathrooms) || 0),
      floors: Math.max(0, Number(floors) || 0),
      carport: Math.max(0, Number(carport) || 0),
      certificate,
      furnishing,
      facilities,
      photos,
      youtube_url: youtubeUrl.trim(),
      status,
      featured,
      meta_title: metaTitle.trim(),
      meta_description: metaDescription.trim(),
    };

    setSaving(true);
    try {
      const saved = isEditing && initialListing
        ? await updateListingAdmin(initialListing.id, payload)
        : await createListingAdmin(payload);
      onSaved(saved);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan properti.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-[#0F2942]">
            {isEditing ? 'Edit Properti' : 'Tambah Properti Baru'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Lengkapi detail properti, foto, dan titik lokasi peta.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[44px] px-4 text-sm font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 self-start sm:self-auto"
        >
          Batal
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 font-medium">
          {errorMsg}
        </div>
      )}

      {/* Informasi Utama */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#0F2942]">Informasi Utama</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Judul Properti *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="Contoh: Rumah Tropis Modern 2 Lantai di Kemang"
              className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              URL Slug
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugify(e.target.value));
              }}
              placeholder="rumah-tropis-modern-kemang"
              className="w-full min-h-[44px] px-3 text-sm font-mono-num border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tipe Listing *
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['Dijual', 'Disewa'] as ListingType[]).map((lt) => (
                <button
                  key={lt}
                  type="button"
                  onClick={() => setListingType(lt)}
                  className={`min-h-[44px] text-sm font-semibold rounded-lg border transition-colors ${
                    listingType === lt
                      ? 'bg-[#0F2942] text-white border-[#0F2942]'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {lt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tipe Properti *
            </label>
            <select
              value={propertyType}
              onChange={(e) => setPropertyType(e.target.value as PropertyType)}
              className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
            >
              {PROPERTY_TYPES.map((pt) => (
                <option key={pt} value={pt}>
                  {pt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Harga (IDR) *
            </label>
            <input
              type="number"
              min={0}
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Contoh: 2500000000"
              className="w-full min-h-[44px] px-3 text-sm font-mono-num border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
            />
          </div>

          {listingType === 'Disewa' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Periode Sewa
              </label>
              <select
                value={rentPeriod}
                onChange={(e) => setRentPeriod(e.target.value as RentPeriod)}
                className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
              >
                <option value="per bulan">Per Bulan</option>
                <option value="per tahun">Per Tahun</option>
              </select>
            </div>
          )}

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Deskripsi Lengkap
            </label>
            <textarea
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan keunggulan bangunan, lingkungan, akses jalan, dan kondisi legalitas..."
              className="w-full p-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
            />
          </div>
        </div>
      </section>

      {/* Lokasi & Peta */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#0F2942]">Lokasi & Pin Peta</h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Provinsi *
            </label>
            <select
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
            >
              {INDONESIAN_PROVINCES.map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kota / Kabupaten *
            </label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Bandung Barat / Cimahi"
              className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kecamatan / Area
            </label>
            <input
              type="text"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="Padalarang / Ngamprah"
              className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Alamat Lengkap
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Jl. Kemang Timur No. 18..."
              className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Latitude
            </label>
            <input
              type="number"
              step="any"
              value={latitude ?? ''}
              onChange={(e) =>
                setLatitude(e.target.value === '' ? null : Number(e.target.value))
              }
              className="w-full min-h-[44px] px-3 text-sm font-mono-num border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Longitude
            </label>
            <input
              type="number"
              step="any"
              value={longitude ?? ''}
              onChange={(e) =>
                setLongitude(e.target.value === '' ? null : Number(e.target.value))
              }
              className="w-full min-h-[44px] px-3 text-sm font-mono-num border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        <MapPinPicker
          latitude={latitude}
          longitude={longitude}
          onChange={(lat, lng) => {
            setLatitude(lat);
            setLongitude(lng);
          }}
        />
      </section>

      {/* Spesifikasi */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#0F2942]">Spesifikasi & Legalitas</h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Luas Tanah (m²)
            </label>
            <input
              type="number"
              min={0}
              value={landArea}
              onChange={(e) => setLandArea(e.target.value)}
              className="w-full min-h-[44px] px-3 text-sm font-mono-num border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Luas Bangunan (m²)
            </label>
            <input
              type="number"
              min={0}
              value={buildingArea}
              onChange={(e) => setBuildingArea(e.target.value)}
              className="w-full min-h-[44px] px-3 text-sm font-mono-num border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kamar Tidur
            </label>
            <input
              type="number"
              min={0}
              value={bedrooms}
              onChange={(e) => setBedrooms(e.target.value)}
              className="w-full min-h-[44px] px-3 text-sm font-mono-num border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kamar Mandi
            </label>
            <input
              type="number"
              min={0}
              value={bathrooms}
              onChange={(e) => setBathrooms(e.target.value)}
              className="w-full min-h-[44px] px-3 text-sm font-mono-num border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Lantai
            </label>
            <input
              type="number"
              min={0}
              value={floors}
              onChange={(e) => setFloors(e.target.value)}
              className="w-full min-h-[44px] px-3 text-sm font-mono-num border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Carport
            </label>
            <input
              type="number"
              min={0}
              value={carport}
              onChange={(e) => setCarport(e.target.value)}
              className="w-full min-h-[44px] px-3 text-sm font-mono-num border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Sertifikat
            </label>
            <select
              value={certificate}
              onChange={(e) => setCertificate(e.target.value as CertificateType)}
              className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg bg-white"
            >
              {CERTIFICATE_TYPES.map((cert) => (
                <option key={cert} value={cert}>
                  {cert}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Perabotan (Furnishing)
            </label>
            <select
              value={furnishing}
              onChange={(e) => setFurnishing(e.target.value as FurnishingType)}
              className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="unfurnished">Unfurnished (Kosongan)</option>
              <option value="semi">Semi Furnished</option>
              <option value="full">Full Furnished</option>
            </select>
          </div>
        </div>

        {/* Fasilitas */}
        <div className="pt-2">
          <label className="block text-xs font-semibold text-slate-700 mb-2.5">
            Fasilitas
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {FACILITIES_OPTIONS.map((fac) => {
              const checked = facilities.includes(fac);
              return (
                <label
                  key={fac}
                  className={`min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                    checked
                      ? 'bg-[#0F2942]/5 border-[#0F2942] text-[#0F2942]'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleFacility(fac)}
                    className="accent-[#EA580C] w-4 h-4"
                  />
                  <span>{fac}</span>
                </label>
              );
            })}
          </div>
        </div>
      </section>

      {/* Foto & Video */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#0F2942]">
              Foto Properti ({photos.length}/20)
            </h3>
            <p className="text-xs text-slate-500">
              Format JPG, PNG, atau WebP (kompresi otomatis maksimal 5 MB). Foto pertama menjadi cover. Tarik atau gunakan tombol panah untuk mengurutkan.
            </p>
          </div>
          <label className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 bg-[#0F2942] hover:bg-[#163A5F] text-white text-xs font-semibold rounded-lg cursor-pointer shrink-0">
            {uploadingPhotos ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            <span>{uploadingPhotos ? 'Mengompres & Unggah...' : 'Unggah Foto'}</span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              disabled={uploadingPhotos || photos.length >= 20}
              onChange={handlePhotoSelect}
              className="hidden"
            />
          </label>
        </div>

        {photos.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {photos.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== idx) {
                    movePhoto(dragIndex, idx);
                  }
                  setDragIndex(null);
                }}
                className="relative border border-slate-200 rounded-xl overflow-hidden bg-slate-100 group"
              >
                <div className="aspect-[4/3]">
                  <img
                    src={url}
                    alt={`Foto ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-2 bg-white border-t border-slate-200 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1">
                    <GripVertical className="w-3.5 h-3.5 text-slate-400 cursor-grab" />
                    <span className="text-[11px] font-semibold text-[#0F2942]">
                      {idx === 0 ? 'Cover' : `#${idx + 1}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => movePhoto(idx, idx - 1)}
                      aria-label="Geser kiri"
                      className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded border border-slate-200 text-slate-600 disabled:opacity-30"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === photos.length - 1}
                      onClick={() => movePhoto(idx, idx + 1)}
                      aria-label="Geser kanan"
                      className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded border border-slate-200 text-slate-600 disabled:opacity-30"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removePhoto(idx)}
                      aria-label="Hapus foto"
                      className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded border border-red-200 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Tautan Video YouTube (Opsional)
          </label>
          <input
            type="url"
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
          />
        </div>
      </section>

      {/* Publikasi & SEO */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#0F2942]">Publikasi & SEO</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Status Listing
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ListingStatus)}
              className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="Draft">Draft (Disembunyikan)</option>
              <option value="Published">Published (Tayang Publik)</option>
              <option value="Terjual/Tersewa">Terjual / Tersewa</option>
            </select>
          </div>

          <div className="flex items-end">
            <label className="w-full min-h-[44px] flex items-center gap-3 px-4 border border-slate-200 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="accent-[#EA580C] w-4 h-4"
              />
              <span className="text-sm font-semibold text-[#0F2942]">
                Tampilkan di Properti Pilihan (Featured)
              </span>
            </label>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              SEO Meta Title (Opsional)
            </label>
            <input
              type="text"
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              placeholder="Otomatis menggunakan judul properti jika dikosongkan"
              className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              SEO Meta Description (Opsional)
            </label>
            <textarea
              rows={2}
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              placeholder="Ringkasan singkat 120–160 karakter untuk mesin pencari dan pratinjau WhatsApp"
              className="w-full p-3 text-sm border border-slate-200 rounded-lg"
            />
          </div>
        </div>
      </section>

      <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="w-full sm:w-auto min-h-[48px] px-6 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={saving || uploadingPhotos}
          className="w-full sm:w-auto min-h-[48px] px-8 inline-flex items-center justify-center gap-2 bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold rounded-xl transition-colors disabled:opacity-60"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{isEditing ? 'Simpan Perubahan' : 'Simpan Properti'}</span>
        </button>
      </div>
    </form>
  );
}
