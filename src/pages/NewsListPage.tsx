import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import type { NewsItem, FilterState } from '../types/news';
import { mockNews } from '../data/mockNews';
import NewsCard from '../components/NewsCard';
import NewsModal from '../components/NewsModal';
import NewsListSidebar from '../components/NewsListSidebar';
import { ArrowRight, Loader } from 'lucide-react';

const ITEMS_PER_PAGE = 50;

const NewsListPage: React.FC = () => {
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    sentiment: [],
    alertCategory: [],
    source: [],
    topic: [],
    searchQuery: '',
    showHeatmap: false,
    dateRange: { start: null, end: null },
  });

  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // Filter news based on criteria
  const filteredNews = useMemo(() => {
    return mockNews.filter((item) => {
      if (filters.sentiment.length > 0 && !filters.sentiment.includes(item.sentiment)) {
        return false;
      }
      if (filters.alertCategory.length > 0 && !filters.alertCategory.includes(item.alertCategory)) {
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
  }, [filters]);

  // Paginated news
  const displayedNews = useMemo(() => {
    return filteredNews.slice(0, page * ITEMS_PER_PAGE);
  }, [filteredNews, page]);

  const hasMore = displayedNews.length < filteredNews.length;

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [filters]);

  // Load more news
  const loadMore = useCallback(() => {
    if (loading || !hasMore) return;
    
    setLoading(true);
    setTimeout(() => {
      setPage(prev => prev + 1);
      setLoading(false);
    }, 300);
  }, [loading, hasMore]);

  // Setup intersection observer for infinite scroll
  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [loadMore, hasMore, loading]);

  return (
    <div className="news-list-page">
      <header className="news-list-header">
        <Link to="/" className="back-link">
          <ArrowRight size={20} />
          بازگشت به نقشه
        </Link>
        <h1>لیست اخبار</h1>
        <span className="news-count">{filteredNews.length} خبر</span>
      </header>

      <div className="news-list-main">
        <NewsListSidebar filters={filters} onFilterChange={setFilters} />

        <div className="news-list-content">
          <div className="news-grid-4col">
            {displayedNews.map((news) => (
              <NewsCard
                key={news.id}
                news={news}
                onClick={() => setSelectedNews(news)}
              />
            ))}
          </div>

          {displayedNews.length === 0 && (
            <div className="no-results">
              <p>خبری با این فیلترها یافت نشد</p>
            </div>
          )}

          {/* Infinite scroll trigger */}
          <div ref={loadMoreRef} className="load-more-trigger">
            {loading && (
              <div className="loading-indicator">
                <Loader className="spinner" size={24} />
                <span>در حال بارگذاری...</span>
              </div>
            )}
            {!hasMore && displayedNews.length > 0 && (
              <div className="end-message">پایان لیست اخبار</div>
            )}
          </div>
        </div>
      </div>

      {/* Modal */}
      {selectedNews && (
        <NewsModal news={selectedNews} onClose={() => setSelectedNews(null)} />
      )}
    </div>
  );
};

export default NewsListPage;
