import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Newspaper,
  MapPin,
  Clock,
  TrendingUp,
  ArrowRight,
  ExternalLink,
  Share2,
} from "lucide-react";
import SourceIcon from "./SourceIcon";
import type { NewsItem } from "../types/news";
import {
  sentimentLabels,
  sourceLabels,
  topicLabels,
  sentimentColors,
  formatTimeAgo,
  toPersianNumber,
} from "../utils/helpers";

interface NewsSidebarProps {
  news: NewsItem[];
  onNewsClick: (news: NewsItem) => void;
  totalCount: number;
  selectedNews: NewsItem | null;
  onCloseSelected: () => void;
}

// کامپوننت پنل جزئیات رویداد
function NewsDetail({ item, onBack }: { item: NewsItem; onBack: () => void }) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setIsVisible(true));
  }, []);

  const handleBack = () => {
    setIsVisible(false);
    setTimeout(onBack, 300);
  };

  return (
    <div className={`news-detail ${isVisible ? "visible" : ""}`}>
      <div className="detail-header">
        <button onClick={handleBack} className="back-btn">
          <ArrowRight size={20} />
        </button>
        <span>جزئیات رویداد</span>
      </div>

      <div className="detail-content">
        <div className="detail-image-container">
          <img src={item.image} alt={item.title} className="detail-image" />
          <div className="detail-source-badge">
            <SourceIcon source={item.source} size={14} />
            {sourceLabels[item.source]}
          </div>
        </div>

        <div className="detail-body">
          <h2 className="detail-title">{item.title}</h2>

          <div className="detail-tags">
            <span className="detail-tag topic">{topicLabels[item.topic]}</span>
            <span
              className="detail-tag sentiment"
              style={{ background: sentimentColors[item.sentiment] }}
            >
              {sentimentLabels[item.sentiment]}
            </span>
          </div>

          <p className="detail-description">{item.description}</p>

          <div className="detail-meta">
            <div className="meta-item">
              <Clock size={16} />
              <span>{formatTimeAgo(item.timestamp)}</span>
            </div>
            {item.location && (
              <div className="meta-item">
                <MapPin size={16} />
                <span>
                  {item.location.lat.toFixed(4)}, {item.location.lng.toFixed(4)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="detail-actions">
        <button className="share-btn">
          <Share2 size={20} />
        </button>
        <button className="view-source-btn">
          <ExternalLink size={18} />
          مشاهده منبع
        </button>
      </div>
    </div>
  );
}

// تعداد آیتم‌های اولیه و هر بار لود
const INITIAL_ITEMS = 20;
const LOAD_MORE_ITEMS = 15;

// کامپوننت لیست اخبار با lazy loading
function NewsList({
  news,
  onNewsClick,
  totalCount,
  isLeaving,
}: {
  news: NewsItem[];
  onNewsClick: (item: NewsItem) => void;
  totalCount: number;
  isLeaving: boolean;
}) {
  const [displayCount, setDisplayCount] = useState(INITIAL_ITEMS);
  const listRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Reset display count when news changes
  useEffect(() => {
    setDisplayCount(INITIAL_ITEMS);
  }, [news]);

  // Intersection observer for infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && displayCount < news.length) {
          setDisplayCount((prev) =>
            Math.min(prev + LOAD_MORE_ITEMS, news.length),
          );
        }
      },
      { threshold: 0.1 },
    );

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => observer.disconnect();
  }, [displayCount, news.length]);

  const displayedNews = news.slice(0, displayCount);

  return (
    <div className={`news-list-container ${isLeaving ? "leaving" : ""}`}>
      <div className="sidebar-header">
        <div className="sidebar-title">
          <Newspaper size={22} />
          <h2>اخبار منطقه</h2>
        </div>
        <div className="news-count">
          <span className="count-badge">{toPersianNumber(news.length)}</span>
          <span className="count-text">
            از {toPersianNumber(totalCount)} خبر
          </span>
        </div>
      </div>

      <div className="news-list" ref={listRef}>
        {news.length === 0 ? (
          <div className="no-news">
            <MapPin size={48} />
            <p>خبری در این منطقه یافت نشد</p>
            <span>روی نقشه زوم کنید یا فیلترها را تغییر دهید</span>
          </div>
        ) : (
          <>
            {displayedNews.map((item) => (
              <div
                key={item.id}
                className="news-card"
                onClick={() => onNewsClick(item)}
              >
                <div className="card-image-container">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="card-image"
                    loading="lazy"
                  />
                </div>

                <div className="card-content">
                  <h3 className="card-title">{item.title}</h3>
                  <p className="card-description">{item.description}</p>

                  <div className="card-meta">
                    <div className="meta-row">
                      {item.location && (
                        <span className="meta-item">
                          <MapPin size={14} />
                          {item.location.city}
                        </span>
                      )}
                      <span className="meta-item">
                        <Clock size={14} />
                        {formatTimeAgo(item.timestamp)}
                      </span>
                    </div>

                    <div className="meta-row">
                      {item.sentiment && (
                        <span
                          className="sentiment-badge"
                          style={{
                            background: sentimentColors[item.sentiment],
                          }}
                        >
                          {sentimentLabels[item.sentiment]}
                        </span>
                      )}
                      <span className="source-badge">
                        <SourceIcon source={item.source} size={12} />
                        {sourceLabels[item.source]}
                      </span>
                      <span className="engagement">
                        <TrendingUp size={12} />
                        {item.engagement.toLocaleString("fa-IR")}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {/* Load more trigger */}
            {displayCount < news.length && (
              <div ref={loadMoreRef} style={{ height: 20, margin: "10px 0" }} />
            )}
          </>
        )}
      </div>

      <div className="live-indicator">
        <span className="live-dot"></span>
        <span>به‌روزرسانی زنده</span>
      </div>
    </div>
  );
}

export default function NewsSidebar({
  news,
  onNewsClick,
  totalCount,
  selectedNews,
  onCloseSelected,
}: NewsSidebarProps) {
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [showDetail, setShowDetail] = useState(!!selectedNews);
  const [showList, setShowList] = useState(!selectedNews);

  // Handle showing detail when selectedNews changes
  useEffect(() => {
    if (selectedNews && !showDetail) {
      setShowList(false);
      setTimeout(() => {
        setShowDetail(true);
      }, 150);
    }
  }, [selectedNews, showDetail]);

  const handleNewsClick = (item: NewsItem) => {
    setIsTransitioning(true);
    setTimeout(() => {
      onNewsClick(item);
      setIsTransitioning(false);
    }, 200);
  };

  const handleBack = () => {
    setShowDetail(false);
    setTimeout(() => {
      onCloseSelected();
      setShowList(true);
    }, 300);
  };

  return (
    <div className="news-sidebar">
      {showDetail && selectedNews && (
        <div
          className={`detail-container ${
            showDetail ? "detail-enter" : "detail-exit"
          }`}
        >
          <NewsDetail item={selectedNews} onBack={handleBack} />
        </div>
      )}

      {showList && (
        <div
          className={`list-container ${showList ? "list-enter" : "list-exit"}`}
        >
          <NewsList
            news={news}
            onNewsClick={handleNewsClick}
            totalCount={totalCount}
            isLeaving={isTransitioning}
          />
        </div>
      )}
    </div>
  );
}
