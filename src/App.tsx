import React, {
  useState,
  useMemo,
  useCallback,
  useEffect,
  useRef,
} from "react";
import type { NewsItem, FilterState } from "./types/news";
import { fetchNews } from "./services/newsApi";

import NewsSidebar from "./components/NewsSidebar";
import FilterPanel from "./components/FilterPanel";
import StatsBar from "./components/StatsBar";
import NewsMap from "./components/NewsMap";

import "./App.css";

interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

function App() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [highlightedNews, setHighlightedNews] = useState<NewsItem[] | null>(
    null,
  );
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  const [timeFilter, setTimeFilter] = useState(0); // ساعت‌های قبل
  const [filters, setFilters] = useState<FilterState>({
    sentiment: [],
    source: [],
    topic: [],
    searchQuery: "",
    showHeatmap: false,
    showCluster: true,
    dateRange: { start: null, end: null },
  });

  // Fetch news from API
  useEffect(() => {
    const loadNews = async () => {
      try {
        setLoading(true);
        const result = await fetchNews({ limit: 1000 }); // Get all news for map
        setNews(result.news);
        setError(null);
      } catch (err) {
        setError("خطا در دریافت اخبار از سرور");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadNews();
  }, []);

  // Check for highlighted news from Rules page
  useEffect(() => {
    const stored = sessionStorage.getItem("mapHighlightNews");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        // Convert timestamp strings back to Date objects
        const newsWithDates = parsed.map((n: any) => ({
          ...n,
          timestamp: new Date(n.timestamp),
        }));
        setHighlightedNews(newsWithDates);
        sessionStorage.removeItem("mapHighlightNews");
      } catch {
        sessionStorage.removeItem("mapHighlightNews");
      }
    }
  }, []);

  // Clear highlighted news
  const clearHighlightedNews = useCallback(() => {
    setHighlightedNews(null);
  }, []);

  // Filter news based on all criteria including time
  const filteredNews = useMemo(() => {
    const now = new Date();

    return news.filter((item) => {
      // فیلتر زمانی با TimeMachine
      if (timeFilter > 0) {
        const hoursAgo =
          (now.getTime() - item.timestamp.getTime()) / (1000 * 60 * 60);
        // نمایش اخبار از timeFilter ساعت پیش تا الان
        if (hoursAgo > timeFilter) {
          return false;
        }
      }

      // فیلتر بازه زمانی از DateTimePicker
      if (filters.dateRange.start || filters.dateRange.end) {
        const itemTime = item.timestamp.getTime();
        if (
          filters.dateRange.start &&
          itemTime < filters.dateRange.start.getTime()
        ) {
          return false;
        }
        if (
          filters.dateRange.end &&
          itemTime > filters.dateRange.end.getTime()
        ) {
          return false;
        }
      }

      if (
        filters.sentiment.length > 0 &&
        !filters.sentiment.includes(item.sentiment)
      ) {
        return false;
      }
      if (filters.source.length > 0 && !filters.source.includes(item.source)) {
        return false;
      }
      if (filters.topic.length > 0 && !filters.topic.includes(item.topic)) {
        return false;
      }
      if (filters.searchQuery) {
        const query = filters.searchQuery.toLowerCase();
        if (
          !item.title.toLowerCase().includes(query) &&
          !item.description.toLowerCase().includes(query)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [news, filters, timeFilter]);

  const handleNewsClick = useCallback((item: NewsItem) => {
    setSelectedNews(item);
  }, []);

  const handleTimeChange = useCallback((hoursAgo: number) => {
    setTimeFilter(hoursAgo);
  }, []);

  // Use ref for mapBounds to avoid re-renders
  const mapBoundsRef = useRef<MapBounds | null>(null);
  const [sidebarUpdateTrigger, setSidebarUpdateTrigger] = useState(0);
  const boundsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleBoundsChange = useCallback((bounds: MapBounds) => {
    mapBoundsRef.current = bounds;

    // Debounce sidebar update - wait 500ms after last move
    if (boundsTimeoutRef.current) {
      clearTimeout(boundsTimeoutRef.current);
    }
    boundsTimeoutRef.current = setTimeout(() => {
      setSidebarUpdateTrigger((prev) => prev + 1);
    }, 500);
  }, []);

  // فیلتر اخبار بر اساس viewport نقشه برای sidebar
  const visibleNews = useMemo(() => {
    // If we have highlighted news from rules, show only those
    if (highlightedNews) return highlightedNews;

    const bounds = mapBoundsRef.current;
    if (!bounds) return filteredNews;

    return filteredNews.filter((item) => {
      if (!item.location) return false;
      const { lat, lng } = item.location;
      return (
        lat >= bounds.south &&
        lat <= bounds.north &&
        lng >= bounds.west &&
        lng <= bounds.east
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredNews, highlightedNews, sidebarUpdateTrigger]);

  // News to show on map
  const mapNews = useMemo(() => {
    return highlightedNews || filteredNews;
  }, [highlightedNews, filteredNews]);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <div className="logo">
            <span className="logo-icon">📡</span>
            <h1>دیده‌بان خبری</h1>
          </div>
          <StatsBar news={mapNews} />
        </div>
      </header>

      <main className="app-main">
        <FilterPanel filters={filters} onFilterChange={setFilters} />

        <div className="map-container">
          {loading && (
            <div className="loading-overlay">
              <div className="loading-spinner"></div>
              <span>در حال دریافت اخبار...</span>
            </div>
          )}
          {error && (
            <div className="error-overlay">
              <span>⚠️ {error}</span>
            </div>
          )}
          {highlightedNews && (
            <div className="highlighted-news-banner">
              <span>🎯 نمایش {highlightedNews.length} خبر مرتبط با قانون</span>
              <button onClick={clearHighlightedNews}>
                بازگشت به همه اخبار
              </button>
            </div>
          )}
          <NewsMap
            news={mapNews}
            onNewsClick={handleNewsClick}
            onTimeChange={handleTimeChange}
            onBoundsChange={handleBoundsChange}
            showHeatmap={filters.showHeatmap}
            showCluster={filters.showCluster}
          />
        </div>

        <NewsSidebar
          news={visibleNews}
          onNewsClick={handleNewsClick}
          totalCount={mapNews.length}
          selectedNews={selectedNews}
          onCloseSelected={() => setSelectedNews(null)}
        />
      </main>
    </div>
  );
}

export default App;
