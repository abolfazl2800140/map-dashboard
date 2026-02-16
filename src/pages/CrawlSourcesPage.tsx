import React, { useState, useEffect } from "react";
import { Send, Rss, Globe } from "lucide-react";
import "./CrawlSourcesPage.css";

interface CrawlSource {
  id: string;
  name: string;
  type: "telegram" | "rss" | "website";
  url?: string;
  channelId?: string;
  isActive: boolean;
  lastCrawledAt?: string;
  crawlIntervalMinutes: number;
  metadata?: any;
}

interface CrawlStatus {
  isRunning: boolean;
  totalSources: number;
  activeSources: number;
  scheduledJobs: number;
  telegramCrawlerActive: boolean;
  sources: Array<{
    id: string;
    name: string;
    type: string;
    isActive: boolean;
    lastCrawledAt?: string;
    isScheduled: boolean;
  }>;
}

const CrawlSourcesPage: React.FC = () => {
  const [sources, setSources] = useState<CrawlSource[]>([]);
  const [status, setStatus] = useState<CrawlStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingSource, setEditingSource] = useState<CrawlSource | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    type: "rss" as "telegram" | "rss" | "website",
    url: "",
    channelId: "",
    isActive: true,
    crawlIntervalMinutes: 15,
  });

  useEffect(() => {
    loadSources();
    loadStatus();
  }, []);

  const loadSources = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:3000/api/crawl/sources", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setSources(data.data);
      }
    } catch (error) {
      console.error("Error loading sources:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadStatus = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:3000/api/crawl/status", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setStatus(data.data);
      }
    } catch (error) {
      console.error("Error loading status:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const token = localStorage.getItem("token");
      const url = editingSource
        ? `http://localhost:3000/api/crawl/sources/${editingSource.id}`
        : "http://localhost:3000/api/crawl/sources";

      const response = await fetch(url, {
        method: editingSource ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setShowAddModal(false);
        setEditingSource(null);
        resetForm();
        loadSources();
        loadStatus();
      }
    } catch (error) {
      console.error("Error saving source:", error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("آیا از حذف این منبع مطمئن هستید؟")) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://localhost:3000/api/crawl/sources/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.ok) {
        loadSources();
        loadStatus();
      }
    } catch (error) {
      console.error("Error deleting source:", error);
    }
  };

  const handleStartCrawling = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:3000/api/crawl/start", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        loadStatus();
        alert("Crawling شروع شد!");
      }
    } catch (error) {
      console.error("Error starting crawling:", error);
    }
  };

  const handleStopCrawling = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:3000/api/crawl/stop", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        loadStatus();
        alert("Crawling متوقف شد!");
      }
    } catch (error) {
      console.error("Error stopping crawling:", error);
    }
  };

  const handleManualCrawl = async (sourceId?: string) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:3000/api/crawl/trigger", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ sourceId }),
      });

      if (response.ok) {
        const data = await response.json();
        alert(
          sourceId
            ? `Crawl انجام شد! ${data.data.crawledCount} خبر جدید`
            : `Crawl انجام شد! ${data.data.successful} موفق، ${data.data.failed} ناموفق`,
        );
        loadSources();
      }
    } catch (error) {
      console.error("Error triggering crawl:", error);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      type: "rss",
      url: "",
      channelId: "",
      isActive: true,
      crawlIntervalMinutes: 15,
    });
  };

  const openEditModal = (source: CrawlSource) => {
    setEditingSource(source);
    setFormData({
      name: source.name,
      type: source.type,
      url: source.url || "",
      channelId: source.channelId || "",
      isActive: source.isActive,
      crawlIntervalMinutes: source.crawlIntervalMinutes,
    });
    setShowAddModal(true);
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      telegram: "تلگرام",
      rss: "RSS",
      website: "وب‌سایت",
    };
    return labels[type] || type;
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "telegram":
        return <Send size={16} />;
      case "rss":
        return <Rss size={16} />;
      case "website":
        return <Globe size={16} />;
      default:
        return <Rss size={16} />;
    }
  };

  if (loading) {
    return <div className="crawl-sources-page">در حال بارگذاری...</div>;
  }

  return (
    <div className="crawl-sources-page">
      <div className="page-header">
        <h1>منابع خبری</h1>
        <div className="header-actions">
          <button
            className="btn btn-primary"
            onClick={() => {
              resetForm();
              setEditingSource(null);
              setShowAddModal(true);
            }}
          >
            + افزودن منبع
          </button>
          {status?.isRunning ? (
            <button className="btn btn-danger" onClick={handleStopCrawling}>
              ⏸ توقف Crawling
            </button>
          ) : (
            <button className="btn btn-success" onClick={handleStartCrawling}>
              ▶ شروع Crawling
            </button>
          )}
          <button
            className="btn btn-secondary"
            onClick={() => handleManualCrawl()}
          >
            🔄 Crawl دستی همه
          </button>
        </div>
      </div>

      {status && (
        <div className="status-panel">
          <div className="status-item">
            <span className="status-label">وضعیت:</span>
            <span
              className={`status-value ${status.isRunning ? "active" : "inactive"}`}
            >
              {status.isRunning ? "✅ فعال" : "❌ غیرفعال"}
            </span>
          </div>
          <div className="status-item">
            <span className="status-label">کل منابع:</span>
            <span className="status-value">{status.totalSources}</span>
          </div>
          <div className="status-item">
            <span className="status-label">منابع فعال:</span>
            <span className="status-value">{status.activeSources}</span>
          </div>
          <div className="status-item">
            <span className="status-label">Job های زمان‌بندی شده:</span>
            <span className="status-value">{status.scheduledJobs}</span>
          </div>
        </div>
      )}

      <div className="sources-grid">
        {sources.map((source) => (
          <div key={source.id} className="source-card">
            <div className="source-header">
              <h3>{source.name}</h3>
              <span className={`source-type ${source.type}`}>
                {getTypeIcon(source.type)}
                {getTypeLabel(source.type)}
              </span>
            </div>

            <div className="source-details">
              {source.url && (
                <div className="detail-row">
                  <span className="detail-label">URL:</span>
                  <span className="detail-value">{source.url}</span>
                </div>
              )}
              {source.channelId && (
                <div className="detail-row">
                  <span className="detail-label">کانال:</span>
                  <span className="detail-value">{source.channelId}</span>
                </div>
              )}
              <div className="detail-row">
                <span className="detail-label">بازه زمانی:</span>
                <span className="detail-value">
                  هر {source.crawlIntervalMinutes} دقیقه
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">آخرین Crawl:</span>
                <span className="detail-value">
                  {source.lastCrawledAt
                    ? new Date(source.lastCrawledAt).toLocaleString("fa-IR")
                    : "هرگز"}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">وضعیت:</span>
                <span
                  className={`status-badge ${source.isActive ? "active" : "inactive"}`}
                >
                  {source.isActive ? "فعال" : "غیرفعال"}
                </span>
              </div>
            </div>

            <div className="source-actions">
              <button
                className="btn btn-sm btn-primary"
                onClick={() => handleManualCrawl(source.id)}
              >
                🔄 Crawl
              </button>
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => openEditModal(source)}
              >
                ✏️ ویرایش
              </button>
              <button
                className="btn btn-sm btn-danger"
                onClick={() => handleDelete(source.id)}
              >
                🗑️ حذف
              </button>
            </div>
          </div>
        ))}
      </div>

      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>{editingSource ? "ویرایش منبع" : "افزودن منبع جدید"}</h2>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>نام منبع:</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label>نوع منبع:</label>
                <select
                  value={formData.type}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      type: e.target.value as any,
                    })
                  }
                >
                  <option value="rss">RSS Feed</option>
                  <option value="website">وب‌سایت</option>
                  <option value="telegram">تلگرام</option>
                </select>
              </div>

              {(formData.type === "rss" || formData.type === "website") && (
                <div className="form-group">
                  <label>URL:</label>
                  <input
                    type="url"
                    value={formData.url}
                    onChange={(e) =>
                      setFormData({ ...formData, url: e.target.value })
                    }
                    required
                    placeholder="https://example.com/rss"
                  />
                </div>
              )}

              {formData.type === "telegram" && (
                <div className="form-group">
                  <label>شناسه کانال:</label>
                  <input
                    type="text"
                    value={formData.channelId}
                    onChange={(e) =>
                      setFormData({ ...formData, channelId: e.target.value })
                    }
                    required
                    placeholder="@channel_name"
                  />
                </div>
              )}

              <div className="form-group">
                <label>بازه زمانی (دقیقه):</label>
                <input
                  type="number"
                  value={formData.crawlIntervalMinutes}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      crawlIntervalMinutes: parseInt(e.target.value),
                    })
                  }
                  min="1"
                  required
                />
              </div>

              <div className="form-group checkbox-group">
                <label>
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) =>
                      setFormData({ ...formData, isActive: e.target.checked })
                    }
                  />
                  فعال
                </label>
              </div>

              <div className="modal-actions">
                <button type="submit" className="btn btn-primary">
                  {editingSource ? "ذخیره تغییرات" : "افزودن"}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingSource(null);
                    resetForm();
                  }}
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CrawlSourcesPage;
