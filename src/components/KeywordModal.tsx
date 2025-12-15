import React, { useState, useEffect } from 'react';
import { X, Tag } from 'lucide-react';
import { getUserEditForNews, saveUserEdit, getAllKeywords } from '../utils/userEdits';
import type { UserNewsEdit } from '../types/news';

interface KeywordModalProps {
  newsId: string;
  onClose: () => void;
}

const KeywordModal: React.FC<KeywordModalProps> = ({ newsId, onClose }) => {
  const [keywords, setKeywords] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [existingKeywords, setExistingKeywords] = useState<string[]>([]);
  const [newlyAdded, setNewlyAdded] = useState<string[]>([]);
  const [removing, setRemoving] = useState<string[]>([]);

  useEffect(() => {
    const saved = getUserEditForNews(newsId);
    if (saved?.keywords) {
      setKeywords(saved.keywords);
    }
    // Get all existing keywords
    setExistingKeywords(getAllKeywords());
  }, [newsId]);

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const addKeyword = (keyword?: string) => {
    const kw = (keyword || input).trim();
    if (kw && !keywords.includes(kw)) {
      setKeywords([...keywords, kw]);
      setNewlyAdded(prev => [...prev, kw]);
      setInput('');
      setTimeout(() => {
        setNewlyAdded(prev => prev.filter(k => k !== kw));
      }, 400);
    }
  };

  const removeKeyword = (keyword: string) => {
    setRemoving(prev => [...prev, keyword]);
    // Wait for animation then remove
    setTimeout(() => {
      setKeywords(prev => prev.filter(k => k !== keyword));
      setRemoving(prev => prev.filter(k => k !== keyword));
    }, 400);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addKeyword();
    }
  };

  const handleSave = () => {
    const existing = getUserEditForNews(newsId);
    const edit: UserNewsEdit = {
      ...existing,
      newsId,
      keywords,
      editedAt: new Date(),
    };
    saveUserEdit(edit);
    onClose();
  };

  // Filter suggestions based on input and exclude already selected
  const suggestions = existingKeywords.filter(
    kw => !keywords.includes(kw) && (input === '' || kw.includes(input))
  );

  return (
    <div className="keyword-modal-backdrop" onClick={handleBackdropClick}>
      <div className="keyword-modal">
        <div className="keyword-modal-header">
          <div className="keyword-modal-title">
            <Tag size={20} />
            <h3>کلیدواژه‌ها</h3>
          </div>
          <button className="keyword-modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="keyword-modal-content">
          <div className="keyword-input-row">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="کلیدواژه را بنویسید..."
              className="keyword-modal-input"
              autoFocus
            />
            <button onClick={() => addKeyword()} className="keyword-add-btn">
              افزودن
            </button>
          </div>

          {/* Existing Keywords Suggestions */}
          {suggestions.length > 0 && (
            <div className="keyword-suggestions">
              <span className="suggestions-label">کلیدواژه‌های موجود:</span>
              <div className="suggestions-list">
                {suggestions.map(kw => (
                  <button
                    key={kw}
                    className="suggestion-chip"
                    onClick={() => addKeyword(kw)}
                  >
                    + {kw}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Selected Keywords */}
          {keywords.length > 0 && (
            <div className="keyword-modal-selected">
              <span className="selected-label">کلیدواژه‌های انتخاب شده:</span>
              <div className="keyword-modal-list">
                {keywords.map(keyword => (
                  <span 
                    key={keyword} 
                    className={`keyword-modal-tag ${newlyAdded.includes(keyword) ? 'new' : ''} ${removing.includes(keyword) ? 'removing' : ''}`}
                  >
                    {keyword}
                    <button onClick={() => removeKeyword(keyword)} className="keyword-remove">
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {keywords.length === 0 && suggestions.length === 0 && (
            <p className="keyword-empty">هنوز کلیدواژه‌ای اضافه نشده</p>
          )}
        </div>

        <div className="keyword-modal-footer">
          <button onClick={onClose} className="keyword-cancel-btn">
            انصراف
          </button>
          <button onClick={handleSave} className="keyword-save-btn">
            ذخیره
          </button>
        </div>
      </div>
    </div>
  );
};

export default KeywordModal;