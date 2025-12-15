import React, { useState, useEffect } from 'react';
import type { NewsItem, Sentiment, AlertCategory, NewsTopic, UserTag, UserNewsEdit } from '../types/news';
import { Sentiments, AlertCategories, NewsTopics, UserTags } from '../types/news';
import { X, Clock, MapPin, TrendingUp, Edit3, Save, RotateCcw } from 'lucide-react';
import { 
  sentimentLabels, 
  alertCategoryLabels, 
  topicLabels, 
  sourceLabels,
  sentimentColors,
  alertCategoryColors,
  userTagLabels,
  userTagColors
} from '../utils/helpers';
import { getUserEditForNews, saveUserEdit, deleteUserEdit } from '../utils/userEdits';
import LocationPicker from './LocationPicker';

interface NewsModalProps {
  news: NewsItem;
  onClose: () => void;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('fa-IR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const NewsModal: React.FC<NewsModalProps> = ({ news, onClose }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [userEdit, setUserEdit] = useState<UserNewsEdit | null>(null);
  
  // Edit form state
  const [editSentiment, setEditSentiment] = useState<Sentiment>(news.sentiment);
  const [editAlert, setEditAlert] = useState<AlertCategory>(news.alertCategory);
  const [editTopic, setEditTopic] = useState<NewsTopic>(news.topic);
  const [editTags, setEditTags] = useState<UserTag[]>([]);
  const [editCity, setEditCity] = useState('');
  const [editCountry, setEditCountry] = useState('');
  const [locationSelected, setLocationSelected] = useState(false);
  const [editKeywords, setEditKeywords] = useState<string[]>([]);
  const [keywordInput, setKeywordInput] = useState('');

  // Load user edit on mount
  useEffect(() => {
    const saved = getUserEditForNews(news.id);
    if (saved) {
      setUserEdit(saved);
      if (saved.sentiment) setEditSentiment(saved.sentiment);
      if (saved.alertCategory) setEditAlert(saved.alertCategory);
      if (saved.topic) setEditTopic(saved.topic);
      if (saved.tags) setEditTags(saved.tags);
      if (saved.location) {
        setEditCity(saved.location.city);
        setEditCountry(saved.location.country);
        setLocationSelected(true);
      }
      if (saved.keywords) setEditKeywords(saved.keywords);
    }
  }, [news.id]);

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleSave = () => {
    const edit: UserNewsEdit = {
      newsId: news.id,
      sentiment: editSentiment,
      alertCategory: editAlert,
      topic: editTopic,
      tags: editTags,
      keywords: editKeywords,
      location: { city: editCity, country: editCountry },
      editedAt: new Date(),
    };
    saveUserEdit(edit);
    setUserEdit(edit);
    setIsEditing(false);
  };

  const handleReset = () => {
    deleteUserEdit(news.id);
    setUserEdit(null);
    setEditSentiment(news.sentiment);
    setEditAlert(news.alertCategory);
    setEditTopic(news.topic);
    setEditTags([]);
    setEditCity('');
    setEditCountry('');
    setLocationSelected(false);
    setEditKeywords([]);
    setKeywordInput('');
    setIsEditing(false);
  };

  const addKeyword = () => {
    const keyword = keywordInput.trim();
    if (keyword && !editKeywords.includes(keyword)) {
      setEditKeywords([...editKeywords, keyword]);
      setKeywordInput('');
    }
  };

  const removeKeyword = (keyword: string) => {
    setEditKeywords(editKeywords.filter(k => k !== keyword));
  };

  const handleKeywordKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addKeyword();
    }
  };

  const toggleTag = (tag: UserTag) => {
    setEditTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const handleLocationSelect = (city: string, country: string) => {
    setEditCity(city);
    setEditCountry(country);
    setLocationSelected(true);
  };

  // Display values (user edit or original)
  const displaySentiment = userEdit?.sentiment || news.sentiment;
  const displayAlert = userEdit?.alertCategory || news.alertCategory;
  const displayTopic = userEdit?.topic || news.topic;
  const displayTags = userEdit?.tags || [];
  const displayKeywords = userEdit?.keywords || [];
  const displayCity = userEdit?.location?.city || news.location?.city;
  const displayCountry = userEdit?.location?.country || news.location?.country;

  return (
    <div className="news-modal-backdrop" onClick={handleBackdropClick}>
      <div className="news-modal">
        <button className="news-modal-close" onClick={onClose}>
          <X size={24} />
        </button>
        
        <div className="news-modal-image">
          <img src={news.image} alt={news.title} />
        </div>
        
        <div className="news-modal-content">
          {/* Edit Toggle Button */}
          <div className="modal-edit-header">
            {!isEditing ? (
              <button className="edit-toggle-btn" onClick={() => setIsEditing(true)}>
                <Edit3 size={18} />
                ویرایش
              </button>
            ) : (
              <div className="edit-actions">
                <button className="save-btn" onClick={handleSave}>
                  <Save size={18} />
                  ذخیره
                </button>
                <button className="cancel-btn" onClick={() => setIsEditing(false)}>
                  انصراف
                </button>
                {userEdit && (
                  <button className="reset-btn" onClick={handleReset}>
                    <RotateCcw size={16} />
                    بازگشت به اصلی
                  </button>
                )}
              </div>
            )}
            {userEdit && !isEditing && (
              <span className="edited-badge">ویرایش شده توسط کاربر</span>
            )}
          </div>

          {isEditing ? (
            /* Edit Mode */
            <div className="edit-form">
              {/* Row 1: Sentiment & Alert */}
              <div className="edit-row">
                <div className="edit-field">
                  <label>احساس خبر</label>
                  <div className="edit-chips">
                    {Sentiments.map(s => (
                      <button
                        key={s}
                        className={`edit-chip ${editSentiment === s ? 'active' : ''}`}
                        style={{ '--chip-color': sentimentColors[s] } as React.CSSProperties}
                        onClick={() => setEditSentiment(s)}
                      >
                        {sentimentLabels[s]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="edit-field">
                  <label>سطح هشدار</label>
                  <div className="edit-chips">
                    {AlertCategories.map(a => (
                      <button
                        key={a}
                        className={`edit-chip ${editAlert === a ? 'active' : ''}`}
                        style={{ '--chip-color': alertCategoryColors[a] } as React.CSSProperties}
                        onClick={() => setEditAlert(a)}
                      >
                        {alertCategoryLabels[a]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Row 2: Topic & Tags */}
              <div className="edit-row">
                <div className="edit-field">
                  <label>موضوع</label>
                  <div className="edit-chips">
                    {NewsTopics.map(t => (
                      <button
                        key={t}
                        className={`edit-chip ${editTopic === t ? 'active' : ''}`}
                        onClick={() => setEditTopic(t)}
                      >
                        {topicLabels[t]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="edit-field">
                  <label>دسته‌بندی (تگ)</label>
                  <div className="edit-chips">
                    {UserTags.map(tag => (
                      <button
                        key={tag}
                        className={`edit-chip ${editTags.includes(tag) ? 'active' : ''}`}
                        style={{ '--chip-color': userTagColors[tag] } as React.CSSProperties}
                        onClick={() => toggleTag(tag)}
                      >
                        {userTagLabels[tag]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Keywords */}
              <div className="edit-field">
                <label>کلیدواژه‌ها</label>
                <div className="keywords-input-container">
                  <input
                    type="text"
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    onKeyDown={handleKeywordKeyDown}
                    placeholder="کلیدواژه را بنویسید و Enter بزنید"
                    className="keyword-input"
                  />
                  <button type="button" onClick={addKeyword} className="add-keyword-btn">
                    افزودن
                  </button>
                </div>
                {editKeywords.length > 0 && (
                  <div className="keywords-list">
                    {editKeywords.map(keyword => (
                      <span key={keyword} className="keyword-tag">
                        {keyword}
                        <button onClick={() => removeKeyword(keyword)} className="remove-keyword">×</button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Location with Map */}
              <div className="edit-field">
                <label>مکان: {locationSelected ? `${editCity}، ${editCountry}` : '—'}</label>
                <LocationPicker onLocationSelect={handleLocationSelect} />
              </div>
            </div>
          ) : (
            /* View Mode */
            <>
              {(displayAlert || displayTopic || displaySentiment) && (
                <div className="news-modal-badges">
                  {displayAlert && (
                    <span 
                      className="badge badge-alert"
                      style={{ backgroundColor: alertCategoryColors[displayAlert] }}
                    >
                      {alertCategoryLabels[displayAlert]}
                    </span>
                  )}
                  {displayTopic && (
                    <span className="badge badge-topic">{topicLabels[displayTopic]}</span>
                  )}
                  {displaySentiment && (
                    <span 
                      className="badge badge-sentiment"
                      style={{ backgroundColor: sentimentColors[displaySentiment] }}
                    >
                      {sentimentLabels[displaySentiment]}
                    </span>
                  )}
                </div>
              )}

              {/* User Tags */}
              {displayTags.length > 0 && (
                <div className="user-tags">
                  {displayTags.map(tag => (
                    <span 
                      key={tag} 
                      className="user-tag"
                      style={{ backgroundColor: userTagColors[tag] }}
                    >
                      {userTagLabels[tag]}
                    </span>
                  ))}
                </div>
              )}

              {/* Keywords */}
              {displayKeywords.length > 0 && (
                <div className="display-keywords">
                  <span className="keywords-label">کلیدواژه‌ها:</span>
                  {displayKeywords.map(keyword => (
                    <span key={keyword} className="keyword-display">{keyword}</span>
                  ))}
                </div>
              )}
              
              <h2 className="news-modal-title">{news.title}</h2>
              
              <p className="news-modal-description">{news.description}</p>
              
              <div className="news-modal-meta">
                <div className="meta-item">
                  <Clock size={16} />
                  <span>{formatDate(news.timestamp)}</span>
                </div>
                <div className="meta-item">
                  <MapPin size={16} />
                  <span>{displayCity}، {displayCountry}</span>
                </div>
                <div className="meta-item">
                  <TrendingUp size={16} />
                  <span>{news.engagement.toLocaleString('fa-IR')} تعامل</span>
                </div>
              </div>
              
              <div className="news-modal-source">
                منبع: {sourceLabels[news.source]}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default NewsModal;
