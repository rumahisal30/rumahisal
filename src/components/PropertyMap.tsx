import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Listing } from '../types/property';
import { formatIDRCompact } from '../utils/formatters';

interface PropertyMapProps {
  listings: Listing[];
  heightClass?: string;
  zoom?: number;
}

export function PropertyMap({
  listings,
  heightClass = 'h-[420px] md:h-[520px]',
  zoom,
}: PropertyMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const validListings = listings.filter(
      (item) =>
        typeof item.latitude === 'number' &&
        typeof item.longitude === 'number' &&
        Number.isFinite(item.latitude) &&
        Number.isFinite(item.longitude)
    );

    const defaultCenter: [number, number] =
      validListings.length > 0
        ? [validListings[0].latitude as number, validListings[0].longitude as number]
        : [-6.2088, 106.8456]; // Jakarta default

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(containerRef.current, {
      center: defaultCenter,
      zoom: zoom || (validListings.length === 1 ? 15 : 10),
      scrollWheelZoom: false,
    });
    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const bounds: [number, number][] = [];

    validListings.forEach((item) => {
      const lat = item.latitude as number;
      const lng = item.longitude as number;
      bounds.push([lat, lng]);

      const priceLabel = formatIDRCompact(item.price, item.rent_period);
      const markerIcon = L.divIcon({
        className: 'custom-price-pin',
        html: `<div style="background:#0F2942;color:#fff;padding:4px 8px;border-radius:8px;font-size:11px;font-weight:700;white-space:nowrap;border:2px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,0.2);">${priceLabel}</div>`,
        iconSize: [110, 28],
        iconAnchor: [55, 14],
      });

      const marker = L.marker([lat, lng], { icon: markerIcon }).addTo(map);

      const safeTitle = item.title
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      const safeLocation = `${item.district ? `${item.district}, ` : ''}${item.city}`
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

      marker.bindPopup(`
        <div style="width:220px;font-family:'Plus Jakarta Sans',sans-serif;">
          <div style="padding:10px 12px;">
            <div style="font-size:11px;color:#EA580C;font-weight:700;">${item.listing_type} · ${item.property_type}</div>
            <div style="font-size:13px;font-weight:700;color:#0F2942;margin:4px 0;line-height:1.3;">${safeTitle}</div>
            <div style="font-size:11px;color:#64748B;margin-bottom:6px;">${safeLocation}</div>
            <div style="font-size:14px;font-weight:800;color:#0F2942;margin-bottom:8px;">${priceLabel}</div>
            <a href="/properti/${encodeURIComponent(item.slug)}" style="display:inline-block;background:#EA580C;color:#fff;font-size:11px;font-weight:600;padding:6px 10px;border-radius:6px;text-decoration:none;">Lihat Detail</a>
          </div>
        </div>
      `);
    });

    if (bounds.length > 1 && !zoom) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [listings, zoom]);

  return (
    <div
      className={`w-full ${heightClass} rounded-xl overflow-hidden border border-slate-200 bg-slate-100 relative`}
    >
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
