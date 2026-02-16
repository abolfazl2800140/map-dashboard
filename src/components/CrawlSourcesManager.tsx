import React, { useState, useEffect } from "react";
import {
  Plus,
  Trash2,
  Check,
  X,
  RefreshCw,
  Play,
  Pause,
  Globe,
} from "lucide-react";
import { toPersianNumber } from "../utils/helpers";

interface CrawlSource {
  id: string;
  name: string;
  type: "telegram" | "rss" | "website";
  url?: string;
  channelId?: string;
  isActive: boolean;
  lastCrawledAt?: string;
  crawlIntervalMinutes: number;
}

interface CrawlStatus {
  isRunning: boolean;
  totalSources: number;
  activeSources: number;
  scheduledJobs: number;
}

const CrawlSourcesManager: React.FC = () => {
  const [crawlSources, setCrawlSources] = useState<CrawlSource[]>([]);
  const [crawlStatus, setCrawlStatus] = useState<CrawlStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [isAddingSource, setIsAddingSource] = useState(false);
  const [newSource, setNewSource] = useState({
    name: "",
    url: "",
    type: "rss" as "telegram" | "rss" | "website",
    crawlIntervalMinutes: 15,
  });

  useEffect(() => {
    loadCrawlSources();
    loadCrawlStatus();
  }, []);

  const loadCrawlSources = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:3001/api/crawl/sources", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setCrawlSources(data.data);
      }
    } catch (error) {
      console.error("Error loading sources:", error);
    }
  };

  const loadCrawlStatus = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:3001/api/crawl/status", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setCrawlStatus(data.data);
      }
    } catch (error) {
      console.error("Error loading status:", error);
    }
  };

  const handleAddSource = async () => {
    if (!newSource.name.trim()) {
      alert("لطفاً نام منبع را وارد کنید");
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem("token");

      if (!token) {
        alert("لطفاً ابتدا وارد سیستم شوید");
        setLoading(false);
        return;
      }

      const response = await fetch("http://localhost:3001/api/crawl/sources", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newSource.name,
          type: newSource.type,
          url: newSource.url || undefined,
          isActive: true,
          crawlIntervalMinutes: newSource.crawlIntervalMinutes,
        }),
      });

      if (response.ok) {
        await loadCrawlSources();
        await loadCrawlStatus();
        setNewSource({
          name: "",
          url: "",
          type: "rss",
          crawlIntervalMinutes: 15,
        });
        setIsAddingSource(false);
        alert("منبع با موفقیت اضافه شد!");
      } else {
        const errorData = await response.json();
        alert(`خطا: ${errorData.error || "مشکل در افزودن منبع"}`);
      }
    } catch (error: any) {
      console.error("Error adding source:", error);
      alert(`خطا در ارتباط با سرور: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const toggleSource = async (sourceId: string) => {
    const source = crawlSources.find((s) => s.id === sourceId);
    if (!source) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://localhost:3001/api/crawl/sources/${sourceId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ isActive: !source.isActive }),
        },
      );

      if (response.ok) {
        await loadCrawlSources();
        await loadCrawlStatus();
      }
    } catch (error) {
      console.error("Error toggling source:", error);
    }
  };

  const deleteSource = async (sourceId: string) => {
    if (!confirm("آیا از حذف این منبع مطمئن هستید؟")) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://localhost:3001/api/crawl/sources/${sourceId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      if (response.ok) {
        await loadCrawlSources();
        await loadCrawlStatus();
      }
    } catch (error) {
      console.error("Error deleting source:", error);
    }
  };

  const handleStartCrawling = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:3001/api/crawl/start", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        await loadCrawlStatus();
        alert("Crawling شروع شد!");
      }
    } catch (error) {
      console.error("Error starting crawling:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStopCrawling = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:3001/api/crawl/stop", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        await loadCrawlStatus();
        alert("Crawling متوقف شد!");
      }
    } catch (error) {
      console.error("Error stopping crawling:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleManualCrawl = async (sourceId?: string) => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:3001/api/crawl/trigger", {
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
            : `Crawl انجام شد!`,
        );
        await loadCrawlSources();
      }
    } catch (error) {
      console.error("Error triggering crawl:", error);
    } finally {
      setLoading(false);
    }
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      telegram: "تلگرام",
      rss: "RSS",
      website: "وب‌سایت",
    };
    return labels[type] || type;
  };

  const rssSources = crawlSources.filter((s) => s.type === "rss");
  const websiteSources = crawlSources.filter((s) => s.type === "website");
  const telegramSources = crawlSources.filter((s) => s.type === "telegram");

  return (
    <div className="crawl-sources-manager">
      {/* Status Bar */}
      {crawlStatus && (
        <div className="crawl-status-bar">
          <div className="status-info">
            <span
              className={`status-indicator ${crawlStatus.isRunning ? "active" : "inactive"}`}
            >
              {crawlStatus.isRunning ? "✅ فعال" : "⏸ غیرفعال"}
            </span>
            <span className="status-detail">
              {toPersianNumber(crawlStatus.activeSources)} از{" "}
              {toPersianNumber(crawlStatus.totalSources)} منبع فعال
            </span>
          </div>
          <div className="status-actions">
            {crawlStatus.isRunning ? (
              <button
                className="status-btn stop"
                onClick={handleStopCrawling}
                disabled={loading}
              >
                <Pause size={16} />
                توقف
              </button>
            ) : (
              <button
                className="status-btn start"
                onClick={handleStartCrawling}
                disabled={loading}
              >
                <Play size={16} />
                شروع
              </button>
            )}
            <button
              className="status-btn refresh"
              onClick={() => handleManualCrawl()}
              disabled={loading}
            >
              <RefreshCw size={16} />
              Crawl همه
            </button>
          </div>
        </div>
      )}

      {/* Sources Header */}
      <div className="sources-header">
        <h3>
          <Globe size={18} />
          منابع خبری شما
        </h3>
        <button
          className="add-source-btn"
          onClick={() => setIsAddingSource(true)}
          disabled={loading}
        >
          <Plus size={18} />
          افزودن منبع
        </button>
      </div>

      {/* Add Source Form */}
      {isAddingSource && (
        <div className="add-source-form">
          <input
            type="text"
            placeholder="نام منبع (مثال: ایرنا)"
            value={newSource.name}
            onChange={(e) =>
              setNewSource({ ...newSource, name: e.target.value })
            }
          />
          <select
            value={newSource.type}
            onChange={(e) =>
              setNewSource({
                ...newSource,
                type: e.target.value as any,
              })
            }
          >
            <option value="rss">RSS Feed</option>
            <option value="website">وب‌سایت</option>
            <option value="telegram">تلگرام</option>
          </select>
          <input
            type="text"
            placeholder={
              newSource.type === "telegram"
                ? "@channel_name"
                : "https://example.com/rss"
            }
            value={newSource.url}
            onChange={(e) =>
              setNewSource({ ...newSource, url: e.target.value })
            }
          />
          <input
            type="number"
            placeholder="بازه زمانی (دقیقه)"
            value={newSource.crawlIntervalMinutes}
            onChange={(e) =>
              setNewSource({
                ...newSource,
                crawlIntervalMinutes: parseInt(e.target.value) || 15,
              })
            }
            min="1"
          />
          <div className="form-actions">
            <button
              className="cancel-btn"
              onClick={() => {
                setIsAddingSource(false);
                setNewSource({
                  name: "",
                  url: "",
                  type: "rss",
                  crawlIntervalMinutes: 15,
                });
              }}
            >
              <X size={16} />
            </button>
            <button
              className="confirm-btn"
              onClick={handleAddSource}
              disabled={loading}
            >
              <Check size={16} />
            </button>
          </div>
        </div>
      )}

      {/* RSS Sources */}
      {rssSources.length > 0 && (
        <div className="sources-section">
          <h4>
            <span className="section-badge rss">RSS</span>
            منابع RSS ({toPersianNumber(rssSources.length)})
          </h4>
          <div className="sources-list">
            {rssSources.map((source) => (
              <div
                key={source.id}
                className={`source-item ${source.isActive ? "active" : "inactive"}`}
              >
                <div className="source-info">
                  <span className="source-name">{source.name}</span>
                  {source.url && (
                    <span className="source-url">{source.url}</span>
                  )}
                  <span className="source-meta">
                    هر {toPersianNumber(source.crawlIntervalMinutes)} دقیقه
                    {source.lastCrawledAt && (
                      <>
                        {" "}
                        • آخرین:{" "}
                        {new Date(source.lastCrawledAt).toLocaleString("fa-IR")}
                      </>
                    )}
                  </span>
                </div>
                <div className="source-actions">
                  <button
                    className="action-btn crawl"
                    onClick={() => handleManualCrawl(source.id)}
                    disabled={loading}
                    title="Crawl دستی"
                  >
                    <RefreshCw size={14} />
                  </button>
                  <button
                    className={`toggle-btn ${source.isActive ? "active" : ""}`}
                    onClick={() => toggleSource(source.id)}
                    disabled={loading}
                  >
                    {source.isActive ? "فعال" : "غیرفعال"}
                  </button>
                  <button
                    className="delete-btn"
                    onClick={() => deleteSource(source.id)}
                    disabled={loading}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Website Sources */}
      {websiteSources.length > 0 && (
        <div className="sources-section">
          <h4>
            <span className="section-badge website">وب‌سایت</span>
            منابع وب‌سایت ({toPersianNumber(websiteSources.length)})
          </h4>
          <div className="sources-list">
            {websiteSources.map((source) => (
              <div
                key={source.id}
                className={`source-item ${source.isActive ? "active" : "inactive"}`}
              >
                <div className="source-info">
                  <span className="source-name">{source.name}</span>
                  {source.url && (
                    <span className="source-url">{source.url}</span>
                  )}
                  <span className="source-meta">
                    هر {toPersianNumber(source.crawlIntervalMinutes)} دقیقه
                  </span>
                </div>
                <div className="source-actions">
                  <button
                    className="action-btn crawl"
                    onClick={() => handleManualCrawl(source.id)}
                    disabled={loading}
                  >
                    <RefreshCw size={14} />
                  </button>
                  <button
                    className={`toggle-btn ${source.isActive ? "active" : ""}`}
                    onClick={() => toggleSource(source.id)}
                    disabled={loading}
                  >
                    {source.isActive ? "فعال" : "غیرفعال"}
                  </button>
                  <button
                    className="delete-btn"
                    onClick={() => deleteSource(source.id)}
                    disabled={loading}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Telegram Sources */}
      {telegramSources.length > 0 && (
        <div className="sources-section">
          <h4>
            <span className="section-badge telegram">تلگرام</span>
            کانال‌های تلگرام ({toPersianNumber(telegramSources.length)})
          </h4>
          <div className="sources-list">
            {telegramSources.map((source) => (
              <div
                key={source.id}
                className={`source-item ${source.isActive ? "active" : "inactive"}`}
              >
                <div className="source-info">
                  <span className="source-name">{source.name}</span>
                  {source.channelId && (
                    <span className="source-url">{source.channelId}</span>
                  )}
                </div>
                <div className="source-actions">
                  <button
                    className={`toggle-btn ${source.isActive ? "active" : ""}`}
                    onClick={() => toggleSource(source.id)}
                    disabled={loading}
                  >
                    {source.isActive ? "فعال" : "غیرفعال"}
                  </button>
                  <button
                    className="delete-btn"
                    onClick={() => deleteSource(source.id)}
                    disabled={loading}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {crawlSources.length === 0 && !isAddingSource && (
        <div className="empty-state">
          <Globe size={48} />
          <p>هنوز منبع خبری اضافه نکرده‌اید</p>
          <button
            className="add-first-source-btn"
            onClick={() => setIsAddingSource(true)}
          >
            <Plus size={18} />
            افزودن اولین منبع
          </button>
        </div>
      )}
    </div>
  );
};

export default CrawlSourcesManager;
