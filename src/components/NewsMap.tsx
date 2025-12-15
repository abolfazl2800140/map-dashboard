import React, { useCallback, useMemo, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import 'leaflet.heat';
import { renderToString } from 'react-dom/server';
import { 
  Landmark, 
  Coins, 
  Trophy, 
  Cpu, 
  Heart, 
  Leaf, 
  Theater, 
  AlertTriangle, 
  Users,
  Newspaper
} from 'lucide-react';
import type { NewsItem, Sentiment } from '../types/news';
import TimeMachine from './TimeMachine';

interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

interface NewsMapProps {
  news: NewsItem[];
  onNewsClick: (item: NewsItem) => void;
  onTimeChange?: (hoursAgo: number) => void;
  onBoundsChange?: (bounds: MapBounds) => void;
  showHeatmap?: boolean;
  showCluster?: boolean;
}

const topicIconComponents: Record<string, React.ReactNode> = {
  politics: <Landmark size={16} color="white" />,
  economy: <Coins size={16} color="white" />,
  sports: <Trophy size={16} color="white" />,
  technology: <Cpu size={16} color="white" />,
  health: <Heart size={16} color="white" />,
  environment: <Leaf size={16} color="white" />,
  culture: <Theater size={16} color="white" />,
  accident: <AlertTriangle size={16} color="white" />,
  social: <Users size={16} color="white" />,
};

// رنگ‌های پایه برای هر sentiment
const SENTIMENT_COLORS = {
  positive: { r: 34, g: 197, b: 94 },   // سبز #22c55e
  negative: { r: 239, g: 68, b: 68 },   // قرمز #ef4444
  neutral: { r: 107, g: 114, b: 128 },  // خاکستری #6b7280
};

// تابع محاسبه رنگ ترکیبی بر اساس نسبت sentiment ها
function calculateClusterColor(markers: L.Marker[]): string {
  let positive = 0;
  let negative = 0;
  let neutral = 0;

  markers.forEach((marker) => {
    const sentiment = (marker.options as { sentiment?: Sentiment }).sentiment;
    if (sentiment === 'positive') positive++;
    else if (sentiment === 'negative') negative++;
    else neutral++;
  });

  const total = positive + negative + neutral;
  if (total === 0) return '#6b7280';

  // محاسبه نسبت هر sentiment
  const pRatio = positive / total;
  const nRatio = negative / total;
  const uRatio = neutral / total;

  // ترکیب رنگ‌ها بر اساس نسبت
  const r = Math.round(
    SENTIMENT_COLORS.positive.r * pRatio +
    SENTIMENT_COLORS.negative.r * nRatio +
    SENTIMENT_COLORS.neutral.r * uRatio
  );
  const g = Math.round(
    SENTIMENT_COLORS.positive.g * pRatio +
    SENTIMENT_COLORS.negative.g * nRatio +
    SENTIMENT_COLORS.neutral.g * uRatio
  );
  const b = Math.round(
    SENTIMENT_COLORS.positive.b * pRatio +
    SENTIMENT_COLORS.negative.b * nRatio +
    SENTIMENT_COLORS.neutral.b * uRatio
  );

  return `rgb(${r}, ${g}, ${b})`;
}

// تابع ایجاد آیکن کلاستر سفارشی
function createClusterIcon(cluster: any): L.DivIcon {
  const markers = cluster.getAllChildMarkers();
  const count = markers.length;
  const color = calculateClusterColor(markers);
  
  // سایز بر اساس تعداد
  let size = 36;
  if (count >= 100) size = 50;
  else if (count >= 50) size = 44;
  else if (count >= 10) size = 40;

  return L.divIcon({
    html: `
      <div style="
        display: flex;
        align-items: center;
        justify-content: center;
        background: ${color};
        width: ${size}px;
        height: ${size}px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 3px 10px rgba(0,0,0,0.4);
        color: white;
        font-weight: 700;
        font-size: ${size > 40 ? '14px' : '12px'};
        cursor: pointer;
      ">${count}</div>
    `,
    className: '',
    iconSize: L.point(size, size),
    iconAnchor: L.point(size / 2, size / 2),
  });
}



// کامپوننت Heatmap - یک لایه یکپارچه با گرادیان رنگی
function HeatmapLayer({ news, show }: { news: NewsItem[]; show: boolean }) {
  const map = useMap();
  const heatLayerRef = useRef<any>(null);

  useEffect(() => {
    if (!show) {
      if (heatLayerRef.current) {
        map.removeLayer(heatLayerRef.current);
        heatLayerRef.current = null;
      }
      return;
    }

    if (heatLayerRef.current) {
      map.removeLayer(heatLayerRef.current);
    }

    // ایجاد داده‌های heatmap با وزن بر اساس تعداد
    const newsWithLocation = news.filter(item => item.location);
    const heatData: [number, number, number][] = newsWithLocation.map(item => [
      item.location!.lat, 
      item.location!.lng, 
      0.8
    ]);

    // ایجاد لایه heatmap با گرادیان رنگی زیبا
    heatLayerRef.current = (L as any).heatLayer(heatData, {
      radius: 35,
      blur: 20,
      maxZoom: 15,
      max: 1.0,
      minOpacity: 0.3,
      gradient: {
        0.0: '#3b82f6',  // آبی
        0.2: '#06b6d4',  // فیروزه‌ای
        0.4: '#22c55e',  // سبز
        0.6: '#eab308',  // زرد
        0.8: '#f97316',  // نارنجی
        1.0: '#ef4444',  // قرمز
      },
    }).addTo(map);

    return () => {
      if (heatLayerRef.current) {
        map.removeLayer(heatLayerRef.current);
      }
    };
  }, [map, news, show]);

  return null;
}

// کامپوننت برای گوش دادن به تغییرات نقشه
function MapEventHandler({ onBoundsChange }: { onBoundsChange?: (bounds: MapBounds) => void }) {
  const map = useMap();
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const updateBounds = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      if (onBoundsChange) {
        const bounds = map.getBounds();
        onBoundsChange({
          north: bounds.getNorth(),
          south: bounds.getSouth(),
          east: bounds.getEast(),
          west: bounds.getWest(),
        });
      }
    }, 300); // debounce 300ms
  }, [map, onBoundsChange]);

  useEffect(() => {
    updateBounds();
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [updateBounds]);

  useMapEvents({
    moveend: updateBounds,
    zoomend: updateBounds,
  });

  return null;
}

export default function NewsMap({ news, onNewsClick, onTimeChange, onBoundsChange, showHeatmap = false, showCluster = false }: NewsMapProps) {
  // Extract timestamps for TimeMachine density visualization
  const newsTimestamps = useMemo(() => news.map(n => n.timestamp), [news]);

  const createIcon = useCallback((item: NewsItem) => {
    const color =
      item.sentiment === 'positive'
        ? '#22c55e'
        : item.sentiment === 'negative'
          ? '#ef4444'
          : '#6b7280';
    const iconComponent = topicIconComponents[item.topic] || <Newspaper size={16} color="white" />;
    const iconHtml = renderToString(iconComponent);

    return L.divIcon({
      className: '',
      html: `
        <div style="
          display: flex;
          align-items: center;
          justify-content: center;
          background: ${color};
          width: 32px;
          height: 32px;
          border-radius: 50%;
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(0,0,0,0.4);
          cursor: pointer;
        ">${iconHtml}</div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });
  }, []);

  const handleTimeChange = useCallback(
    (hours: number) => {
      if (onTimeChange) onTimeChange(hours);
    },
    [onTimeChange]
  );

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <MapContainer
        center={[32.4279, 53.688]}
        zoom={5}
        scrollWheelZoom={true}
        style={{ height: 'calc(100vh - 70px)', width: '100%' }}
        maxBounds={[[-90, -180], [90, 180]]}
        maxBoundsViscosity={1.0}
        minZoom={3}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          noWrap={true}
        />
        <MapEventHandler onBoundsChange={onBoundsChange} />
        <HeatmapLayer news={news} show={showHeatmap} />
        {!showHeatmap && showCluster && (
          <MarkerClusterGroup
            chunkedLoading
            iconCreateFunction={createClusterIcon}
            maxClusterRadius={60}
            disableClusteringAtZoom={8}
            spiderfyOnMaxZoom={true}
            showCoverageOnHover={false}
            animate={true}
            animateAddingMarkers={false}
            removeOutsideVisibleBounds={false}
            zoomToBoundsOnClick={true}
            spiderLegPolylineOptions={{ weight: 1.5, color: '#6366f1', opacity: 0.5 }}
          >
            {news.filter(item => item.location).map((item) => (
              <Marker
                key={item.id}
                position={[item.location!.lat, item.location!.lng]}
                icon={createIcon(item)}
                eventHandlers={{ click: () => onNewsClick(item) }}
                // ذخیره sentiment در options برای استفاده در کلاستر
                {...{ sentiment: item.sentiment } as any}
              />
            ))}
          </MarkerClusterGroup>
        )}
        {!showHeatmap && !showCluster && (
          news.filter(item => item.location).map((item) => (
            <Marker
              key={item.id}
              position={[item.location!.lat, item.location!.lng]}
              icon={createIcon(item)}
              eventHandlers={{ click: () => onNewsClick(item) }}
            />
          ))
        )}
      </MapContainer>
      <TimeMachine 
        onTimeChange={handleTimeChange} 
        maxHours={72}
        newsTimestamps={newsTimestamps}
      />
    </div>
  );
}
