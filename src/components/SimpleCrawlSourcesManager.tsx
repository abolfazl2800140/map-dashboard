import React, { useState, useEffect } from "react";
import { Plus, Trash2, Check, X, Globe, CheckCircle } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { toPersianNumber } from "../utils/helpers";
import ConfirmDialog from "./ConfirmDialog";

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

const SimpleCrawlSourcesManager: React.FC = () => {
  const [crawlSources, setCrawlSources] = useState<CrawlSource[]>([]);
  const [loading, setLoading] = useState(false);
  const [isAddingSource, setIsAddingSource] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    show: boolean;
    sourceId: string;
    sourceName: string;
  }>({ show: false, sourceId: "", sourceName: "" });
  const [newSource, setNewSource] = useState({
    name: "",
    url: "",
    type: "rss" as "telegram" | "rss" | "website",
  });

  useEffect(() => {
    loadCrawlSources();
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

  const handleAddSource = async () => {
    if (!newSource.name.trim()) {
      toast.error("لطفاً نام منبع را وارد کنید");
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem("token");

      if (!token) {
        toast.error("لطفاً ابتدا وارد سیستم شوید");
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
          crawlIntervalMinutes: 15,
        }),
      });

      if (response.ok) {
        await loadCrawlSources();
        setNewSource({ name: "", url: "", type: "rss" });
        setIsAddingSource(false);
        toast.success("منبع با موفقیت اضافه شد!");
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || "مشکل در افزودن منبع");
      }
    } catch (error: any) {
      console.error("Error adding source:", error);
      toast.error(`خطا در ارتباط با سرور: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const deleteSource = async (sourceId: string) => {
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
        setDeleteConfirm({ show: false, sourceId: "", sourceName: "" });
        toast.success("منبع با موفقیت حذف شد");
      } else {
        toast.error("خطا در حذف منبع");
      }
    } catch (error) {
      console.error("Error deleting source:", error);
      toast.error("خطا در ارتباط با سرور");
    }
  };

  const confirmDelete = (source: CrawlSource) => {
    setDeleteConfirm({
      show: true,
      sourceId: source.id,
      sourceName: source.name,
    });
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

      <div className="info-box">
        <p>
          ℹ️ منابع به صورت خودکار هر <strong>{toPersianNumber(15)}</strong>{" "}
          دقیقه یکبار اخبار جدید را دریافت می‌کنند
        </p>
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
          <div className="form-actions">
            <button
              className="cancel-btn"
              onClick={() => {
                setIsAddingSource(false);
                setNewSource({ name: "", url: "", type: "rss" });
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
              <div key={source.id} className="source-item active">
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
                  <span className="status-badge active">✅ فعال</span>
                  <button
                    className="delete-btn"
                    onClick={() => confirmDelete(source)}
                    disabled={loading}
                  >
                    <Trash2 size={18} />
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
              <div key={source.id} className="source-item active">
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
                  <span className="status-badge active">✅ فعال</span>
                  <button
                    className="delete-btn"
                    onClick={() => confirmDelete(source)}
                    disabled={loading}
                  >
                    <Trash2 size={18} />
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
              <div key={source.id} className="source-item active">
                <div className="source-info">
                  <span className="source-name">{source.name}</span>
                  {source.channelId && (
                    <span className="source-url">{source.channelId}</span>
                  )}
                </div>
                <div className="source-actions">
                  <span className="status-badge active">✅ فعال</span>
                  <button
                    className="delete-btn"
                    onClick={() => confirmDelete(source)}
                    disabled={loading}
                  >
                    <Trash2 size={18} />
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

      {/* Toast Notifications */}
      <Toaster
        position="top-center"
        reverseOrder={false}
        toastOptions={{
          duration: 3000,
          style: {
            background: "var(--bg-secondary)",
            color: "var(--text-primary)",
            borderRadius: "12px",
            padding: "16px",
            fontSize: "14px",
            fontFamily: "inherit",
          },
          success: {
            iconTheme: {
              primary: "var(--color-success)",
              secondary: "white",
            },
          },
          error: {
            iconTheme: {
              primary: "var(--color-danger)",
              secondary: "white",
            },
          },
        }}
      />

      {/* Delete Confirmation Dialog */}
      {deleteConfirm.show && (
        <ConfirmDialog
          title="حذف منبع خبری"
          message={`آیا از حذف منبع "${deleteConfirm.sourceName}" اطمینان دارید؟ این عمل قابل بازگشت نیست.`}
          confirmText="حذف"
          cancelText="انصراف"
          type="danger"
          onConfirm={() => deleteSource(deleteConfirm.sourceId)}
          onCancel={() =>
            setDeleteConfirm({ show: false, sourceId: "", sourceName: "" })
          }
        />
      )}
    </div>
  );
};

export default SimpleCrawlSourcesManager;
