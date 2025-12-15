import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  PieChart,
  TrendingUp,
  Calendar,
  Download,
  Filter,
  MapPin,
  AlertTriangle,
  Smile,
  Frown,
  Meh,
} from 'lucide-react';
import type { AlertType, AlertSeverity, NewsTopic, NewsSource, Sentiment } from '../types/news';
import {
  alertTypeLabels,
  alertTypeColors,
  alertSeverityLabels,
  alertSeverityColors,
  topicLabels,
  sourceLabels,
  sentimentLabels,
  sentimentColors,
} from '../utils/helpers';

// Mock data for charts
const mockAlertsByType: Record<AlertType, number> = {
  political: 45,
  national_security: 23,
  military: 18,
  economic: 32,
  social: 56,
  cyber: 12,
  environmental: 8,
  health: 15,
  terrorism: 5,
};

const mockAlertsBySeverity: Record<AlertSeverity, number> = {
  critical: 12,
  high: 28,
  medium: 45,
  low: 35,
};

const mockSentimentTrend = [
  { date: '۱۴۰۳/۰۹/۰۱', positive: 45, negative: 30, neutral: 25 },
  { date: '۱۴۰۳/۰۹/۰۲', positive: 40, negative: 35, neutral: 25 },
  { date: '۱۴۰۳/۰۹/۰۳', positive: 50, negative: 25, neutral: 25 },
  { date: '۱۴۰۳/۰۹/۰۴', positive: 35, negative: 40, neutral: 25 },
  { date: '۱۴۰۳/۰۹/۰۵', positive: 55, negative: 20, neutral: 25 },
  { date: '۱۴۰۳/۰۹/۰۶', positive: 48, negative: 32, neutral: 20 },
  { date: '۱۴۰۳/۰۹/۰۷', positive: 42, negative: 38, neutral: 20 },
];

const mockTopLocations = [
  { name: 'تهران', count: 156 },
  { name: 'مشهد', count: 89 },
  { name: 'اصفهان', count: 67 },
  { name: 'شیراز', count: 45 },
  { name: 'تبریز', count: 38 },
];

const mockSourceDistribution: Record<NewsSource, number> = {
  telegram: 35,
  twitter: 28,
  news_agency: 20,
  instagram: 12,
  facebook: 5,
};

const mockTopicDistribution: Record<NewsTopic, number> = {
  politics: 25,
  economy: 18,
  social: 15,
  sports: 12,
  technology: 10,
  health: 8,
  environment: 5,
  culture: 4,
  accident: 3,
};

type TimeRange = '7d' | '30d' | '90d' | 'all';

const ReportsPage: React.FC = () => {
  const [timeRange, setTimeRange] = useState<TimeRange>('7d');

  const totalAlerts = useMemo(() => {
    return Object.values(mockAlertsBySeverity).reduce((a, b) => a + b, 0);
  }, []);

  const totalSentiment = useMemo(() => {
    const last = mockSentimentTrend[mockSentimentTrend.length - 1];
    return { positive: last.positive, negative: last.negative, neutral: last.neutral };
  }, []);

  const maxAlertType = Math.max(...Object.values(mockAlertsByType));
  const maxSource = Math.max(...Object.values(mockSourceDistribution));
  const maxTopic = Math.max(...Object.values(mockTopicDistribution));

  return (
    <div className="reports-page">
      <header className="reports-header">
        <Link to="/" className="back-link">
          <ArrowRight size={20} />
          بازگشت به نقشه
        </Link>
        <h1>
          <BarChart3 size={24} />
          گزارش‌گیری
        </h1>
        <div className="header-actions">
          <div className="time-range-selector">
            <Calendar size={16} />
            <select value={timeRange} onChange={(e) => setTimeRange(e.target.value as TimeRange)}>
              <option value="7d">۷ روز اخیر</option>
              <option value="30d">۳۰ روز اخیر</option>
              <option value="90d">۹۰ روز اخیر</option>
              <option value="all">همه زمان‌ها</option>
            </select>
          </div>
          <button className="export-btn">
            <Download size={18} />
            خروجی PDF
          </button>
        </div>
      </header>

      <div className="reports-container">
        {/* Summary Cards */}
        <div className="summary-cards">
          <div className="summary-card alerts">
            <AlertTriangle size={24} />
            <div className="summary-info">
              <span className="summary-value">{totalAlerts}</span>
              <span className="summary-label">کل هشدارها</span>
            </div>
          </div>
          <div className="summary-card positive">
            <Smile size={24} />
            <div className="summary-info">
              <span className="summary-value">{totalSentiment.positive}%</span>
              <span className="summary-label">اخبار مثبت</span>
            </div>
          </div>
          <div className="summary-card negative">
            <Frown size={24} />
            <div className="summary-info">
              <span className="summary-value">{totalSentiment.negative}%</span>
              <span className="summary-label">اخبار منفی</span>
            </div>
          </div>
          <div className="summary-card neutral">
            <Meh size={24} />
            <div className="summary-info">
              <span className="summary-value">{totalSentiment.neutral}%</span>
              <span className="summary-label">اخبار خنثی</span>
            </div>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="charts-grid">
          {/* Alerts by Severity */}
          <div className="chart-card">
            <h3>
              <PieChart size={18} />
              هشدارها بر اساس درجه بحرانی
            </h3>
            <div className="pie-chart-container">
              <div className="pie-chart">
                {Object.entries(mockAlertsBySeverity).map(([severity, count], index) => {
                  const total = Object.values(mockAlertsBySeverity).reduce((a, b) => a + b, 0);
                  const percentage = (count / total) * 100;
                  const previousPercentages = Object.values(mockAlertsBySeverity)
                    .slice(0, index)
                    .reduce((a, b) => a + (b / total) * 100, 0);
                  
                  return (
                    <div
                      key={severity}
                      className="pie-segment"
                      style={{
                        background: `conic-gradient(
                          transparent ${previousPercentages}%,
                          ${alertSeverityColors[severity as AlertSeverity]} ${previousPercentages}%,
                          ${alertSeverityColors[severity as AlertSeverity]} ${previousPercentages + percentage}%,
                          transparent ${previousPercentages + percentage}%
                        )`,
                      }}
                    />
                  );
                })}
              </div>
              <div className="pie-legend">
                {Object.entries(mockAlertsBySeverity).map(([severity, count]) => (
                  <div key={severity} className="legend-item">
                    <span
                      className="legend-color"
                      style={{ background: alertSeverityColors[severity as AlertSeverity] }}
                    />
                    <span className="legend-label">
                      {alertSeverityLabels[severity as AlertSeverity]}
                    </span>
                    <span className="legend-value">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Alerts by Type */}
          <div className="chart-card">
            <h3>
              <BarChart3 size={18} />
              هشدارها بر اساس دسته‌بندی
            </h3>
            <div className="bar-chart">
              {Object.entries(mockAlertsByType).map(([type, count]) => (
                <div key={type} className="bar-item">
                  <span className="bar-label">{alertTypeLabels[type as AlertType]}</span>
                  <div className="bar-container">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${(count / maxAlertType) * 100}%`,
                        background: alertTypeColors[type as AlertType],
                      }}
                    />
                  </div>
                  <span className="bar-value">{count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Sentiment Trend */}
          <div className="chart-card wide">
            <h3>
              <TrendingUp size={18} />
              روند احساسات خبری
            </h3>
            <div className="line-chart">
              <div className="chart-area">
                {mockSentimentTrend.map((day, index) => (
                  <div key={index} className="chart-column">
                    <div className="stacked-bar">
                      <div
                        className="stack positive"
                        style={{ height: `${day.positive}%` }}
                        title={`مثبت: ${day.positive}%`}
                      />
                      <div
                        className="stack neutral"
                        style={{ height: `${day.neutral}%` }}
                        title={`خنثی: ${day.neutral}%`}
                      />
                      <div
                        className="stack negative"
                        style={{ height: `${day.negative}%` }}
                        title={`منفی: ${day.negative}%`}
                      />
                    </div>
                    <span className="chart-label">{day.date.split('/')[2]}</span>
                  </div>
                ))}
              </div>
              <div className="chart-legend">
                <span className="legend-item">
                  <span className="dot positive" /> مثبت
                </span>
                <span className="legend-item">
                  <span className="dot neutral" /> خنثی
                </span>
                <span className="legend-item">
                  <span className="dot negative" /> منفی
                </span>
              </div>
            </div>
          </div>

          {/* Top Locations */}
          <div className="chart-card">
            <h3>
              <MapPin size={18} />
              مناطق پرخبر
            </h3>
            <div className="locations-list">
              {mockTopLocations.map((location, index) => (
                <div key={location.name} className="location-item">
                  <span className="location-rank">{index + 1}</span>
                  <span className="location-name">{location.name}</span>
                  <div className="location-bar">
                    <div
                      className="location-fill"
                      style={{ width: `${(location.count / mockTopLocations[0].count) * 100}%` }}
                    />
                  </div>
                  <span className="location-count">{location.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Source Distribution */}
          <div className="chart-card">
            <h3>
              <PieChart size={18} />
              توزیع منابع خبری
            </h3>
            <div className="horizontal-bars">
              {Object.entries(mockSourceDistribution).map(([source, count]) => (
                <div key={source} className="h-bar-item">
                  <span className="h-bar-label">{sourceLabels[source as NewsSource]}</span>
                  <div className="h-bar-container">
                    <div
                      className="h-bar-fill"
                      style={{ width: `${(count / maxSource) * 100}%` }}
                    />
                    <span className="h-bar-value">{count}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Topic Distribution */}
          <div className="chart-card">
            <h3>
              <BarChart3 size={18} />
              توزیع موضوعات
            </h3>
            <div className="horizontal-bars">
              {Object.entries(mockTopicDistribution)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 6)
                .map(([topic, count]) => (
                  <div key={topic} className="h-bar-item">
                    <span className="h-bar-label">{topicLabels[topic as NewsTopic]}</span>
                    <div className="h-bar-container">
                      <div
                        className="h-bar-fill topic"
                        style={{ width: `${(count / maxTopic) * 100}%` }}
                      />
                      <span className="h-bar-value">{count}%</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;
