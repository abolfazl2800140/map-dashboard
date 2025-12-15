import React, { useState, useMemo, useCallback, useEffect } from 'react';
import type { NewsItem, FilterState } from './types/news';
import { mockNews, generateMockNews } from './data/mockNews';

import NewsSidebar from './components/NewsSidebar';
import FilterPanel from './components/FilterPanel';
import StatsBar from './components/StatsBar';
import NewsMap from './components/NewsMap';

import './App.css';

interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

function App() {
  const [news, setNews] = useState<NewsItem[]>(mockNews);
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  const [timeFilter, setTimeFilter] = useState(0); // ساعت‌های قبل
  const [mapBounds, setMapBounds] = useState<MapBounds | null>(null);
  const [filters, setFilters] = useState<FilterState>({
    sentiment: [],
    alertCategory: [],
    source: [],
    topic: [],
    searchQuery: '',
    showHeatmap: false,
    showCluster: false,
    dateRange: { start: null, end: null },
  });

  // Simulate live updates
  useEffect(() => {
    const interval = setInterval(() => {
      const newNews = generateMockNews(1)[0];
      setNews((prev) => [newNews, ...prev.slice(0, 199)]);
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  // Filter news based on all criteria including time
  const filteredNews = useMemo(() => {
    const now = new Date();

    return news.filter((item) => {
      // فیلتر زمانی
      if (timeFilter > 0) {
        const hoursAgo = (now.getTime() - item.timestamp.getTime()) / (1000 * 60 * 60);
        // نمایش اخبار از timeFilter ساعت پیش تا الان
        if (hoursAgo > timeFilter) {
          return false;
        }
      }

      if (filters.sentiment.length > 0 && !filters.sentiment.includes(item.sentiment)) {
        return false;
      }
      if (
        filters.alertCategory.length > 0 &&
        !filters.alertCategory.includes(item.alertCategory)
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

  const handleBoundsChange = useCallback((bounds: MapBounds) => {
    setMapBounds(bounds);
  }, []);

  // فیلتر اخبار بر اساس viewport نقشه برای sidebar
  const visibleNews = useMemo(() => {
    if (!mapBounds) return filteredNews;
    
    return filteredNews.filter((item) => {
      if (!item.location) return false;
      const { lat, lng } = item.location;
      return (
        lat >= mapBounds.south &&
        lat <= mapBounds.north &&
        lng >= mapBounds.west &&
        lng <= mapBounds.east
      );
    });
  }, [filteredNews, mapBounds]);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <div className="logo">
            <span className="logo-icon">📡</span>
            <h1>دیده‌بان خبری</h1>
          </div>
          <StatsBar news={filteredNews} />
        </div>
      </header>

      <main className="app-main">
        <FilterPanel filters={filters} onFilterChange={setFilters} />

        <div className="map-container">
          <NewsMap 
            news={filteredNews} 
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
          totalCount={filteredNews.length}
          selectedNews={selectedNews}
          onCloseSelected={() => setSelectedNews(null)}
        />
      </main>
    </div>
  );
}

export default App;
