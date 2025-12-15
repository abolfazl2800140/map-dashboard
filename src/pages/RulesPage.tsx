import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Plus, Pencil, Trash2, X, Save, Radar, ChevronDown, ChevronUp, MapPin, Loader2 } from 'lucide-react';
import type { NewsItem } from '../types/news';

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

const STORAGE_KEY = 'news_rules';

function loadRules(): Rule[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return [];
    const parsed = JSON.parse(data);
    return parsed.map((r: any) => ({
      ...r,
      createdAt: new Date(r.createdAt),
      updatedAt: new Date(r.updatedAt)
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
  const [inputText, setInputText] = useState('');
  const [expandedRules, setExpandedRules] = useState<Set<string>>(new Set());
  const [monitoringResults, setMonitoringResults] = useState<Map<string, MonitoringResult>>(new Map());

  useEffect(() => {
    setRules(loadRules());
  }, []);

  const openAddModal = () => {
    setEditingRule(null);
    setInputText('');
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
    setInputText('');
  };

  const handleSubmit = () => {
    const text = inputText.trim();
    if (!text) return;

    let updated: Rule[];

    if (editingRule) {
      updated = rules.map(r =>
        r.id === editingRule.id
          ? { ...r, text, updatedAt: new Date() }
          : r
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
    if (!confirm('آیا از حذف این قانون مطمئن هستید؟')) return;
    const updated = rules.filter(r => r.id !== id);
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
    setMonitoringResults(prev => new Map(prev).set(rule.id, {
      ruleId: rule.id,
      news: [],
      loading: true
    }));

    try {
      // TODO: Replace with actual API call
      // const response = await fetch(`/api/rules/${rule.id}/monitor`);
      // const data = await response.json();
      
      // Mock data for now
      await new Promise(resolve => setTimeout(resolve, 1000));
      const mockNews: NewsItem[] = [
        {
          id: `news-${Date.now()}-1`,
          title: 'خبر مرتبط با قانون شماره یک',
          description: 'این یک خبر نمونه است که با قانون تعریف شده مطابقت دارد.',
          source: 'telegram',
          channel: '@news_channel',
          sentiment: 'neutral',
          alertCategory: 'normal',
          topic: 'politics',
          image: '',
          location: { lat: 35.6892, lng: 51.3890, name: 'تهران', city: 'تهران', country: 'ایران' },
          timestamp: new Date(),
          engagement: 150
        },
        {
          id: `news-${Date.now()}-2`,
          title: 'خبر دوم مرتبط با این قانون',
          description: 'توضیحات خبر دوم که از منبع دیگری دریافت شده است.',
          source: 'twitter',
          channel: '@breaking_news',
          sentiment: 'positive',
          alertCategory: 'important',
          topic: 'economy',
          image: '',
          location: { lat: 32.6546, lng: 51.6680, name: 'اصفهان', city: 'اصفهان', country: 'ایران' },
          timestamp: new Date(),
          engagement: 320
        }
      ];

      setMonitoringResults(prev => new Map(prev).set(rule.id, {
        ruleId: rule.id,
        news: mockNews,
        loading: false
      }));
    } catch (error) {
      setMonitoringResults(prev => new Map(prev).set(rule.id, {
        ruleId: rule.id,
        news: [],
        loading: false,
        error: 'خطا در دریافت اطلاعات'
      }));
    }
  };

  const handleViewOnMap = (news: NewsItem[]) => {
    // Store news in sessionStorage to pass to map page
    sessionStorage.setItem('mapHighlightNews', JSON.stringify(news));
    navigate('/');
  };

  return (
    <div className="rules-page">
      <header className="rules-header">
        <Link to="/" className="back-link">
          <ArrowRight size={20} />
          بازگشت به نقشه
        </Link>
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
                <div key={rule.id} className={`rule-item ${isExpanded ? 'expanded' : ''}`}>
                  <div className="rule-main">
                    <div className="rule-number">{index + 1}</div>
                    <div className="rule-content">
                      <p className="rule-text">{rule.text}</p>
                      <span className="rule-date">
                        ایجاد: {rule.createdAt.toLocaleDateString('fa-IR')}
                        {rule.updatedAt > rule.createdAt && (
                          <> | ویرایش: {rule.updatedAt.toLocaleDateString('fa-IR')}</>
                        )}
                      </span>
                    </div>
                    <div className="rule-actions">
                      <button
                        className={`rule-action-btn monitor ${isExpanded ? 'active' : ''}`}
                        onClick={() => handleMonitor(rule)}
                        title="پایش"
                      >
                        <Radar size={16} />
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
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
                            <span>{result.news.length} خبر مرتبط یافت شد</span>
                            <button 
                              className="view-on-map-btn"
                              onClick={() => handleViewOnMap(result.news)}
                            >
                              <MapPin size={16} />
                              مشاهده روی نقشه
                            </button>
                          </div>
                          <div className="monitoring-news-list">
                            {result.news.map(news => (
                              <div key={news.id} className="monitoring-news-item">
                                <div className="news-item-title">{news.title}</div>
                                <div className="news-item-meta">
                                  <span className="news-item-source">{news.source}</span>
                                  <span className="news-item-location">{news.location.city}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </>
                      ) : (
                        <div className="monitoring-empty">خبری مرتبط با این قانون یافت نشد</div>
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
          <div className="rule-modal" onClick={e => e.stopPropagation()}>
            <div className="rule-modal-header">
              <h2>{editingRule ? 'ویرایش قانون' : 'افزودن قانون جدید'}</h2>
              <button className="modal-close-btn" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>
            <div className="rule-modal-body">
              <label htmlFor="rule-input">متن قانون</label>
              <textarea
                id="rule-input"
                value={inputText}
                onChange={e => setInputText(e.target.value)}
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
                {editingRule ? 'ذخیره تغییرات' : 'ثبت قانون'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RulesPage;
