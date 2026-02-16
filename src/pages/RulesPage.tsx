import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
  Radar,
  ChevronDown,
  ChevronUp,
  MapPin,
  Loader2,
} from "lucide-react";
import SourceIcon from "../components/SourceIcon";
import type { NewsItem } from "../types/news";
import { toPersianNumber, sourceLabels } from "../utils/helpers";

interface Rule {
  id: string;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}

interface MonitoringResult {
  ruleId: string;
  news: NewsItem[];
  loading: boolean;
  error?: string;
}

const STORAGE_KEY = "news_rules";

function loadRules(): Rule[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return [];
    const parsed = JSON.parse(data);
    return parsed.map((r: any) => ({
      ...r,
      createdAt: new Date(r.createdAt),
      updatedAt: new Date(r.updatedAt),
    }));
  } catch {
    return [];
  }
}

function saveRules(rules: Rule[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rules));
}

const RulesPage: React.FC = () => {
  const navigate = useNavigate();
  const [rules, setRules] = useState<Rule[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<Rule | null>(null);
  const [inputText, setInputText] = useState("");
  const [expandedRules, setExpandedRules] = useState<Set<string>>(new Set());
  const [monitoringResults, setMonitoringResults] = useState<
    Map<string, MonitoringResult>
  >(new Map());

  useEffect(() => {
    setRules(loadRules());
  }, []);

  const openAddModal = () => {
    setEditingRule(null);
    setInputText("");
    setIsModalOpen(true);
  };

  const openEditModal = (rule: Rule) => {
    setEditingRule(rule);
    setInputText(rule.text);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingRule(null);
    setInputText("");
  };

  const handleSubmit = () => {
    const text = inputText.trim();
    if (!text) return;

    let updated: Rule[];

    if (editingRule) {
      updated = rules.map((r) =>
        r.id === editingRule.id ? { ...r, text, updatedAt: new Date() } : r,
      );
    } else {
      const newRule: Rule = {
        id: `rule-${Date.now()}`,
        text,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      updated = [...rules, newRule];
    }

    setRules(updated);
    saveRules(updated);
    closeModal();
  };

  const handleDelete = (id: string) => {
    if (!confirm("آیا از حذف این قانون مطمئن هستید؟")) return;
    const updated = rules.filter((r) => r.id !== id);
    setRules(updated);
    saveRules(updated);
    expandedRules.delete(id);
    setExpandedRules(new Set(expandedRules));
  };

  const handleMonitor = async (rule: Rule) => {
    const isExpanded = expandedRules.has(rule.id);

    if (isExpanded) {
      // Collapse
      expandedRules.delete(rule.id);
      setExpandedRules(new Set(expandedRules));
      return;
    }

    // Expand and fetch data
    setExpandedRules(new Set([...expandedRules, rule.id]));

    // Set loading state
    setMonitoringResults((prev) =>
      new Map(prev).set(rule.id, {
        ruleId: rule.id,
        news: [],
        loading: true,
      }),
    );

    try {
      // TODO: Replace with actual API call
      // const response = await fetch(`/api/rules/${rule.id}/monitor`);
      // const data = await response.json();

      // Mock data for now - 10 news items per rule
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const cities = [
        { name: "تهران", lat: 35.6892, lng: 51.389 },
        { name: "اصفهان", lat: 32.6546, lng: 51.668 },
        { name: "شیراز", lat: 29.5918, lng: 52.5837 },
        { name: "تبریز", lat: 38.0962, lng: 46.2738 },
        { name: "مشهد", lat: 36.2605, lng: 59.6168 },
        { name: "کرمان", lat: 30.2839, lng: 57.0834 },
        { name: "یزد", lat: 31.8974, lng: 54.3569 },
        { name: "قم", lat: 34.6416, lng: 50.8746 },
        { name: "اهواز", lat: 31.3183, lng: 48.6706 },
        { name: "رشت", lat: 37.2808, lng: 49.5832 },
      ];

      const sources: Array<
        "telegram" | "twitter" | "instagram" | "news_agency"
      > = ["telegram", "twitter", "instagram", "news_agency"];
      const sentiments: Array<"positive" | "negative" | "neutral"> = [
        "positive",
        "negative",
        "neutral",
      ];
      const alerts: Array<
        "breaking" | "urgent" | "important" | "normal" | "low"
      > = ["breaking", "urgent", "important", "normal", "low"];
      const topics: Array<
        | "politics"
        | "economy"
        | "sports"
        | "technology"
        | "health"
        | "environment"
        | "culture"
        | "accident"
        | "social"
      > = [
        "politics",
        "economy",
        "sports",
        "technology",
        "health",
        "environment",
        "culture",
        "accident",
        "social",
      ];

      // عناوین واقعی خبر برای هر شهر
      const newsTitles = [
        "افزایش ۲۰ درصدی قیمت مسکن در پایتخت",
        "افتتاح خط جدید مترو با حضور مقامات استانی",
        "برگزاری نمایشگاه بین‌المللی صنایع دستی",
        "هشدار هواشناسی: بارش شدید باران در راه است",
        "رشد ۱۵ درصدی صادرات غیرنفتی در سال جاری",
        "کشف ذخایر جدید معدنی در جنوب کشور",
        "برنامه‌های ویژه شهرداری برای کاهش آلودگی هوا",
        "افزایش ظرفیت پذیرش زائران در ایام پیک",
        "توسعه زیرساخت‌های حمل و نقل عمومی",
        "راه‌اندازی مرکز نوآوری و فناوری اطلاعات",
      ];

      const newsDescriptions = [
        "بر اساس آخرین گزارش‌ها، قیمت مسکن در مناطق مختلف شهر با افزایش قابل توجهی مواجه شده است.",
        "این پروژه عمرانی پس از دو سال ساخت، امروز به بهره‌برداری رسید.",
        "این نمایشگاه با حضور هنرمندان از سراسر کشور برگزار می‌شود.",
        "سازمان هواشناسی نسبت به وقوع سیلاب در مناطق کوهستانی هشدار داد.",
        "صادرات محصولات کشاورزی و صنعتی رشد چشمگیری داشته است.",
        "کارشناسان معتقدند این کشف می‌تواند تحولی در صنعت معدن ایجاد کند.",
        "طرح‌های جدید شامل توسعه فضای سبز و محدودیت تردد خودروها است.",
        "امکانات جدید برای رفاه حال زائران در نظر گرفته شده است.",
        "خطوط جدید اتوبوس و مترو به زودی راه‌اندازی می‌شوند.",
        "این مرکز با هدف حمایت از استارتاپ‌ها تأسیس شده است.",
      ];

      // دلایل تطابق با قانون
      const matchReasons = [
        "کلیدواژه «قیمت» و «مسکن» در متن قانون یافت شد",
        "موضوع «حمل و نقل عمومی» با قانون مطابقت دارد",
        "کلیدواژه «فرهنگی» و «هنر» در قانون تعریف شده",
        "هشدار آب و هوایی مرتبط با قانون پایش بحران",
        "موضوع «اقتصاد» و «صادرات» با قانون همخوانی دارد",
        "کلیدواژه «معدن» و «صنعت» در قانون موجود است",
        "موضوع «محیط زیست» با قانون تطابق دارد",
        "کلیدواژه «گردشگری» و «زیارت» یافت شد",
        "موضوع «عمران شهری» با قانون مرتبط است",
        "کلیدواژه «فناوری» و «نوآوری» در قانون تعریف شده",
      ];

      const mockNews: NewsItem[] = cities.map((city, i) => ({
        id: `news-${rule.id}-${Date.now()}-${i}`,
        title: newsTitles[i],
        description: newsDescriptions[i],
        source: sources[i % sources.length],
        channel: `@channel_${i + 1}`,
        sentiment: sentiments[i % sentiments.length],
        alertCategory: alerts[i % alerts.length],
        topic: topics[i % topics.length],
        image: `https://picsum.photos/400/300?random=${i}`,
        location: {
          lat: city.lat,
          lng: city.lng,
          name: city.name,
          city: city.name,
          country: "ایران",
        },
        timestamp: new Date(Date.now() - i * 3600000),
        engagement: Math.floor(Math.random() * 500) + 100,
        matchReason: matchReasons[i],
      }));

      setMonitoringResults((prev) =>
        new Map(prev).set(rule.id, {
          ruleId: rule.id,
          news: mockNews,
          loading: false,
        }),
      );
    } catch (error) {
      setMonitoringResults((prev) =>
        new Map(prev).set(rule.id, {
          ruleId: rule.id,
          news: [],
          loading: false,
          error: "خطا در دریافت اطلاعات",
        }),
      );
    }
  };

  const handleViewOnMap = (news: NewsItem[]) => {
    // Store news in sessionStorage to pass to map page
    sessionStorage.setItem("mapHighlightNews", JSON.stringify(news));
    navigate("/");
  };

  return (
    <div className="rules-page">
      <header className="rules-header">
        <h1>
          <BookOpen size={24} />
          قوانین
        </h1>
        <button className="add-rule-btn" onClick={openAddModal}>
          <Plus size={20} />
          افزودن قانون جدید
        </button>
      </header>

      <div className="rules-container">
        {rules.length === 0 ? (
          <div className="rules-empty">
            <BookOpen size={48} />
            <p>هنوز قانونی تعریف نشده</p>
            <span>برای شروع، یک قانون جدید اضافه کنید</span>
            <button className="add-rule-btn-large" onClick={openAddModal}>
              <Plus size={20} />
              افزودن اولین قانون
            </button>
          </div>
        ) : (
          <div className="rules-list">
            {rules.map((rule, index) => {
              const isExpanded = expandedRules.has(rule.id);
              const result = monitoringResults.get(rule.id);

              return (
                <div
                  key={rule.id}
                  className={`rule-item ${isExpanded ? "expanded" : ""}`}
                >
                  <div className="rule-main">
                    <div className="rule-number">
                      {toPersianNumber(index + 1)}
                    </div>
                    <div className="rule-content">
                      <p className="rule-text">{rule.text}</p>
                      <span className="rule-date">
                        ایجاد: {rule.createdAt.toLocaleDateString("fa-IR")}
                        {rule.updatedAt > rule.createdAt && (
                          <>
                            {" "}
                            | ویرایش:{" "}
                            {rule.updatedAt.toLocaleDateString("fa-IR")}
                          </>
                        )}
                      </span>
                    </div>
                    <div className="rule-actions">
                      <button
                        className={`rule-action-btn monitor ${
                          isExpanded ? "active" : ""
                        }`}
                        onClick={() => handleMonitor(rule)}
                        title="پایش"
                      >
                        <Radar size={16} />
                        {isExpanded ? (
                          <ChevronUp size={14} />
                        ) : (
                          <ChevronDown size={14} />
                        )}
                      </button>
                      <button
                        className="rule-action-btn edit"
                        onClick={() => openEditModal(rule)}
                        title="ویرایش"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        className="rule-action-btn delete"
                        onClick={() => handleDelete(rule.id)}
                        title="حذف"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Collapse Content */}
                  {isExpanded && (
                    <div className="rule-monitoring">
                      {result?.loading ? (
                        <div className="monitoring-loading">
                          <Loader2 size={24} className="spin" />
                          <span>در حال دریافت اخبار مرتبط...</span>
                        </div>
                      ) : result?.error ? (
                        <div className="monitoring-error">{result.error}</div>
                      ) : result?.news && result.news.length > 0 ? (
                        <>
                          <div className="monitoring-header">
                            <span>
                              {toPersianNumber(result.news.length)} خبر مرتبط
                              یافت شد
                            </span>
                            <button
                              className="view-on-map-btn"
                              onClick={() => handleViewOnMap(result.news)}
                            >
                              <MapPin size={16} />
                              مشاهده روی نقشه
                            </button>
                          </div>
                          <div className="monitoring-news-list">
                            {result.news.map((news) => (
                              <div
                                key={news.id}
                                className="monitoring-news-item"
                              >
                                <div className="news-item-title">
                                  {news.title}
                                </div>
                                <div className="news-item-meta">
                                  <span className="news-item-source">
                                    <SourceIcon
                                      source={news.source}
                                      size={14}
                                    />
                                    {sourceLabels[news.source]}
                                  </span>
                                  <span className="news-item-location">
                                    {news.location.city}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </>
                      ) : (
                        <div className="monitoring-empty">
                          خبری مرتبط با این قانون یافت نشد
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="rule-modal-overlay" onClick={closeModal}>
          <div className="rule-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rule-modal-header">
              <h2>{editingRule ? "ویرایش قانون" : "افزودن قانون جدید"}</h2>
              <button className="modal-close-btn" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>
            <div className="rule-modal-body">
              <label htmlFor="rule-input">متن قانون</label>
              <textarea
                id="rule-input"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="قانون را به صورت توصیفی بنویسید..."
                rows={5}
                autoFocus
              />
            </div>
            <div className="rule-modal-footer">
              <button className="modal-cancel-btn" onClick={closeModal}>
                انصراف
              </button>
              <button
                className="modal-submit-btn"
                onClick={handleSubmit}
                disabled={!inputText.trim()}
              >
                <Save size={18} />
                {editingRule ? "ذخیره تغییرات" : "ثبت قانون"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RulesPage;
