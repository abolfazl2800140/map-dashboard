import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  ComposedChart,
  Line,
} from "recharts";
import {
  BarChart3,
  PieChart as PieChartIcon,
  TrendingUp,
  Calendar,
  Download,
  MapPin,
  AlertTriangle,
  Smile,
  Frown,
  Meh,
  Activity,
  ChevronDown,
  Check,
  Loader,
} from "lucide-react";
import SourceIcon from "../components/SourceIcon";
import {
  alertTypeLabels,
  alertSeverityLabels,
  topicLabels,
  sourceLabels,
  toPersianNumber,
} from "../utils/helpers";
import { fetchReportsData, type ReportsData } from "../services/reportsApi";
import "./ReportsPage.css";

// Color palette
const COLORS = {
  primary: "#6366f1",
  secondary: "#8b5cf6",
  success: "#10b981",
  warning: "#f59e0b",
  danger: "#ef4444",
  info: "#3b82f6",
  pink: "#ec4899",
  cyan: "#06b6d4",
  orange: "#f97316",
};

const SEVERITY_COLORS = {
  critical: "#ef4444",
  high: "#f59e0b",
  medium: "#3b82f6",
  low: "#10b981",
};

const GRADIENT_COLORS = [
  ["#6366f1", "#8b5cf6"],
  ["#10b981", "#34d399"],
  ["#f59e0b", "#fbbf24"],
  ["#ef4444", "#f87171"],
  ["#3b82f6", "#60a5fa"],
  ["#ec4899", "#f472b6"],
];

// Mock data based on time range
const getDataByTimeRange = (timeRange: TimeRange) => {
  const multiplier = {
    "7d": 1,
    "30d": 4,
    "90d": 12,
    all: 20,
  }[timeRange];

  const alertsByTypeData = [
    {
      name: alertTypeLabels.political,
      value: Math.round(45 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      name: alertTypeLabels.national_security,
      value: Math.round(23 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      name: alertTypeLabels.military,
      value: Math.round(18 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      name: alertTypeLabels.economic,
      value: Math.round(32 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      name: alertTypeLabels.social,
      value: Math.round(56 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      name: alertTypeLabels.cyber,
      value: Math.round(12 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      name: alertTypeLabels.environmental,
      value: Math.round(8 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      name: alertTypeLabels.health,
      value: Math.round(15 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      name: alertTypeLabels.terrorism,
      value: Math.round(5 * multiplier * (0.8 + Math.random() * 0.4)),
    },
  ];

  const alertsBySeverityData = [
    {
      name: alertSeverityLabels.critical,
      value: Math.round(12 * multiplier * (0.8 + Math.random() * 0.4)),
      color: SEVERITY_COLORS.critical,
    },
    {
      name: alertSeverityLabels.high,
      value: Math.round(28 * multiplier * (0.8 + Math.random() * 0.4)),
      color: SEVERITY_COLORS.high,
    },
    {
      name: alertSeverityLabels.medium,
      value: Math.round(45 * multiplier * (0.8 + Math.random() * 0.4)),
      color: SEVERITY_COLORS.medium,
    },
    {
      name: alertSeverityLabels.low,
      value: Math.round(35 * multiplier * (0.8 + Math.random() * 0.4)),
      color: SEVERITY_COLORS.low,
    },
  ];

  const daysCount = { "7d": 7, "30d": 30, "90d": 90, all: 120 }[timeRange];
  const sentimentTrendData = Array.from(
    { length: Math.min(daysCount, 14) },
    (_, i) => ({
      date: toPersianNumber(i + 1).padStart(2, "۰"),
      positive: Math.round(35 + Math.random() * 25),
      negative: Math.round(20 + Math.random() * 25),
      neutral: Math.round(15 + Math.random() * 15),
    }),
  );

  const topLocationsData = [
    {
      name: "تهران",
      count: Math.round(156 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      name: "مشهد",
      count: Math.round(89 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      name: "اصفهان",
      count: Math.round(67 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      name: "شیراز",
      count: Math.round(45 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      name: "تبریز",
      count: Math.round(38 * multiplier * (0.8 + Math.random() * 0.4)),
    },
  ];

  const sourceDistributionData = [
    {
      name: sourceLabels.telegram,
      value: Math.round(35 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      name: sourceLabels.twitter,
      value: Math.round(28 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      name: sourceLabels.news_agency,
      value: Math.round(20 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      name: sourceLabels.instagram,
      value: Math.round(12 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      name: sourceLabels.facebook,
      value: Math.round(5 * multiplier * (0.8 + Math.random() * 0.4)),
    },
  ];

  const topicDistributionData = [
    {
      name: topicLabels.politics,
      value: Math.round(25 * (0.8 + Math.random() * 0.4)),
      color: "#6366f1",
    },
    {
      name: topicLabels.economy,
      value: Math.round(18 * (0.8 + Math.random() * 0.4)),
      color: "#10b981",
    },
    {
      name: topicLabels.social,
      value: Math.round(15 * (0.8 + Math.random() * 0.4)),
      color: "#f59e0b",
    },
    {
      name: topicLabels.sports,
      value: Math.round(12 * (0.8 + Math.random() * 0.4)),
      color: "#ef4444",
    },
    {
      name: topicLabels.technology,
      value: Math.round(10 * (0.8 + Math.random() * 0.4)),
      color: "#3b82f6",
    },
    {
      name: topicLabels.health,
      value: Math.round(8 * (0.8 + Math.random() * 0.4)),
      color: "#ec4899",
    },
  ];

  const weeklyActivityData = [
    {
      day: "شنبه",
      news: Math.round(120 * multiplier * (0.8 + Math.random() * 0.4)),
      alerts: Math.round(15 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      day: "یکشنبه",
      news: Math.round(98 * multiplier * (0.8 + Math.random() * 0.4)),
      alerts: Math.round(12 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      day: "دوشنبه",
      news: Math.round(145 * multiplier * (0.8 + Math.random() * 0.4)),
      alerts: Math.round(22 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      day: "سه‌شنبه",
      news: Math.round(132 * multiplier * (0.8 + Math.random() * 0.4)),
      alerts: Math.round(18 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      day: "چهارشنبه",
      news: Math.round(156 * multiplier * (0.8 + Math.random() * 0.4)),
      alerts: Math.round(25 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      day: "پنج‌شنبه",
      news: Math.round(89 * multiplier * (0.8 + Math.random() * 0.4)),
      alerts: Math.round(10 * multiplier * (0.8 + Math.random() * 0.4)),
    },
    {
      day: "جمعه",
      news: Math.round(67 * multiplier * (0.8 + Math.random() * 0.4)),
      alerts: Math.round(8 * multiplier * (0.8 + Math.random() * 0.4)),
    },
  ];

  return {
    alertsByTypeData,
    alertsBySeverityData,
    sentimentTrendData,
    topLocationsData,
    sourceDistributionData,
    topicDistributionData,
    weeklyActivityData,
  };
};

type TimeRange = "7d" | "30d" | "90d" | "all";

const timeRangeOptions: { value: TimeRange; label: string }[] = [
  { value: "7d", label: "۷ روز اخیر" },
  { value: "30d", label: "۳۰ روز اخیر" },
  { value: "90d", label: "۹۰ روز اخیر" },
  { value: "all", label: "همه زمان‌ها" },
];

// Custom tooltip component
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="custom-tooltip">
        {label && <p className="tooltip-label">{label}</p>}
        {payload.map((entry: any, index: number) => (
          <div key={index} className="tooltip-row">
            <span
              className="tooltip-dot"
              style={{ background: entry.color || entry.fill }}
            />
            <span className="tooltip-name">{entry.name}</span>
            <span className="tooltip-value">
              {toPersianNumber(entry.value)}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

// Custom legend for source distribution with icons
const CustomSourceLegend = ({ payload }: any) => {
  const sourceMap: Record<string, any> = {
    [sourceLabels.telegram]: "telegram",
    [sourceLabels.twitter]: "twitter",
    [sourceLabels.instagram]: "instagram",
    [sourceLabels.facebook]: "facebook",
    [sourceLabels.news_agency]: "news_agency",
    [sourceLabels.rss]: "rss",
  };

  return (
    <div className="custom-legend">
      {payload.map((entry: any, index: number) => (
        <div key={index} className="legend-item">
          <span className="legend-dot" style={{ background: entry.color }} />
          <SourceIcon
            source={sourceMap[entry.value] || "news_agency"}
            size={14}
            className="legend-icon"
          />
          <span className="legend-label">{entry.value}</span>
        </div>
      ))}
    </div>
  );
};

// Persian number formatter for axis ticks
const formatPersianTick = (value: number) => toPersianNumber(value);

const ReportsPage: React.FC = () => {
  const [timeRange, setTimeRange] = useState<TimeRange>("7d");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reportsData, setReportsData] = useState<ReportsData | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fetch reports data
  useEffect(() => {
    const loadReports = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchReportsData(timeRange);
        setReportsData(data);
      } catch (err) {
        console.error("Error loading reports:", err);
        setError("خطا در دریافت داده‌های گزارش");
      } finally {
        setLoading(false);
      }
    };
    loadReports();
  }, [timeRange]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = timeRangeOptions.find(
    (opt) => opt.value === timeRange,
  );

  // Get data based on selected time range - use real data if available
  const data = useMemo(() => {
    if (!reportsData) {
      return getDataByTimeRange(timeRange);
    }

    // Transform real data to match chart format
    const sentimentMap: Record<string, string> = {
      positive: "مثبت",
      negative: "منفی",
      neutral: "خنثی",
    };

    const sourceMap: Record<string, string> = {
      telegram: sourceLabels.telegram,
      twitter: sourceLabels.twitter,
      instagram: sourceLabels.instagram,
      facebook: sourceLabels.facebook,
      news_agency: sourceLabels.news_agency,
      rss: sourceLabels.rss,
      website: sourceLabels.website,
    };

    const topicMap: Record<string, string> = {
      politics: topicLabels.politics,
      economy: topicLabels.economy,
      social: topicLabels.social,
      sports: topicLabels.sports,
      technology: topicLabels.technology,
      health: topicLabels.health,
      culture: topicLabels.culture,
      science: topicLabels.science,
      environment: topicLabels.environment,
      education: topicLabels.education,
    };

    return {
      alertsByTypeData: reportsData.alertsByType.map((item) => ({
        name:
          alertTypeLabels[item.type as keyof typeof alertTypeLabels] ||
          item.type,
        value: item.count,
      })),
      alertsBySeverityData: reportsData.alertsBySeverity.map((item) => ({
        name:
          alertSeverityLabels[
            item.severity as keyof typeof alertSeverityLabels
          ] || item.severity,
        value: item.count,
        color:
          SEVERITY_COLORS[item.severity as keyof typeof SEVERITY_COLORS] ||
          SEVERITY_COLORS.low,
      })),
      sentimentTrendData: reportsData.sentimentTrend.map((item) => ({
        date: new Date(item.date).toLocaleDateString("fa-IR", {
          month: "numeric",
          day: "numeric",
        }),
        positive: item.positive,
        negative: item.negative,
        neutral: item.neutral,
      })),
      topLocationsData: reportsData.locationStats.slice(0, 5).map((item) => ({
        name: item.city,
        count: item.count,
      })),
      sourceDistributionData: reportsData.sourceStats.map((item) => ({
        name: sourceMap[item.source] || item.source,
        value: item.count,
      })),
      topicDistributionData: reportsData.topicStats.map((item, index) => ({
        name: topicMap[item.topic] || item.topic,
        value: item.count,
        color: Object.values(COLORS)[index % Object.values(COLORS).length],
      })),
      weeklyActivityData: reportsData.weeklyActivity,
    };
  }, [timeRange, reportsData]);

  const {
    alertsByTypeData,
    alertsBySeverityData,
    sentimentTrendData,
    topLocationsData,
    sourceDistributionData,
    topicDistributionData,
    weeklyActivityData,
  } = data;

  const totalAlerts = useMemo(() => {
    return alertsBySeverityData.reduce((a, b) => a + b.value, 0);
  }, [alertsBySeverityData]);

  const totalSentiment = useMemo(() => {
    if (!reportsData || reportsData.sentimentStats.length === 0) {
      const last = sentimentTrendData[sentimentTrendData.length - 1];
      return {
        positive: last?.positive || 0,
        negative: last?.negative || 0,
        neutral: last?.neutral || 0,
      };
    }

    // Calculate percentages from real data
    const total = reportsData.sentimentStats.reduce(
      (sum, item) => sum + item.count,
      0,
    );
    const positive =
      reportsData.sentimentStats.find((s) => s.sentiment === "positive")
        ?.count || 0;
    const negative =
      reportsData.sentimentStats.find((s) => s.sentiment === "negative")
        ?.count || 0;
    const neutral =
      reportsData.sentimentStats.find((s) => s.sentiment === "neutral")
        ?.count || 0;

    return {
      positive: total > 0 ? Math.round((positive / total) * 100) : 0,
      negative: total > 0 ? Math.round((negative / total) * 100) : 0,
      neutral: total > 0 ? Math.round((neutral / total) * 100) : 0,
    };
  }, [sentimentTrendData, reportsData]);

  const onPieEnter = (_: any, index: number) => setActiveIndex(index);
  const onPieLeave = () => setActiveIndex(null);

  return (
    <div className="reports-page">
      <header className="reports-header">
        <h1>
          <BarChart3 size={24} />
          گزارش‌گیری
        </h1>
        <div className="header-actions">
          <div className="time-range-dropdown" ref={dropdownRef}>
            <button
              className={`dropdown-trigger ${isDropdownOpen ? "open" : ""}`}
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            >
              <Calendar size={18} />
              <span className="dropdown-value">{selectedOption?.label}</span>
              <ChevronDown
                size={16}
                className={`dropdown-arrow ${isDropdownOpen ? "rotated" : ""}`}
              />
            </button>
            {isDropdownOpen && (
              <div className="dropdown-menu">
                {timeRangeOptions.map((option) => (
                  <button
                    key={option.value}
                    className={`dropdown-item ${
                      timeRange === option.value ? "selected" : ""
                    }`}
                    onClick={() => {
                      setTimeRange(option.value);
                      setIsDropdownOpen(false);
                    }}
                  >
                    <span className="item-label">{option.label}</span>
                    {timeRange === option.value && (
                      <Check size={16} className="item-check" />
                    )}
                  </button>
                ))}
              </div>
            )}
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
              <span className="summary-value">
                {toPersianNumber(totalAlerts)}
              </span>
              <span className="summary-label">کل هشدارها</span>
            </div>
          </div>
          <div className="summary-card positive">
            <Smile size={24} />
            <div className="summary-info">
              <span className="summary-value">
                {toPersianNumber(totalSentiment.positive)}%
              </span>
              <span className="summary-label">اخبار مثبت</span>
            </div>
          </div>
          <div className="summary-card negative">
            <Frown size={24} />
            <div className="summary-info">
              <span className="summary-value">
                {toPersianNumber(totalSentiment.negative)}%
              </span>
              <span className="summary-label">اخبار منفی</span>
            </div>
          </div>
          <div className="summary-card neutral">
            <Meh size={24} />
            <div className="summary-info">
              <span className="summary-value">
                {toPersianNumber(totalSentiment.neutral)}%
              </span>
              <span className="summary-label">اخبار خنثی</span>
            </div>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="charts-grid">
          {/* Sentiment Trend - Area Chart */}
          <div className="chart-card wide">
            <h3>
              <TrendingUp size={18} /> روند احساسات خبری
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={sentimentTrendData}>
                <defs>
                  <linearGradient
                    id="colorPositive"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor={COLORS.success}
                      stopOpacity={0.8}
                    />
                    <stop
                      offset="95%"
                      stopColor={COLORS.success}
                      stopOpacity={0.1}
                    />
                  </linearGradient>
                  <linearGradient
                    id="colorNegative"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor={COLORS.danger}
                      stopOpacity={0.8}
                    />
                    <stop
                      offset="95%"
                      stopColor={COLORS.danger}
                      stopOpacity={0.1}
                    />
                  </linearGradient>
                  <linearGradient id="colorNeutral" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor={COLORS.info}
                      stopOpacity={0.8}
                    />
                    <stop
                      offset="95%"
                      stopColor={COLORS.info}
                      stopOpacity={0.1}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.1)"
                />
                <XAxis dataKey="date" stroke="#888" />
                <YAxis stroke="#888" tickFormatter={formatPersianTick} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="positive"
                  name="مثبت"
                  stroke={COLORS.success}
                  fillOpacity={1}
                  fill="url(#colorPositive)"
                  animationDuration={1500}
                  animationEasing="ease-out"
                />
                <Area
                  type="monotone"
                  dataKey="neutral"
                  name="خنثی"
                  stroke={COLORS.info}
                  fillOpacity={1}
                  fill="url(#colorNeutral)"
                  animationDuration={1500}
                  animationEasing="ease-out"
                  animationBegin={300}
                />
                <Area
                  type="monotone"
                  dataKey="negative"
                  name="منفی"
                  stroke={COLORS.danger}
                  fillOpacity={1}
                  fill="url(#colorNegative)"
                  animationDuration={1500}
                  animationEasing="ease-out"
                  animationBegin={600}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Alerts by Severity - Pie Chart */}
          <div className="chart-card">
            <h3>
              <PieChartIcon size={18} /> هشدارها بر اساس درجه بحرانی
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={alertsBySeverityData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  animationDuration={1500}
                  animationEasing="ease-out"
                  onMouseEnter={onPieEnter}
                  onMouseLeave={onPieLeave}
                >
                  {alertsBySeverityData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.color}
                      stroke="transparent"
                      style={{
                        filter:
                          activeIndex === index
                            ? "drop-shadow(0 0 8px rgba(0,0,0,0.3))"
                            : "none",
                        transform:
                          activeIndex === index ? "scale(1.05)" : "scale(1)",
                        transformOrigin: "center",
                        transition: "all 0.3s ease",
                      }}
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Alerts by Type - Custom Bar List */}
          <div className="chart-card">
            <h3>
              <BarChart3 size={18} /> هشدارها بر اساس دسته‌بندی
            </h3>
            <div className="custom-bar-list">
              {alertsByTypeData.map((item, index) => {
                const maxValue = Math.max(
                  ...alertsByTypeData.map((d) => d.value),
                );
                const percentage = (item.value / maxValue) * 100;
                return (
                  <div key={index} className="custom-bar-item">
                    <span className="custom-bar-label">{item.name}</span>
                    <div className="custom-bar-track">
                      <div
                        className="custom-bar-fill"
                        style={{
                          width: `${percentage}%`,
                          background: `linear-gradient(90deg, ${COLORS.primary}, ${COLORS.secondary})`,
                        }}
                      />
                    </div>
                    <span className="custom-bar-value">
                      {toPersianNumber(item.value)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Weekly Activity - Composed Chart */}
          <div className="chart-card wide">
            <h3>
              <Activity size={18} /> فعالیت هفتگی
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <ComposedChart data={weeklyActivityData}>
                <defs>
                  <linearGradient id="newsGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor={COLORS.primary}
                      stopOpacity={0.8}
                    />
                    <stop
                      offset="95%"
                      stopColor={COLORS.primary}
                      stopOpacity={0.2}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.1)"
                />
                <XAxis dataKey="day" stroke="#888" />
                <YAxis
                  yAxisId="left"
                  stroke="#888"
                  tickFormatter={formatPersianTick}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke="#888"
                  tickFormatter={formatPersianTick}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar
                  yAxisId="left"
                  dataKey="news"
                  name="اخبار"
                  fill="url(#newsGradient)"
                  radius={[8, 8, 0, 0]}
                  animationDuration={1500}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="alerts"
                  name="هشدارها"
                  stroke={COLORS.warning}
                  strokeWidth={3}
                  dot={{ fill: COLORS.warning, strokeWidth: 2, r: 5 }}
                  activeDot={{ r: 8, fill: COLORS.warning }}
                  animationDuration={2000}
                  animationEasing="ease-out"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* Topic Distribution - Custom Bar List */}
          <div className="chart-card">
            <h3>
              <BarChart3 size={18} /> توزیع موضوعات
            </h3>
            <div className="custom-bar-list">
              {topicDistributionData.map((item, index) => {
                const maxValue = Math.max(
                  ...topicDistributionData.map((d) => d.value),
                );
                const percentage = (item.value / maxValue) * 100;
                return (
                  <div key={index} className="custom-bar-item">
                    <span className="custom-bar-label">{item.name}</span>
                    <div className="custom-bar-track">
                      <div
                        className="custom-bar-fill"
                        style={{
                          width: `${percentage}%`,
                          background: item.color,
                        }}
                      />
                    </div>
                    <span className="custom-bar-value">
                      {toPersianNumber(item.value)}٪
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Source Distribution - Pie Chart */}
          <div className="chart-card">
            <h3>
              <PieChartIcon size={18} /> توزیع منابع خبری
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={sourceDistributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={90}
                  paddingAngle={3}
                  dataKey="value"
                  animationDuration={1500}
                  animationEasing="ease-out"
                >
                  {sourceDistributionData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={
                        Object.values(COLORS)[
                          index % Object.values(COLORS).length
                        ]
                      }
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend content={<CustomSourceLegend />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Top Locations - Bar Chart */}
          <div className="chart-card">
            <h3>
              <MapPin size={18} /> مناطق پرخبر
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={topLocationsData}>
                <defs>
                  {topLocationsData.map((_, index) => (
                    <linearGradient
                      key={index}
                      id={`locationGradient${index}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor={
                          GRADIENT_COLORS[index % GRADIENT_COLORS.length][0]
                        }
                      />
                      <stop
                        offset="100%"
                        stopColor={
                          GRADIENT_COLORS[index % GRADIENT_COLORS.length][1]
                        }
                      />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.1)"
                />
                <XAxis dataKey="name" stroke="#888" />
                <YAxis stroke="#888" tickFormatter={formatPersianTick} />
                <Tooltip content={<CustomTooltip />} />
                <Bar
                  dataKey="count"
                  name="تعداد خبر"
                  radius={[8, 8, 0, 0]}
                  animationDuration={1500}
                  animationEasing="ease-out"
                >
                  {topLocationsData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={`url(#locationGradient${index})`}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;
