import React, { useState, useEffect } from "react";
import type { NewsItem } from "../types/news";
import {
  Clock,
  Tag,
  MapPin,
  TrendingUp,
  Eye,
  Bookmark,
  Share2,
} from "lucide-react";
import KeywordModal from "./KeywordModal";
import SourceIcon from "./SourceIcon";
import "./NewsCard.css";
import { getUserEditForNews } from "../utils/userEdits";
import {
  sentimentLabels,
  sentimentColors,
  sourceLabels,
  toPersianNumber,
} from "../utils/helpers";
import {
  addBookmark,
  removeBookmark,
  checkBookmark,
} from "../services/bookmarkApi";

interface NewsCardProps {
  news: NewsItem;
  onClick: () => void;
}

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / (1000 * 60));
  if (minutes < 1) return "همین الان";
  if (minutes < 60) return `${toPersianNumber(minutes)} دقیقه پیش`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${toPersianNumber(hours)} ساعت پیش`;
  const days = Math.floor(hours / 24);
  return `${toPersianNumber(days)} روز پیش`;
}

const NewsCard: React.FC<NewsCardProps> = ({ news, onClick }) => {
  const [showKeywordModal, setShowKeywordModal] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);
  const userEdit = getUserEditForNews(news.id);
  const hasKeywords = userEdit?.keywords && userEdit.keywords.length > 0;
  const sentiment = userEdit?.sentiment || news.sentiment;

  // Check if news is bookmarked on mount
  useEffect(() => {
    const checkBookmarkStatus = async () => {
      try {
        const result = await checkBookmark(news.id);
        setIsBookmarked(result.isBookmarked);
      } catch (error) {
        // User not logged in or error - ignore
      }
    };
    checkBookmarkStatus();
  }, [news.id]);

  const handleTagClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowKeywordModal(true);
  };

  const handleBookmark = async (e: React.MouseEvent) => {
    e.stopPropagation();

    if (bookmarkLoading) return;

    setBookmarkLoading(true);
    try {
      console.log(
        "Bookmark action:",
        isBookmarked ? "remove" : "add",
        "newsId:",
        news.id,
      );

      if (isBookmarked) {
        await removeBookmark(news.id);
        console.log("Bookmark removed successfully");
        setIsBookmarked(false);
      } else {
        const result = await addBookmark(news.id);
        console.log("Bookmark added successfully:", result);
        setIsBookmarked(true);
      }
    } catch (error: any) {
      console.error("Bookmark error:", error);
      if (error.message === "Not authenticated") {
        alert("برای ذخیره اخبار باید وارد شوید");
      } else {
        alert("خطا در ذخیره خبر: " + error.message);
      }
    } finally {
      setBookmarkLoading(false);
    }
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    // Share logic
  };

  return (
    <>
      <article
        className={`pro-news-card ${isHovered ? "hovered" : ""}`}
        onClick={onClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Image Section */}
        <div className="pro-card-image">
          <img src={news.image} alt={news.title} loading="lazy" />
          <div className="pro-card-image-overlay" />

          {/* Top Badges */}
          <div className="pro-card-top-badges"></div>

          {/* Quick Actions */}
          <div className="pro-card-actions">
            <button
              className={`pro-action-btn ${hasKeywords ? "active" : ""}`}
              onClick={handleTagClick}
              title="کلیدواژه‌ها"
            >
              <Tag size={16} />
              {hasKeywords && userEdit?.keywords && (
                <span className="action-badge">
                  {toPersianNumber(userEdit.keywords.length)}
                </span>
              )}
            </button>
            <button
              className={`pro-action-btn ${isBookmarked ? "bookmarked" : ""} ${bookmarkLoading ? "loading" : ""}`}
              onClick={handleBookmark}
              title={isBookmarked ? "حذف از ذخیره‌ها" : "ذخیره"}
              disabled={bookmarkLoading}
            >
              <Bookmark
                size={16}
                fill={isBookmarked ? "currentColor" : "none"}
              />
            </button>
            <button
              className="pro-action-btn"
              onClick={handleShare}
              title="اشتراک"
            >
              <Share2 size={16} />
            </button>
          </div>

          {/* Source Badge */}
          <div className="pro-source-badge">
            <span className="source-icon">
              <SourceIcon source={news.source} size={14} />
            </span>
            <span>{sourceLabels[news.source]}</span>
          </div>
        </div>

        {/* Content Section */}
        <div className="pro-card-content">
          {/* Sentiment & Topic Row */}
          <div className="pro-card-meta-row">
            {sentiment && (
              <span
                className="pro-sentiment-badge"
                style={{
                  backgroundColor: `${sentimentColors[sentiment]}20`,
                  color: sentimentColors[sentiment],
                  borderColor: sentimentColors[sentiment],
                }}
              >
                <span
                  className="sentiment-dot"
                  style={{ backgroundColor: sentimentColors[sentiment] }}
                />
                {sentimentLabels[sentiment]}
              </span>
            )}
            {news.location?.city && (
              <span className="pro-location">
                <MapPin size={12} />
                {news.location.city}
              </span>
            )}
          </div>

          {/* Title */}
          <h3 className="pro-card-title">{news.title}</h3>

          {/* Channel */}
          <div className="pro-card-channel">
            <span className="channel-name">{news.channel}</span>
          </div>

          {/* Keywords */}
          {hasKeywords && userEdit?.keywords && (
            <div className="pro-card-keywords">
              {userEdit.keywords.slice(0, 2).map((kw) => (
                <span key={kw} className="pro-keyword">
                  #{kw}
                </span>
              ))}
              {userEdit.keywords.length > 2 && (
                <span className="pro-keyword-more">
                  +{toPersianNumber(userEdit.keywords.length - 2)}
                </span>
              )}
            </div>
          )}

          {/* Footer Stats */}
          <div className="pro-card-footer">
            <div className="pro-card-stats">
              <span className="pro-stat">
                <TrendingUp size={14} />
                {toPersianNumber(news.engagement)}
              </span>
              <span className="pro-stat">
                <Eye size={14} />
                {toPersianNumber(Math.floor(news.engagement * 2.5))}
              </span>
            </div>
            <span className="pro-card-time">
              <Clock size={14} />
              {formatTimeAgo(news.timestamp)}
            </span>
          </div>
        </div>

        {/* Hover Gradient */}
        <div className="pro-card-hover-effect" />
      </article>

      {showKeywordModal && (
        <KeywordModal
          newsId={news.id}
          onClose={() => setShowKeywordModal(false)}
        />
      )}
    </>
  );
};

export default NewsCard;
