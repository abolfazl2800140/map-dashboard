import React, { useState, useEffect } from "react";
import type {
  NewsItem,
  Sentiment,
  NewsTopic,
  UserTag,
  UserNewsEdit,
} from "../types/news";
import { Sentiments, NewsTopics, UserTags } from "../types/news";
import {
  X,
  Clock,
  MapPin,
  TrendingUp,
  Edit3,
  Save,
  RotateCcw,
  Bookmark,
  BookmarkCheck,
} from "lucide-react";
import SourceIcon from "./SourceIcon";
import {
  sentimentLabels,
  topicLabels,
  sourceLabels,
  sentimentColors,
  userTagLabels,
  userTagColors,
} from "../utils/helpers";
import {
  getUserEditForNews,
  saveUserEdit as saveUserEditLocal,
  deleteUserEdit as deleteUserEditLocal,
} from "../utils/userEdits";
import {
  addBookmark,
  removeBookmark,
  checkBookmark,
  saveUserEdit as saveUserEditAPI,
  getUserEdit as getUserEditAPI,
  deleteUserEdit as deleteUserEditAPI,
} from "../services/bookmarkApi";
import LocationPicker from "./LocationPicker";
import "./NewsModal.css";

interface NewsModalProps {
  news: NewsItem;
  onClose: () => void;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("fa-IR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const NewsModal: React.FC<NewsModalProps> = ({ news, onClose }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [userEdit, setUserEdit] = useState<UserNewsEdit | null>(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);

  // Edit form state
  const [editSentiment, setEditSentiment] = useState<Sentiment>(news.sentiment);
  const [editTopic, setEditTopic] = useState<NewsTopic>(news.topic);
  const [editTags, setEditTags] = useState<UserTag[]>([]);
  const [editCity, setEditCity] = useState("");
  const [editCountry, setEditCountry] = useState("");
  const [locationSelected, setLocationSelected] = useState(false);
  const [editKeywords, setEditKeywords] = useState<string[]>([]);
  const [keywordInput, setKeywordInput] = useState("");

  // Load user edit and bookmark status on mount
  useEffect(() => {
    loadUserData();
  }, [news.id]);

  const loadUserData = async () => {
    // Try to load from API first
    try {
      const apiEdit = await getUserEditAPI(news.id);
      if (apiEdit) {
        const edit: UserNewsEdit = {
          newsId: news.id,
          sentiment: apiEdit.sentiment,
          topic: apiEdit.topic,
          tags: apiEdit.tags || [],
          keywords: apiEdit.keywords || [],
          location: {
            city: apiEdit.location_city || "",
            country: apiEdit.location_country || "",
          },
          editedAt: new Date(apiEdit.updated_at || apiEdit.created_at),
        };
        setUserEdit(edit);
        applyEditToForm(edit);
      } else {
        // Fallback to localStorage
        const localEdit = getUserEditForNews(news.id);
        if (localEdit) {
          setUserEdit(localEdit);
          applyEditToForm(localEdit);
        }
      }
    } catch (error) {
      console.error("Error loading user edit:", error);
      // Fallback to localStorage
      const localEdit = getUserEditForNews(news.id);
      if (localEdit) {
        setUserEdit(localEdit);
        applyEditToForm(localEdit);
      }
    }

    // Check bookmark status
    try {
      const bookmarkStatus = await checkBookmark(news.id);
      setIsBookmarked(bookmarkStatus.isBookmarked);
    } catch (error) {
      console.error("Error checking bookmark:", error);
    }
  };

  const applyEditToForm = (edit: UserNewsEdit) => {
    if (edit.sentiment) setEditSentiment(edit.sentiment);
    if (edit.topic) setEditTopic(edit.topic);
    if (edit.tags) setEditTags(edit.tags);
    if (edit.location) {
      setEditCity(edit.location.city);
      setEditCountry(edit.location.country);
      setLocationSelected(true);
    }
    if (edit.keywords) setEditKeywords(edit.keywords);
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleSave = async () => {
    const edit: UserNewsEdit = {
      newsId: news.id,
      sentiment: editSentiment,
      topic: editTopic,
      tags: editTags,
      keywords: editKeywords,
      location: { city: editCity, country: editCountry },
      editedAt: new Date(),
    };

    // Save to localStorage as backup
    saveUserEditLocal(edit);
    setUserEdit(edit);

    // Try to save to API
    try {
      await saveUserEditAPI({
        newsId: news.id,
        sentiment: editSentiment,
        topic: editTopic,
        tags: editTags,
        keywords: editKeywords,
        locationCity: editCity,
        locationCountry: editCountry,
      });
      console.log("Edit saved to server");
    } catch (error) {
      console.error("Error saving to server:", error);
      // Already saved to localStorage, so user won't lose data
    }

    setIsEditing(false);
  };

  const handleReset = async () => {
    // Delete from localStorage
    deleteUserEditLocal(news.id);

    // Try to delete from API
    try {
      await deleteUserEditAPI(news.id);
    } catch (error) {
      console.error("Error deleting from server:", error);
    }

    setUserEdit(null);
    setEditSentiment(news.sentiment);
    setEditTopic(news.topic);
    setEditTags([]);
    setEditCity("");
    setEditCountry("");
    setLocationSelected(false);
    setEditKeywords([]);
    setKeywordInput("");
    setIsEditing(false);
  };

  const handleBookmarkToggle = async () => {
    setBookmarkLoading(true);
    try {
      if (isBookmarked) {
        await removeBookmark(news.id);
        setIsBookmarked(false);
      } else {
        await addBookmark(news.id);
        setIsBookmarked(true);
      }
    } catch (error) {
      console.error("Error toggling bookmark:", error);
      alert("خطا در ذخیره بوکمارک. لطفا وارد شوید.");
    } finally {
      setBookmarkLoading(false);
    }
  };

  const addKeyword = () => {
    const keyword = keywordInput.trim();
    if (keyword && !editKeywords.includes(keyword)) {
      setEditKeywords([...editKeywords, keyword]);
      setKeywordInput("");
    }
  };

  const removeKeyword = (keyword: string) => {
    setEditKeywords(editKeywords.filter((k) => k !== keyword));
  };

  const handleKeywordKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addKeyword();
    }
  };

  const toggleTag = (tag: UserTag) => {
    setEditTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleLocationSelect = (city: string, country: string) => {
    setEditCity(city);
    setEditCountry(country);
    setLocationSelected(true);
  };

  // Display values (user edit or original)
  const displaySentiment = userEdit?.sentiment || news.sentiment;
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
            <div className="header-actions">
              <button
                className={`bookmark-btn ${isBookmarked ? "bookmarked" : ""}`}
                onClick={handleBookmarkToggle}
                disabled={bookmarkLoading}
                title={isBookmarked ? "حذف از ذخیره‌شده‌ها" : "ذخیره خبر"}
              >
                {isBookmarked ? (
                  <BookmarkCheck size={20} />
                ) : (
                  <Bookmark size={20} />
                )}
                {isBookmarked ? "ذخیره شده" : "ذخیره"}
              </button>

              {!isEditing ? (
                <button
                  className="edit-toggle-btn"
                  onClick={() => setIsEditing(true)}
                >
                  <Edit3 size={18} />
                  ویرایش
                </button>
              ) : (
                <div className="edit-actions">
                  <button className="save-btn" onClick={handleSave}>
                    <Save size={18} />
                    ذخیره
                  </button>
                  <button
                    className="cancel-btn"
                    onClick={() => setIsEditing(false)}
                  >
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
            </div>
            {userEdit && !isEditing && (
              <span className="edited-badge">ویرایش شده توسط کاربر</span>
            )}
          </div>

          {isEditing ? (
            /* Edit Mode */
            <div className="edit-form">
              {/* Row 1: Sentiment */}
              <div className="edit-row">
                <div className="edit-field">
                  <label>احساس خبر</label>
                  <div className="edit-chips">
                    {Sentiments.map((s) => (
                      <button
                        key={s}
                        className={`edit-chip ${
                          editSentiment === s ? "active" : ""
                        }`}
                        style={
                          {
                            "--chip-color": sentimentColors[s],
                          } as React.CSSProperties
                        }
                        onClick={() => setEditSentiment(s)}
                      >
                        {sentimentLabels[s]}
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
                    {NewsTopics.map((t) => (
                      <button
                        key={t}
                        className={`edit-chip ${
                          editTopic === t ? "active" : ""
                        }`}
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
                    {UserTags.map((tag) => (
                      <button
                        key={tag}
                        className={`edit-chip ${
                          editTags.includes(tag) ? "active" : ""
                        }`}
                        style={
                          {
                            "--chip-color": userTagColors[tag],
                          } as React.CSSProperties
                        }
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
                  <button
                    type="button"
                    onClick={addKeyword}
                    className="add-keyword-btn"
                  >
                    افزودن
                  </button>
                </div>
                {editKeywords.length > 0 && (
                  <div className="keywords-list">
                    {editKeywords.map((keyword) => (
                      <span key={keyword} className="keyword-tag">
                        {keyword}
                        <button
                          onClick={() => removeKeyword(keyword)}
                          className="remove-keyword"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Location with Map */}
              <div className="edit-field">
                <label>
                  مکان: {locationSelected ? `${editCity}، ${editCountry}` : "—"}
                </label>
                <LocationPicker onLocationSelect={handleLocationSelect} />
              </div>
            </div>
          ) : (
            /* View Mode */
            <>
              {(displayTopic || displaySentiment) && (
                <div className="news-modal-badges">
                  {displayTopic && (
                    <span className="badge badge-topic">
                      {topicLabels[displayTopic]}
                    </span>
                  )}
                  {displaySentiment && (
                    <span
                      className="badge badge-sentiment"
                      style={{
                        backgroundColor: sentimentColors[displaySentiment],
                      }}
                    >
                      {sentimentLabels[displaySentiment]}
                    </span>
                  )}
                </div>
              )}

              {/* User Tags */}
              {displayTags.length > 0 && (
                <div className="user-tags">
                  {displayTags.map((tag) => (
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
                  {displayKeywords.map((keyword) => (
                    <span key={keyword} className="keyword-display">
                      {keyword}
                    </span>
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
                  <span>
                    {displayCity}، {displayCountry}
                  </span>
                </div>
                <div className="meta-item">
                  <TrendingUp size={16} />
                  <span>{news.engagement.toLocaleString("fa-IR")} تعامل</span>
                </div>
              </div>

              <div className="news-modal-source">
                <SourceIcon source={news.source} size={16} />
                <span>منبع: {sourceLabels[news.source]}</span>
                {news.url && (
                  <>
                    {" - "}
                    <a
                      href={news.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="source-link"
                    >
                      لینک خبر
                    </a>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default NewsModal;
