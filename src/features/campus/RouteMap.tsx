import { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import type { Coordinate } from './geometry';
export type SurveyMarker = { id: string; name: string; coordinate: Coordinate };
export function RouteMap({ segments, markers }: { segments: Coordinate[][]; markers: SurveyMarker[] }) {
  const container = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let disposed = false;
    let map: import('leaflet').Map | undefined;
    let observer: ResizeObserver | undefined;
    setError('');
    void import('leaflet').then(L => {
      if (disposed || !container.current) return;
      const points = segments.flat();
      const first = points[0];
      if (!first) return;
      map = L.map(container.current, { scrollWheelZoom: false }).setView(first, 18);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map).on('tileerror', () => { if (!disposed) setError('Background map unavailable. The surveyed walking path is still shown.'); });
      const color = getComputedStyle(container.current).getPropertyValue('--primary').trim();
      const surface = getComputedStyle(container.current).getPropertyValue('--card').trim();
      segments.forEach(segment => { if (map) L.polyline(segment, { color, weight: 5, opacity: 0.9 }).addTo(map); });
      markers.forEach(marker => {
        if (!map) return;
        const label = document.createElement('span'); label.textContent = marker.name;
        L.circleMarker(marker.coordinate, { color, fillColor: surface, fillOpacity: 1, radius: 6, weight: 3 }).addTo(map).bindTooltip(label);
      });
      map.fitBounds(L.latLngBounds(points), { padding: [30, 30], maxZoom: 18 });
      observer = new ResizeObserver(() => map?.invalidateSize()); observer.observe(container.current);
    }).catch(() => { if (!disposed) setError('The campus map could not load. Your verified walking directions are available below.'); });
    return () => { disposed = true; observer?.disconnect(); map?.remove(); };
  }, [segments, markers]);
  return <section className="survey-map-section"><h3><MapPin size={16}/> Verified walking path</h3><div ref={container} className="survey-map" role="region" aria-label="Campus map with verified walking route"/>{error && <p className="notice" role="status">{error}</p>}</section>;
}
