import React, { useState, useEffect } from "react";
import { getBookmarks } from "../services/bookmarkApi";
import NewsCard from "../components/NewsCard";
import NewsModal from "../components/NewsModal";
import { Loader, BookmarkX } from "lucide-react";
import { toPersianNumber } from "../utils/helpers";
import type { NewsItem } from "../types/news";

interface Bookmark {
  bookmarkId: string;
  notes: string | null;
  bookmarkedAt: Date;
  news: NewsItem;
}

const BookmarksPage: React.FC = () => {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);

  useEffect(() => {
    loadBookmarks();
  }, []);

  const loadBookmarks = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getBookmarks();
      setBookmarks(data);
    } catch (err: any) {
      console.error("Error loading bookmarks:", err);
      setError(err.message || "خطا در دریافت بوکمارک‌ها");
    } finally {
      setLoading(false);
    }
  };

  const handleNewsClick = (bookmark: Bookmark) => {
    setSelectedNews(bookmark.news);
  };

  const handleModalClose = () => {
    setSelectedNews(null);
    // Reload bookmarks in case user removed bookmark
    loadBookmarks();
  };

  return (
    <div className="news-list-page">
      <header className="news-list-header">
        <h1>اخبار ذخیره شده</h1>
        <span className="news-count">
          {toPersianNumber(bookmarks.length)} خبر
        </span>
      </header>

      <div className="news-list-main">
        <div className="news-list-content" style={{ width: "100%" }}>
          {loading ? (
            <div
              className="loading-indicator"
              style={{ padding: "2rem", textAlign: "center" }}
            >
              <Loader className="spinner" size={32} />
              <span>در حال دریافت بوکمارک‌ها...</span>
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
                onClick={loadBookmarks}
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
          ) : bookmarks.length === 0 ? (
            <div
              className="no-results"
              style={{
                padding: "4rem 2rem",
                textAlign: "center",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "1rem",
              }}
            >
              <BookmarkX size={64} color="#9ca3af" />
              <h2 style={{ color: "#6b7280", margin: 0 }}>
                هیچ خبری ذخیره نشده است
              </h2>
              <p style={{ color: "#9ca3af", margin: 0 }}>
                برای ذخیره اخبار، روی دکمه بوکمارک در صفحه جزئیات خبر کلیک کنید
              </p>
            </div>
          ) : (
            <div className="news-grid-4col">
              {bookmarks.map((bookmark) => (
                <NewsCard
                  key={bookmark.bookmarkId}
                  news={bookmark.news}
                  onClick={() => handleNewsClick(bookmark)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {selectedNews && (
        <NewsModal news={selectedNews} onClose={handleModalClose} />
      )}
    </div>
  );
};

export default BookmarksPage;
