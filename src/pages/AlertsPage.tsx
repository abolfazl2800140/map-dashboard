import React, { useState, useMemo } from "react";
import {
  AlertTriangle,
  Plus,
  Filter,
  MapPin,
  Clock,
  X,
  Save,
  Shield,
  Zap,
  AlertCircle,
  Info,
} from "lucide-react";
import type { NewsAlert, AlertSeverity, AlertType } from "../types/news";
import { AlertSeverities, AlertTypes } from "../types/news";
import {
  alertSeverityLabels,
  alertSeverityColors,
  alertTypeLabels,
  alertTypeColors,
  formatTimeAgo,
  toPersianNumber,
} from "../utils/helpers";

// Mock data
const mockAlerts: NewsAlert[] = [
  {
    id: "1",
    title: "تنش‌های مرزی در منطقه شمال غرب",
    description:
      "گزارش‌هایی از افزایش تحرکات نظامی در مناطق مرزی دریافت شده است. نیروهای امنیتی در حال رصد وضعیت هستند.",
    severity: "critical",
    type: "military",
    relatedNewsIds: ["news-1", "news-2"],
    location: {
      lat: 38.08,
      lng: 46.29,
      name: "تبریز",
      city: "تبریز",
      country: "ایران",
    },
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    updatedAt: new Date(),
    isActive: true,
  },
  {
    id: "2",
    title: "حمله سایبری به زیرساخت‌های حیاتی",
    description:
      "تلاش برای نفوذ به سیستم‌های بانکی شناسایی و خنثی شد. تحقیقات در حال انجام است.",
    severity: "high",
    type: "cyber",
    relatedNewsIds: ["news-3"],
    location: {
      lat: 35.69,
      lng: 51.39,
      name: "تهران",
      city: "تهران",
      country: "ایران",
    },
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000),
    updatedAt: new Date(),
    isActive: true,
  },
  {
    id: "3",
    title: "اعتراضات گسترده در پایتخت",
    description:
      "تجمعات مردمی در چندین نقطه شهر در حال برگزاری است. نیروهای انتظامی مستقر شده‌اند.",
    severity: "medium",
    type: "social",
    relatedNewsIds: ["news-4", "news-5"],
    location: {
      lat: 35.69,
      lng: 51.39,
      name: "تهران",
      city: "تهران",
      country: "ایران",
    },
    createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000),
    updatedAt: new Date(),
    isActive: true,
  },
  {
    id: "4",
    title: "مذاکرات دیپلماتیک با کشورهای همسایه",
    description: "دور جدید مذاکرات برای حل اختلافات منطقه‌ای آغاز شده است.",
    severity: "low",
    type: "political",
    relatedNewsIds: [],
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
    updatedAt: new Date(),
    isActive: true,
  },
  {
    id: "5",
    title: "هشدار بهداشتی: شیوع بیماری واگیردار",
    description:
      "مراکز بهداشتی در حال آماده‌باش هستند. توصیه به رعایت پروتکل‌های بهداشتی.",
    severity: "high",
    type: "health",
    relatedNewsIds: ["news-6"],
    location: {
      lat: 32.65,
      lng: 51.67,
      name: "اصفهان",
      city: "اصفهان",
      country: "ایران",
    },
    createdAt: new Date(Date.now() - 8 * 60 * 60 * 1000),
    updatedAt: new Date(),
    isActive: true,
  },
];

const severityIcons: Record<AlertSeverity, React.ReactNode> = {
  critical: <Zap size={18} />,
  high: <AlertTriangle size={18} />,
  medium: <AlertCircle size={18} />,
  low: <Info size={18} />,
};

const AlertsPage: React.FC = () => {
  const [alerts, setAlerts] = useState<NewsAlert[]>(mockAlerts);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSeverity, setSelectedSeverity] = useState<AlertSeverity[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<AlertType[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    severity: "medium" as AlertSeverity,
    type: "political" as AlertType,
  });

  const filteredAlerts = useMemo(() => {
    return alerts.filter((alert) => {
      if (
        selectedSeverity.length > 0 &&
        !selectedSeverity.includes(alert.severity)
      ) {
        return false;
      }
      if (selectedTypes.length > 0 && !selectedTypes.includes(alert.type)) {
        return false;
      }
      return true;
    });
  }, [alerts, selectedSeverity, selectedTypes]);

  const handleSubmit = () => {
    if (!formData.title.trim()) return;

    const newAlert: NewsAlert = {
      id: `alert-${Date.now()}`,
      title: formData.title,
      description: formData.description,
      severity: formData.severity,
      type: formData.type,
      relatedNewsIds: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: true,
    };

    setAlerts([newAlert, ...alerts]);
    setIsModalOpen(false);
    setFormData({
      title: "",
      description: "",
      severity: "medium",
      type: "political",
    });
  };

  const toggleSeverityFilter = (severity: AlertSeverity) => {
    setSelectedSeverity((prev) =>
      prev.includes(severity)
        ? prev.filter((s) => s !== severity)
        : [...prev, severity]
    );
  };

  const toggleTypeFilter = (type: AlertType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  return (
    <div className="alerts-page">
      <header className="alerts-header">
        <h1>
          <Shield size={24} />
          هشدارهای خبری
        </h1>
        <div className="header-actions">
          <button
            className={`filter-toggle-btn ${showFilters ? "active" : ""}`}
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter size={18} />
            فیلتر
          </button>
          <button
            className="add-alert-btn"
            onClick={() => setIsModalOpen(true)}
          >
            <Plus size={20} />
            هشدار جدید
          </button>
        </div>
      </header>

      {/* Filters */}
      {showFilters && (
        <div className="alerts-filters">
          <div className="filter-group">
            <label>درجه بحرانی:</label>
            <div className="filter-chips">
              {AlertSeverities.map((severity) => (
                <button
                  key={severity}
                  className={`filter-chip ${
                    selectedSeverity.includes(severity) ? "active" : ""
                  }`}
                  style={{
                    borderColor: alertSeverityColors[severity],
                    background: selectedSeverity.includes(severity)
                      ? alertSeverityColors[severity]
                      : "transparent",
                  }}
                  onClick={() => toggleSeverityFilter(severity)}
                >
                  {severityIcons[severity]}
                  {alertSeverityLabels[severity]}
                </button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <label>دسته‌بندی:</label>
            <div className="filter-chips">
              {AlertTypes.map((type) => (
                <button
                  key={type}
                  className={`filter-chip ${
                    selectedTypes.includes(type) ? "active" : ""
                  }`}
                  style={{
                    borderColor: alertTypeColors[type],
                    background: selectedTypes.includes(type)
                      ? alertTypeColors[type]
                      : "transparent",
                  }}
                  onClick={() => toggleTypeFilter(type)}
                >
                  {alertTypeLabels[type]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="alerts-stats">
        {AlertSeverities.map((severity) => {
          const count = alerts.filter((a) => a.severity === severity).length;
          return (
            <div
              key={severity}
              className="stat-card"
              style={{ borderColor: alertSeverityColors[severity] }}
            >
              <div
                className="stat-icon"
                style={{ color: alertSeverityColors[severity] }}
              >
                {severityIcons[severity]}
              </div>
              <div className="stat-info">
                <span className="stat-count">{toPersianNumber(count)}</span>
                <span className="stat-label">
                  {alertSeverityLabels[severity]}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Alerts List */}
      <div className="alerts-list">
        {filteredAlerts.length === 0 ? (
          <div className="no-alerts">
            <AlertTriangle size={48} />
            <p>هشداری یافت نشد</p>
          </div>
        ) : (
          filteredAlerts.map((alert) => (
            <div
              key={alert.id}
              className={`alert-card severity-${alert.severity}`}
              style={{ borderRightColor: alertSeverityColors[alert.severity] }}
            >
              <div className="alert-header">
                <div
                  className="alert-severity-badge"
                  style={{ background: alertSeverityColors[alert.severity] }}
                >
                  {severityIcons[alert.severity]}
                  {alertSeverityLabels[alert.severity]}
                </div>
                <div
                  className="alert-type-badge"
                  style={{ background: alertTypeColors[alert.type] }}
                >
                  {alertTypeLabels[alert.type]}
                </div>
              </div>
              <h3 className="alert-title">{alert.title}</h3>
              <p className="alert-description">{alert.description}</p>
              <div className="alert-meta">
                {alert.location && (
                  <span className="meta-item">
                    <MapPin size={14} />
                    {alert.location.city}
                  </span>
                )}
                <span className="meta-item">
                  <Clock size={14} />
                  {formatTimeAgo(alert.createdAt)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Alert Modal */}
      {isModalOpen && (
        <div
          className="alert-modal-overlay"
          onClick={() => setIsModalOpen(false)}
        >
          <div className="alert-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>افزودن هشدار جدید</h2>
              <button
                className="modal-close"
                onClick={() => setIsModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>عنوان هشدار</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  placeholder="عنوان هشدار را وارد کنید..."
                />
              </div>
              <div className="form-group">
                <label>توضیحات</label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="توضیحات هشدار..."
                  rows={4}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>درجه بحرانی</label>
                  <select
                    value={formData.severity}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        severity: e.target.value as AlertSeverity,
                      })
                    }
                  >
                    {AlertSeverities.map((s) => (
                      <option key={s} value={s}>
                        {alertSeverityLabels[s]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>دسته‌بندی</label>
                  <select
                    value={formData.type}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        type: e.target.value as AlertType,
                      })
                    }
                  >
                    {AlertTypes.map((t) => (
                      <option key={t} value={t}>
                        {alertTypeLabels[t]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="cancel-btn"
                onClick={() => setIsModalOpen(false)}
              >
                انصراف
              </button>
              <button
                className="submit-btn"
                onClick={handleSubmit}
                disabled={!formData.title.trim()}
              >
                <Save size={18} />
                ثبت هشدار
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AlertsPage;
