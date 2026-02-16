import React from "react";
import {
  Search,
  Filter,
  MapPin,
  MessageSquare,
  Radio,
  Hash,
  Flame,
  Calendar,
} from "lucide-react";
import type {
  FilterState,
  Sentiment,
  NewsSource,
  NewsTopic,
} from "../types/news";
import {
  sentimentLabels,
  sourceLabels,
  topicLabels,
  sentimentColors,
} from "../utils/helpers";
import PersianDateTimePicker from "./PersianDateTimePicker";

interface FilterPanelProps {
  filters: FilterState;
  onFilterChange: (filters: FilterState) => void;
}

export default function FilterPanel({
  filters,
  onFilterChange,
}: FilterPanelProps) {
  const toggleArrayFilter = <T extends string>(
    key: keyof FilterState,
    value: T
  ) => {
    const current = filters[key] as T[];
    const updated = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    onFilterChange({ ...filters, [key]: updated });
  };

  return (
    <div className="filter-panel">
      <div className="filter-header">
        <Filter size={18} />
        <h2>فیلترها</h2>
      </div>

      <div className="filter-search">
        <Search size={16} />
        <input
          type="text"
          placeholder="جستجوی خبر..."
          value={filters.searchQuery}
          onChange={(e) =>
            onFilterChange({ ...filters, searchQuery: e.target.value })
          }
        />
      </div>

      <div className="filter-sections">
        <div className="filter-section">
          <div className="filter-section-header">
            <Calendar size={14} />
            <span>بازه زمانی</span>
          </div>
          <PersianDateTimePicker
            startDate={filters.dateRange.start}
            endDate={filters.dateRange.end}
            onDateTimeChange={(start, end) =>
              onFilterChange({
                ...filters,
                dateRange: { start, end },
              })
            }
          />
        </div>

        <div className="filter-section">
          <div className="filter-section-header">
            <Flame size={14} />
            <span>نمایش هیت‌مپ</span>
          </div>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={filters.showHeatmap}
              onChange={(e) =>
                onFilterChange({ ...filters, showHeatmap: e.target.checked })
              }
            />
            <span className="toggle-slider"></span>
          </label>
        </div>

        <div className="filter-section">
          <div className="filter-section-header">
            <MapPin size={14} />
            <span>کلاستر مارکرها</span>
          </div>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={filters.showCluster}
              onChange={(e) =>
                onFilterChange({ ...filters, showCluster: e.target.checked })
              }
            />
            <span className="toggle-slider"></span>
          </label>
        </div>

        <div className="filter-section">
          <div className="filter-section-header">
            <MessageSquare size={14} />
            <span>احساس خبر</span>
          </div>
          <div className="filter-chips">
            {(Object.keys(sentimentLabels) as Sentiment[]).map((sentiment) => (
              <button
                key={sentiment}
                className={`filter-chip ${
                  filters.sentiment.includes(sentiment) ? "active" : ""
                }`}
                style={
                  {
                    "--chip-color": sentimentColors[sentiment],
                    borderColor: filters.sentiment.includes(sentiment)
                      ? sentimentColors[sentiment]
                      : undefined,
                  } as React.CSSProperties
                }
                onClick={() => toggleArrayFilter("sentiment", sentiment)}
              >
                {sentimentLabels[sentiment]}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-section">
          <div className="filter-section-header">
            <Radio size={14} />
            <span>منبع خبر</span>
          </div>
          <div className="filter-chips">
            {(Object.keys(sourceLabels) as NewsSource[]).map((source) => (
              <button
                key={source}
                className={`filter-chip ${
                  filters.source.includes(source) ? "active" : ""
                }`}
                onClick={() => toggleArrayFilter("source", source)}
              >
                {sourceLabels[source]}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-section">
          <div className="filter-section-header">
            <Hash size={14} />
            <span>موضوع خبر</span>
          </div>
          <div className="filter-chips">
            {(Object.keys(topicLabels) as NewsTopic[]).map((topic) => (
              <button
                key={topic}
                className={`filter-chip ${
                  filters.topic.includes(topic) ? "active" : ""
                }`}
                onClick={() => toggleArrayFilter("topic", topic)}
              >
                {topicLabels[topic]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <button
        className="reset-filters"
        onClick={() =>
          onFilterChange({
            sentiment: [],
            source: [],
            topic: [],
            searchQuery: "",
            showHeatmap: false,
            showCluster: false,
            dateRange: { start: null, end: null },
          })
        }
      >
        پاک کردن فیلترها
      </button>
    </div>
  );
}
