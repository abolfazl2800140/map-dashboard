import React from 'react';
import { Search, Filter, MessageSquare, AlertTriangle, Radio, Hash } from 'lucide-react';
import type { FilterState, Sentiment, AlertCategory, NewsSource, NewsTopic } from '../types/news';
import { 
  sentimentLabels, 
  alertCategoryLabels, 
  sourceLabels, 
  topicLabels,
  sentimentColors,
  alertCategoryColors 
} from '../utils/helpers';

interface NewsListSidebarProps {
  filters: FilterState;
  onFilterChange: (filters: FilterState) => void;
}

export default function NewsListSidebar({ filters, onFilterChange }: NewsListSidebarProps) {
  const toggleArrayFilter = <T extends string>(
    key: keyof FilterState,
    value: T
  ) => {
    const current = filters[key] as T[];
    const updated = current.includes(value)
      ? current.filter(v => v !== value)
      : [...current, value];
    onFilterChange({ ...filters, [key]: updated });
  };

  const hasActiveFilters = 
    filters.sentiment.length > 0 ||
    filters.alertCategory.length > 0 ||
    filters.source.length > 0 ||
    filters.topic.length > 0 ||
    filters.searchQuery !== '';

  return (
    <aside className="news-list-sidebar">
      <div className="sidebar-filter-header">
        <Filter size={20} />
        <h2>فیلترها</h2>
      </div>

      <div className="sidebar-filter-search">
        <Search size={18} />
        <input
          type="text"
          placeholder="جستجوی خبر..."
          value={filters.searchQuery}
          onChange={(e) => onFilterChange({ ...filters, searchQuery: e.target.value })}
        />
      </div>

      <div className="sidebar-filter-section">
        <div className="sidebar-filter-section-header">
          <MessageSquare size={16} />
          <span>احساس خبر</span>
        </div>
        <div className="sidebar-filter-chips">
          {(Object.keys(sentimentLabels) as Sentiment[]).map(sentiment => (
            <button
              key={sentiment}
              className={`sidebar-filter-chip ${filters.sentiment.includes(sentiment) ? 'active' : ''}`}
              style={{ 
                '--chip-color': sentimentColors[sentiment],
              } as React.CSSProperties}
              onClick={() => toggleArrayFilter('sentiment', sentiment)}
            >
              {sentimentLabels[sentiment]}
            </button>
          ))}
        </div>
      </div>

      <div className="sidebar-filter-section">
        <div className="sidebar-filter-section-header">
          <AlertTriangle size={16} />
          <span>سطح هشدار</span>
        </div>
        <div className="sidebar-filter-chips">
          {(Object.keys(alertCategoryLabels) as AlertCategory[]).map(alert => (
            <button
              key={alert}
              className={`sidebar-filter-chip ${filters.alertCategory.includes(alert) ? 'active' : ''}`}
              style={{ 
                '--chip-color': alertCategoryColors[alert],
              } as React.CSSProperties}
              onClick={() => toggleArrayFilter('alertCategory', alert)}
            >
              {alertCategoryLabels[alert]}
            </button>
          ))}
        </div>
      </div>

      <div className="sidebar-filter-section">
        <div className="sidebar-filter-section-header">
          <Radio size={16} />
          <span>منبع خبر</span>
        </div>
        <div className="sidebar-filter-chips">
          {(Object.keys(sourceLabels) as NewsSource[]).map(source => (
            <button
              key={source}
              className={`sidebar-filter-chip ${filters.source.includes(source) ? 'active' : ''}`}
              onClick={() => toggleArrayFilter('source', source)}
            >
              {sourceLabels[source]}
            </button>
          ))}
        </div>
      </div>

      <div className="sidebar-filter-section">
        <div className="sidebar-filter-section-header">
          <Hash size={16} />
          <span>موضوع خبر</span>
        </div>
        <div className="sidebar-filter-chips">
          {(Object.keys(topicLabels) as NewsTopic[]).map(topic => (
            <button
              key={topic}
              className={`sidebar-filter-chip ${filters.topic.includes(topic) ? 'active' : ''}`}
              onClick={() => toggleArrayFilter('topic', topic)}
            >
              {topicLabels[topic]}
            </button>
          ))}
        </div>
      </div>

      {hasActiveFilters && (
        <button 
          className="sidebar-reset-filters"
          onClick={() => onFilterChange({
            sentiment: [],
            alertCategory: [],
            source: [],
            topic: [],
            searchQuery: '',
            showHeatmap: false,
            dateRange: { start: null, end: null }
          })}
        >
          پاک کردن فیلترها
        </button>
      )}
    </aside>
  );
}
