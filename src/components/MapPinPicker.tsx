import { useEffect, useRef } from 'react';
import L from 'leaflet';

interface MapPinPickerProps {
  latitude: number | null;
  longitude: number | null;
  onChange: (lat: number, lng: number) => void;
}

export function MapPinPicker({ latitude, longitude, onChange }: MapPinPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const initialLat = typeof latitude === 'number' ? latitude : -6.2088;
    const initialLng = typeof longitude === 'number' ? longitude : 106.8456;

    const map = L.map(containerRef.current, {
      center: [initialLat, initialLng],
      zoom: typeof latitude === 'number' ? 14 : 11,
      scrollWheelZoom: false,
    });
    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const pinIcon = L.divIcon({
      className: 'custom-admin-pin',
      html: `<div style="width:20px;height:20px;border-radius:9999px;background:#EA580C;border:3px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,0.35);"></div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });

    if (typeof latitude === 'number' && typeof longitude === 'number') {
      markerRef.current = L.marker([latitude, longitude], { icon: pinIcon }).addTo(map);
    }

    map.on('click', (e: L.LeafletMouseEvent) => {
      const nextLat = Number(e.latlng.lat.toFixed(6));
      const nextLng = Number(e.latlng.lng.toFixed(6));
      if (markerRef.current) {
        markerRef.current.setLatLng([nextLat, nextLng]);
      } else {
        markerRef.current = L.marker([nextLat, nextLng], { icon: pinIcon }).addTo(map);
      }
      onChange(nextLat, nextLng);
    });

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (
      mapRef.current &&
      typeof latitude === 'number' &&
      typeof longitude === 'number' &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude)
    ) {
      const pinIcon = L.divIcon({
        className: 'custom-admin-pin',
        html: `<div style="width:20px;height:20px;border-radius:9999px;background:#EA580C;border:3px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,0.35);"></div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });
      if (markerRef.current) {
        markerRef.current.setLatLng([latitude, longitude]);
      } else {
        markerRef.current = L.marker([latitude, longitude], { icon: pinIcon }).addTo(
          mapRef.current
        );
      }
    }
  }, [latitude, longitude]);

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        className="w-full h-60 rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
      />
      <p className="text-xs text-slate-500">
        Klik pada peta untuk menentukan pin lokasi properti secara akurat.
      </p>
    </div>
  );
}
