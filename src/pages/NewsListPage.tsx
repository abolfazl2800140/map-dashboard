import React, { useState, useEffect, useRef, useCallback } from "react";
import type { NewsItem, FilterState } from "../types/news";
import { fetchNews } from "../services/newsApi";
import NewsCard from "../components/NewsCard";
import NewsModal from "../components/NewsModal";
import NewsListSidebar from "../components/NewsListSidebar";
import { Loader } from "lucide-react";
import { toPersianNumber } from "../utils/helpers";

const ITEMS_PER_PAGE = 50;

const NewsListPage: React.FC = () => {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<FilterState>({
    sentiment: [],
    source: [],
    topic: [],
    searchQuery: "",
    showHeatmap: false,
    showCluster: false,
    dateRange: { start: null, end: null },
  });

  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const isFirstRender = useRef(true);

  // Fetch news from API
  const loadNews = async (reset: boolean = false) => {
    try {
      if (reset) {
        setInitialLoading(true);
        setNews([]);
      } else {
        setLoading(true);
      }

      setError(null);

      const currentNews = reset ? [] : news;
      const offset = reset ? 0 : currentNews.length;

      console.log("Loading news with offset:", offset, "reset:", reset);

      const result = await fetchNews({
        limit: ITEMS_PER_PAGE,
        offset,
        sentiment: filters.sentiment.length > 0 ? filters.sentiment : undefined,
        source: filters.source.length > 0 ? filters.source : undefined,
        topic: filters.topic.length > 0 ? filters.topic : undefined,
        search: filters.searchQuery || undefined,
      });

      console.log(
        "Received news:",
        result.news.length,
        "hasMore:",
        result.hasMore,
      );

      if (reset) {
        setNews(result.news);
      } else {
        setNews((prev) => [...prev, ...result.news]);
      }

      setTotal(result.total);
      setHasMore(result.hasMore);
    } catch (err) {
      console.error("Error fetching news:", err);
      setError("خطا در دریافت اخبار از سرور");
    } finally {
      setInitialLoading(false);
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    loadNews(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reset and reload when filters change
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    console.log("Filters changed, reloading...");
    loadNews(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  // Load more news
  const loadMore = useCallback(() => {
    console.log(
      "loadMore called - loading:",
      loading,
      "hasMore:",
      hasMore,
      "initialLoading:",
      initialLoading,
    );
    if (loading || !hasMore || initialLoading) return;
    loadNews(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, hasMore, initialLoading, news.length]);

  // Setup intersection observer for infinite scroll
  useEffect(() => {
    console.log("Setting up intersection observer");

    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    observerRef.current = new IntersectionObserver(
      (entries) => {
        console.log(
          "Intersection observer triggered:",
          entries[0].isIntersecting,
        );
        if (
          entries[0].isIntersecting &&
          hasMore &&
          !loading &&
          !initialLoading
        ) {
          console.log("Calling loadMore from observer");
          loadMore();
        }
      },
      { threshold: 0.1 },
    );

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [loadMore, hasMore, loading, initialLoading]);

  return (
    <div className="news-list-page">
      <header className="news-list-header">
        <h1>لیست اخبار</h1>
        <span className="news-count">
          {toPersianNumber(news.length)} از {toPersianNumber(total)} خبر
        </span>
      </header>

      <div className="news-list-main">
        <NewsListSidebar filters={filters} onFilterChange={setFilters} />

        <div className="news-list-content">
          {initialLoading ? (
            <div
              className="loading-indicator"
              style={{ padding: "2rem", textAlign: "center" }}
            >
              <Loader className="spinner" size={32} />
              <span>در حال دریافت اخبار...</span>
            </div>
          ) : error ? (
            <div
              className="error-message"
              style={{
                padding: "2rem",
                textAlign: "center",
                color: "#ef4444",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "1rem",
              }}
            >
              <span>⚠️ {error}</span>
              <button
                onClick={() => loadNews(true)}
                style={{
                  padding: "0.5rem 1rem",
                  background: "#3b82f6",
                  color: "white",
                  border: "none",
                  borderRadius: "0.5rem",
                  cursor: "pointer",
                }}
              >
                تلاش مجدد
              </button>
            </div>
          ) : (
            <>
              <div className="news-grid-4col">
                {news.map((item) => (
                  <NewsCard
                    key={item.id}
                    news={item}
                    onClick={() => setSelectedNews(item)}
                  />
                ))}
              </div>

              {news.length === 0 && (
                <div className="no-results">
                  <p>خبری با این فیلترها یافت نشد</p>
                </div>
              )}

              {/* Infinite scroll trigger */}
              <div
                ref={loadMoreRef}
                className="load-more-trigger"
                style={{ minHeight: "100px", padding: "2rem" }}
              >
                {loading && (
                  <div className="loading-indicator">
                    <Loader className="spinner" size={24} />
                    <span>در حال بارگذاری...</span>
                  </div>
                )}
                {!hasMore && news.length > 0 && (
                  <div className="end-message">پایان لیست اخبار</div>
                )}
              </div>
            </>
          )}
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
