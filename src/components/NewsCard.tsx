import React, { useState } from 'react';
import type { NewsItem } from '../types/news';
import { Clock, Tag } from 'lucide-react';
import KeywordModal from './KeywordModal';
import { getUserEditForNews } from '../utils/userEdits';

interface NewsCardProps {
  news: NewsItem;
  onClick: () => void;
}

const alertLabels = {
  breaking: 'فوری',
  urgent: 'مهم',
  important: 'قابل توجه',
  normal: 'عادی',
  low: 'کم‌اهمیت',
};

const alertColors = {
  breaking: '#ef4444',
  urgent: '#f97316',
  important: '#eab308',
  normal: '#22c55e',
  low: '#6b7280',
};

const sourceLabels = {
  twitter: 'توییتر',
  telegram: 'تلگرام',
  instagram: 'اینستاگرام',
  facebook: 'فیسبوک',
  news_agency: 'خبرگزاری',
};

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return 'لحظاتی پیش';
  if (hours < 24) return `${hours} ساعت پیش`;
  const days = Math.floor(hours / 24);
  return `${days} روز پیش`;
}

const NewsCard: React.FC<NewsCardProps> = ({ news, onClick }) => {
  const [showKeywordModal, setShowKeywordModal] = useState(false);
  const userEdit = getUserEditForNews(news.id);
  const hasKeywords = userEdit?.keywords && userEdit.keywords.length > 0;

  // Get alertCategory from userEdit or news
  const alertCategory = userEdit?.alertCategory || news.alertCategory;

  const handleTagClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowKeywordModal(true);
  };

  return (
    <>
      <div className="news-card" onClick={onClick}>
        <div className="news-card-image">
          <img src={news.image} alt={news.title} loading="lazy" />
          {alertCategory && (
            <span 
              className="news-card-alert"
              style={{ backgroundColor: alertColors[alertCategory] }}
            >
              {alertLabels[alertCategory]}
            </span>
          )}
          <button 
            className={`news-card-tag-btn ${hasKeywords ? 'has-keywords' : ''}`}
            onClick={handleTagClick}
            title="کلیدواژه‌ها"
          >
            <Tag size={16} />
            {hasKeywords && <span className="keyword-count">{userEdit.keywords.length}</span>}
          </button>
        </div>
        <div className="news-card-content">
          <h3 className="news-card-title">{news.title}</h3>
          <div className="news-card-channel">
            <span className="channel-source">{sourceLabels[news.source]}</span>
            <span className="channel-name">{news.channel}</span>
          </div>
          {hasKeywords && (
            <div className="news-card-keywords">
              {userEdit.keywords.slice(0, 3).map(kw => (
                <span key={kw} className="card-keyword">{kw}</span>
              ))}
              {userEdit.keywords.length > 3 && (
                <span className="card-keyword-more">+{userEdit.keywords.length - 3}</span>
              )}
            </div>
          )}
          <div className="news-card-footer">
            <span className="news-card-time">
              <Clock size={14} />
              {formatTimeAgo(news.timestamp)}
            </span>
          </div>
        </div>
      </div>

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
