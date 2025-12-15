import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  User,
  Settings,
  BarChart3,
  Globe,
  Bell,
  Eye,
  Shield,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  TrendingUp,
  AlertTriangle,
  FileSearch,
  Clock,
} from 'lucide-react';
import type { UserProfile, UserSource, SourceCategory, AlertType, NewsTopic } from '../types/news';
import { AlertTypes, NewsTopics } from '../types/news';
import {
  alertTypeLabels,
  topicLabels,
  sourceCategoryLabels,
} from '../utils/helpers';

// Mock user data
const mockUser: UserProfile = {
  id: 'user-1',
  name: 'کاربر آزمایشی',
  email: 'test@example.com',
  avatar: undefined,
  sources: [
    { id: '1', name: 'خبرگزاری ایرنا', url: 'https://irna.ir', category: 'internal', isActive: true, addedAt: new Date() },
    { id: '2', name: 'خبرگزاری فارس', url: 'https://farsnews.ir', category: 'internal', isActive: true, addedAt: new Date() },
    { id: '3', name: 'BBC فارسی', url: 'https://bbc.com/persian', category: 'external', isActive: true, addedAt: new Date() },
    { id: '4', name: 'رویترز', url: 'https://reuters.com', category: 'external', isActive: false, addedAt: new Date() },
    { id: '5', name: 'خبرگزاری تسنیم', url: 'https://tasnimnews.com', category: 'internal', isActive: true, addedAt: new Date() },
  ],
  preferences: {
    alertTypes: ['political', 'national_security', 'military'],
    topics: ['politics', 'economy', 'technology'],
    regions: ['تهران', 'مشهد', 'اصفهان'],
  },
  stats: {
    totalNewsViewed: 1247,
    alertsReceived: 89,
    verificationsRequested: 23,
    lastActive: new Date(),
  },
};

const ProfilePage: React.FC = () => {
  const [user, setUser] = useState<UserProfile>(mockUser);
  const [activeTab, setActiveTab] = useState<'stats' | 'sources' | 'preferences'>('stats');
  const [isAddingSource, setIsAddingSource] = useState(false);
  const [newSource, setNewSource] = useState({ name: '', url: '', category: 'internal' as SourceCategory });

  const internalSources = user.sources.filter((s) => s.category === 'internal');
  const externalSources = user.sources.filter((s) => s.category === 'external');

  const handleAddSource = () => {
    if (!newSource.name.trim()) return;

    const source: UserSource = {
      id: `source-${Date.now()}`,
      name: newSource.name,
      url: newSource.url || undefined,
      category: newSource.category,
      isActive: true,
      addedAt: new Date(),
    };

    setUser({ ...user, sources: [...user.sources, source] });
    setNewSource({ name: '', url: '', category: 'internal' });
    setIsAddingSource(false);
  };

  const toggleSource = (sourceId: string) => {
    setUser({
      ...user,
      sources: user.sources.map((s) =>
        s.id === sourceId ? { ...s, isActive: !s.isActive } : s
      ),
    });
  };

  const deleteSource = (sourceId: string) => {
    setUser({
      ...user,
      sources: user.sources.filter((s) => s.id !== sourceId),
    });
  };

  const toggleAlertType = (type: AlertType) => {
    const current = user.preferences.alertTypes;
    const updated = current.includes(type)
      ? current.filter((t) => t !== type)
      : [...current, type];
    setUser({ ...user, preferences: { ...user.preferences, alertTypes: updated } });
  };

  const toggleTopic = (topic: NewsTopic) => {
    const current = user.preferences.topics;
    const updated = current.includes(topic)
      ? current.filter((t) => t !== topic)
      : [...current, topic];
    setUser({ ...user, preferences: { ...user.preferences, topics: updated } });
  };

  return (
    <div className="profile-page">
      <header className="profile-header">
        <Link to="/" className="back-link">
          <ArrowRight size={20} />
          بازگشت به نقشه
        </Link>
        <h1>
          <Shield size={24} />
          داشبورد آگاهی وضعیتی
        </h1>
      </header>

      <div className="profile-container">
        {/* User Info Card */}
        <div className="user-info-card">
          <div className="user-avatar">
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} />
            ) : (
              <User size={40} />
            )}
          </div>
          <div className="user-details">
            <h2>{user.name}</h2>
            <p>{user.email}</p>
            <span className="last-active">
              <Clock size={14} />
              آخرین فعالیت: {user.stats.lastActive.toLocaleDateString('fa-IR')}
            </span>
          </div>
          <button className="edit-profile-btn">
            <Edit2 size={16} />
            ویرایش پروفایل
          </button>
        </div>

        {/* Tabs */}
        <div className="profile-tabs">
          <button
            className={`tab-btn ${activeTab === 'stats' ? 'active' : ''}`}
            onClick={() => setActiveTab('stats')}
          >
            <BarChart3 size={18} />
            تحلیل آماری
          </button>
          <button
            className={`tab-btn ${activeTab === 'sources' ? 'active' : ''}`}
            onClick={() => setActiveTab('sources')}
          >
            <Globe size={18} />
            منابع خبری
          </button>
          <button
            className={`tab-btn ${activeTab === 'preferences' ? 'active' : ''}`}
            onClick={() => setActiveTab('preferences')}
          >
            <Settings size={18} />
            تنظیمات
          </button>
        </div>

        {/* Tab Content */}
        <div className="tab-content">
          {/* Stats Tab */}
          {activeTab === 'stats' && (
            <div className="stats-tab">
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon blue">
                    <Eye size={24} />
                  </div>
                  <div className="stat-info">
                    <span className="stat-value">{user.stats.totalNewsViewed.toLocaleString('fa-IR')}</span>
                    <span className="stat-label">خبر مشاهده شده</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon orange">
                    <AlertTriangle size={24} />
                  </div>
                  <div className="stat-info">
                    <span className="stat-value">{user.stats.alertsReceived.toLocaleString('fa-IR')}</span>
                    <span className="stat-label">هشدار دریافتی</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon green">
                    <FileSearch size={24} />
                  </div>
                  <div className="stat-info">
                    <span className="stat-value">{user.stats.verificationsRequested.toLocaleString('fa-IR')}</span>
                    <span className="stat-label">صحت‌سنجی انجام شده</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon purple">
                    <Globe size={24} />
                  </div>
                  <div className="stat-info">
                    <span className="stat-value">{user.sources.filter((s) => s.isActive).length}</span>
                    <span className="stat-label">منبع فعال</span>
                  </div>
                </div>
              </div>

              {/* Activity Chart */}
              <div className="activity-chart-card">
                <h3>
                  <TrendingUp size={18} />
                  نمودار فعالیت هفتگی
                </h3>
                <div className="activity-chart">
                  {['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'].map((day, i) => {
                    const height = 30 + Math.random() * 70;
                    return (
                      <div key={day} className="activity-bar">
                        <div className="bar" style={{ height: `${height}%` }} />
                        <span className="day-label">{day}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Sources Tab */}
          {activeTab === 'sources' && (
            <div className="sources-tab">
              <div className="sources-header">
                <h3>منابع خبری شما</h3>
                <button className="add-source-btn" onClick={() => setIsAddingSource(true)}>
                  <Plus size={18} />
                  افزودن منبع
                </button>
              </div>

              {/* Add Source Form */}
              {isAddingSource && (
                <div className="add-source-form">
                  <input
                    type="text"
                    placeholder="نام منبع"
                    value={newSource.name}
                    onChange={(e) => setNewSource({ ...newSource, name: e.target.value })}
                  />
                  <input
                    type="url"
                    placeholder="آدرس وب (اختیاری)"
                    value={newSource.url}
                    onChange={(e) => setNewSource({ ...newSource, url: e.target.value })}
                  />
                  <select
                    value={newSource.category}
                    onChange={(e) => setNewSource({ ...newSource, category: e.target.value as SourceCategory })}
                  >
                    <option value="internal">داخلی</option>
                    <option value="external">خارجی</option>
                  </select>
                  <div className="form-actions">
                    <button className="cancel-btn" onClick={() => setIsAddingSource(false)}>
                      <X size={16} />
                    </button>
                    <button className="confirm-btn" onClick={handleAddSource}>
                      <Check size={16} />
                    </button>
                  </div>
                </div>
              )}

              {/* Internal Sources */}
              <div className="sources-section">
                <h4>
                  <span className="section-badge internal">داخلی</span>
                  منابع داخلی ({internalSources.length})
                </h4>
                <div className="sources-list">
                  {internalSources.map((source) => (
                    <div key={source.id} className={`source-item ${source.isActive ? 'active' : 'inactive'}`}>
                      <div className="source-info">
                        <span className="source-name">{source.name}</span>
                        {source.url && (
                          <a href={source.url} target="_blank" rel="noopener noreferrer" className="source-url">
                            {source.url}
                          </a>
                        )}
                      </div>
                      <div className="source-actions">
                        <button
                          className={`toggle-btn ${source.isActive ? 'active' : ''}`}
                          onClick={() => toggleSource(source.id)}
                        >
                          {source.isActive ? 'فعال' : 'غیرفعال'}
                        </button>
                        <button className="delete-btn" onClick={() => deleteSource(source.id)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* External Sources */}
              <div className="sources-section">
                <h4>
                  <span className="section-badge external">خارجی</span>
                  منابع خارجی ({externalSources.length})
                </h4>
                <div className="sources-list">
                  {externalSources.map((source) => (
                    <div key={source.id} className={`source-item ${source.isActive ? 'active' : 'inactive'}`}>
                      <div className="source-info">
                        <span className="source-name">{source.name}</span>
                        {source.url && (
                          <a href={source.url} target="_blank" rel="noopener noreferrer" className="source-url">
                            {source.url}
                          </a>
                        )}
                      </div>
                      <div className="source-actions">
                        <button
                          className={`toggle-btn ${source.isActive ? 'active' : ''}`}
                          onClick={() => toggleSource(source.id)}
                        >
                          {source.isActive ? 'فعال' : 'غیرفعال'}
                        </button>
                        <button className="delete-btn" onClick={() => deleteSource(source.id)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Preferences Tab */}
          {activeTab === 'preferences' && (
            <div className="preferences-tab">
              {/* Alert Types */}
              <div className="pref-section">
                <h3>
                  <Bell size={18} />
                  انواع هشدارهای مورد علاقه
                </h3>
                <div className="pref-chips">
                  {AlertTypes.map((type) => (
                    <button
                      key={type}
                      className={`pref-chip ${user.preferences.alertTypes.includes(type) ? 'active' : ''}`}
                      onClick={() => toggleAlertType(type)}
                    >
                      {user.preferences.alertTypes.includes(type) && <Check size={14} />}
                      {alertTypeLabels[type]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Topics */}
              <div className="pref-section">
                <h3>
                  <BarChart3 size={18} />
                  موضوعات مورد علاقه
                </h3>
                <div className="pref-chips">
                  {NewsTopics.map((topic) => (
                    <button
                      key={topic}
                      className={`pref-chip ${user.preferences.topics.includes(topic) ? 'active' : ''}`}
                      onClick={() => toggleTopic(topic)}
                    >
                      {user.preferences.topics.includes(topic) && <Check size={14} />}
                      {topicLabels[topic]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Regions */}
              <div className="pref-section">
                <h3>
                  <Globe size={18} />
                  مناطق تحت پوشش
                </h3>
                <div className="regions-list">
                  {user.preferences.regions.map((region) => (
                    <span key={region} className="region-tag">
                      {region}
                      <button onClick={() => {
                        setUser({
                          ...user,
                          preferences: {
                            ...user.preferences,
                            regions: user.preferences.regions.filter((r) => r !== region),
                          },
                        });
                      }}>
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
