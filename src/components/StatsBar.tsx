import React from "react";
import { TrendingUp, Smile, Frown, Meh, MapPin } from "lucide-react";
import type { NewsItem } from "../types/news";

interface StatsBarProps {
  news: NewsItem[];
}

export default function StatsBar({ news }: StatsBarProps) {
  const stats = {
    total: news.length,
    positive: news.filter((n) => n.sentiment === "positive").length,
    negative: news.filter((n) => n.sentiment === "negative").length,
    neutral: news.filter((n) => n.sentiment === "neutral").length,
    withLocation: news.filter((n) => n.location).length,
    totalEngagement: news.reduce((sum, n) => sum + n.engagement, 0),
  };

  return (
    <div className="stats-bar">
      <div className="stat-item">
        <TrendingUp size={18} />
        <div className="stat-content">
          <span className="stat-value">
            {stats.total.toLocaleString("fa-IR")}
          </span>
          <span className="stat-label">کل اخبار</span>
        </div>
      </div>

      <div className="stat-item positive">
        <Smile size={18} />
        <div className="stat-content">
          <span className="stat-value">
            {stats.positive.toLocaleString("fa-IR")}
          </span>
          <span className="stat-label">مثبت</span>
        </div>
      </div>

      <div className="stat-item negative">
        <Frown size={18} />
        <div className="stat-content">
          <span className="stat-value">
            {stats.negative.toLocaleString("fa-IR")}
          </span>
          <span className="stat-label">منفی</span>
        </div>
      </div>

      <div className="stat-item neutral">
        <Meh size={18} />
        <div className="stat-content">
          <span className="stat-value">
            {stats.neutral.toLocaleString("fa-IR")}
          </span>
          <span className="stat-label">خنثی</span>
        </div>
      </div>

      <div className="stat-item">
        <MapPin size={18} />
        <div className="stat-content">
          <span className="stat-value">
            {stats.withLocation.toLocaleString("fa-IR")}
          </span>
          <span className="stat-label">با موقعیت</span>
        </div>
      </div>
    </div>
  );
}
