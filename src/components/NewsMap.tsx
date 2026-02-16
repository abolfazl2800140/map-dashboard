import React, { useCallback, useMemo, useEffect, useRef, memo } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
  useMapEvents,
} from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import L from "leaflet";
import "leaflet.heat";
import { renderToString } from "react-dom/server";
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
  Newspaper,
} from "lucide-react";
import type { NewsItem, Sentiment } from "../types/news";
import TimeMachine from "./TimeMachine";
import { useTheme } from "../contexts/ThemeContext";
import { toPersianNumber } from "../utils/helpers";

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

// Cache برای آیکن‌ها - کلید: sentiment-topic
const iconCache = new Map<string, L.DivIcon>();

// Pre-render topic icons to HTML strings (once)
const topicIconHtmlCache: Record<string, string> = {};
function getTopicIconHtml(topic: string): string {
  if (!topicIconHtmlCache[topic]) {
    const iconComponent = topicIconComponents[topic] || (
      <Newspaper size={14} color="white" />
    );
    topicIconHtmlCache[topic] = renderToString(iconComponent);
  }
  return topicIconHtmlCache[topic];
}

// تابع ساخت آیکن با cache
function getCachedIcon(sentiment: Sentiment, topic: string): L.DivIcon {
  const cacheKey = `${sentiment}-${topic}`;

  if (iconCache.has(cacheKey)) {
    return iconCache.get(cacheKey)!;
  }

  const color =
    sentiment === "positive"
      ? "#10b981"
      : sentiment === "negative"
      ? "#ef4444"
      : "#64748b";

  const darkerColor =
    sentiment === "positive"
      ? "#059669"
      : sentiment === "negative"
      ? "#dc2626"
      : "#475569";

  const iconHtml = getTopicIconHtml(topic);

  const icon = L.divIcon({
    className: "",
    html: `
      <div style="
        position: relative;
        cursor: pointer;
        filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));
      ">
        <svg width="36" height="44" viewBox="0 0 36 44" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M18 0C8.059 0 0 8.059 0 18c0 12.627 16.5 25.25 17.218 25.782a1.5 1.5 0 001.564 0C19.5 43.25 36 30.627 36 18c0-9.941-8.059-18-18-18z" fill="${color}"/>
          <path d="M18 2C9.163 2 2 9.163 2 18c0 10.8 14 22 16 23.5C20 40 34 28.8 34 18c0-8.837-7.163-16-16-16z" fill="${darkerColor}" opacity="0.3"/>
          <circle cx="18" cy="16" r="11" fill="white" opacity="0.95"/>
        </svg>
        <div style="
          position: absolute;
          top: 5px;
          left: 50%;
          transform: translateX(-50%);
          width: 22px;
          height: 22px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: ${color};
          border-radius: 50%;
        ">${iconHtml}</div>
      </div>
    `,
    iconSize: [36, 44],
    iconAnchor: [18, 44],
    popupAnchor: [0, -44],
  });

  iconCache.set(cacheKey, icon);
  return icon;
}

// رنگ‌های پایه برای هر sentiment
const SENTIMENT_COLORS = {
  positive: { r: 34, g: 197, b: 94 }, // سبز #22c55e
  negative: { r: 239, g: 68, b: 68 }, // قرمز #ef4444
  neutral: { r: 107, g: 114, b: 128 }, // خاکستری #6b7280
};

// تابع محاسبه رنگ ترکیبی بر اساس نسبت sentiment ها
function calculateClusterColor(markers: L.Marker[]): string {
  let positive = 0;
  let negative = 0;
  let neutral = 0;

  markers.forEach((marker) => {
    const sentiment = (marker.options as { sentiment?: Sentiment }).sentiment;
    if (sentiment === "positive") positive++;
    else if (sentiment === "negative") negative++;
    else neutral++;
  });

  const total = positive + negative + neutral;
  if (total === 0) return "#6b7280";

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
  const persianCount = toPersianNumber(count);

  // سایز بر اساس تعداد
  let size = 44;
  let fontSize = 13;
  if (count >= 100) {
    size = 60;
    fontSize = 16;
  } else if (count >= 50) {
    size = 54;
    fontSize = 15;
  } else if (count >= 10) {
    size = 50;
    fontSize = 14;
  }

  return L.divIcon({
    html: `
      <div style="
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: ${size}px;
        height: ${size}px;
        cursor: pointer;
        filter: drop-shadow(0 4px 8px rgba(0,0,0,0.35));
      ">
        <div style="
          position: absolute;
          width: 100%;
          height: 100%;
          background: ${color};
          border-radius: 50%;
          opacity: 0.4;
          animation: clusterPulse 2s ease-in-out infinite;
        "></div>
        <div style="
          display: flex;
          align-items: center;
          justify-content: center;
          background: ${color};
          width: ${size - 6}px;
          height: ${size - 6}px;
          border-radius: 50%;
          border: 3px solid white;
          box-shadow: inset 0 -2px 4px rgba(0,0,0,0.2);
          color: white;
          font-weight: 700;
          font-size: ${fontSize}px;
          font-family: 'Vazirmatn', system-ui, sans-serif;
          text-shadow: 0 1px 3px rgba(0,0,0,0.4);
        ">${persianCount}</div>
      </div>
      <style>
        @keyframes clusterPulse {
          0%, 100% { transform: scale(1); opacity: 0.4; }
          50% { transform: scale(1.2); opacity: 0.2; }
        }
      </style>
    `,
    className: "",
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
    const newsWithLocation = news.filter((item) => item.location);
    const heatData: [number, number, number][] = newsWithLocation.map(
      (item) => [item.location!.lat, item.location!.lng, 0.8]
    );

    // ایجاد لایه heatmap با گرادیان رنگی زیبا
    heatLayerRef.current = (L as any)
      .heatLayer(heatData, {
        radius: 35,
        blur: 20,
        maxZoom: 15,
        max: 1.0,
        minOpacity: 0.3,
        gradient: {
          0.0: "#3b82f6", // آبی
          0.2: "#06b6d4", // فیروزه‌ای
          0.4: "#22c55e", // سبز
          0.6: "#eab308", // زرد
          0.8: "#f97316", // نارنجی
          1.0: "#ef4444", // قرمز
        },
      })
      .addTo(map);

    return () => {
      if (heatLayerRef.current) {
        map.removeLayer(heatLayerRef.current);
      }
    };
  }, [map, news, show]);

  return null;
}

// کامپوننت برای گوش دادن به تغییرات نقشه
function MapEventHandler({
  onBoundsChange,
}: {
  onBoundsChange?: (bounds: MapBounds) => void;
}) {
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

function NewsMapInner({
  news,
  onNewsClick,
  onTimeChange,
  onBoundsChange,
  showHeatmap = false,
  showCluster = false,
}: NewsMapProps) {
  const { isDark } = useTheme();

  // Extract timestamps for TimeMachine density visualization
  const newsTimestamps = useMemo(() => news.map((n) => n.timestamp), [news]);

  // Map tile URLs
  const lightTileUrl = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
  const darkTileUrl =
    "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";

  const handleTimeChange = useCallback(
    (hours: number) => {
      if (onTimeChange) onTimeChange(hours);
    },
    [onTimeChange]
  );

  // Memoize news with location to avoid filtering on every render
  const newsWithLocation = useMemo(
    () => news.filter((item) => item.location),
    [news]
  );

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <MapContainer
        center={[32.4279, 53.688]}
        zoom={5}
        scrollWheelZoom={true}
        style={{ height: "100%", width: "100%" }}
        maxBounds={[
          [-90, -180],
          [90, 180],
        ]}
        maxBoundsViscosity={1.0}
        minZoom={3}
      >
        <TileLayer
          key={isDark ? "dark" : "light"}
          attribution={isDark ? "&copy; CartoDB" : "&copy; OpenStreetMap"}
          url={isDark ? darkTileUrl : lightTileUrl}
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
            removeOutsideVisibleBounds={true}
            zoomToBoundsOnClick={true}
            spiderLegPolylineOptions={{
              weight: 1.5,
              color: "#018790",
              opacity: 0.5,
            }}
          >
            {newsWithLocation.map((item) => (
              <Marker
                key={item.id}
                position={[item.location!.lat, item.location!.lng]}
                icon={getCachedIcon(item.sentiment, item.topic)}
                eventHandlers={{ click: () => onNewsClick(item) }}
                {...({ sentiment: item.sentiment } as any)}
              />
            ))}
          </MarkerClusterGroup>
        )}
        {!showHeatmap &&
          !showCluster &&
          newsWithLocation.map((item) => (
            <Marker
              key={item.id}
              position={[item.location!.lat, item.location!.lng]}
              icon={getCachedIcon(item.sentiment, item.topic)}
              eventHandlers={{ click: () => onNewsClick(item) }}
            />
          ))}
      </MapContainer>
      <TimeMachine
        onTimeChange={handleTimeChange}
        maxHours={72}
        newsTimestamps={newsTimestamps}
      />
    </div>
  );
}

// Memoize the component - only re-render when news, showHeatmap, or showCluster change
const NewsMap = memo(NewsMapInner, (prevProps, nextProps) => {
  return (
    prevProps.news === nextProps.news &&
    prevProps.showHeatmap === nextProps.showHeatmap &&
    prevProps.showCluster === nextProps.showCluster
  );
});

export default NewsMap;
