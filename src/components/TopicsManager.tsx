import React, { useState, useEffect } from "react";
import { Plus, Edit2, Trash2, X, Save } from "lucide-react";
import {
  getUserTopics,
  addUserTopic,
  updateUserTopic,
  deleteUserTopic,
} from "../services/topicsApi";
import { DefaultNewsTopics } from "../types/news";
import { topicLabels } from "../utils/helpers";
import ConfirmDialog from "./ConfirmDialog";
import "./TopicsManager.css";

// Local type definition to avoid import issues
interface UserTopic {
  id: string;
  name: string;
  label: string;
  color?: string;
  created_at?: string;
  createdAt?: Date;
}

interface TopicsManagerProps {
  onClose: () => void;
  onTopicsChange?: () => void;
}

const TopicsManager: React.FC<TopicsManagerProps> = ({
  onClose,
  onTopicsChange,
}) => {
  const [customTopics, setCustomTopics] = useState<UserTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    show: boolean;
    topicId: string;
    topicName: string;
  }>({ show: false, topicId: "", topicName: "" });

  // Form state
  const [formName, setFormName] = useState("");
  const [formLabel, setFormLabel] = useState("");
  const [formColor, setFormColor] = useState("#3b82f6");

  useEffect(() => {
    loadTopics();
  }, []);

  const loadTopics = async () => {
    try {
      setLoading(true);
      const topics = await getUserTopics();
      setCustomTopics(topics);
    } catch (error) {
      console.error("Error loading topics:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!formName.trim() || !formLabel.trim()) {
      alert("لطفا نام و برچسب را وارد کنید");
      return;
    }

    try {
      await addUserTopic(formName.toLowerCase(), formLabel, formColor);
      await loadTopics();
      setShowAddForm(false);
      setFormName("");
      setFormLabel("");
      setFormColor("#3b82f6");
      onTopicsChange?.();
    } catch (error: any) {
      alert(error.message || "خطا در افزودن موضوع");
    }
  };

  const handleUpdate = async (id: string) => {
    if (!formLabel.trim()) {
      alert("لطفا برچسب را وارد کنید");
      return;
    }

    try {
      await updateUserTopic(id, formLabel, formColor);
      await loadTopics();
      setEditingId(null);
      setFormLabel("");
      setFormColor("#3b82f6");
      onTopicsChange?.();
    } catch (error: any) {
      alert(error.message || "خطا در ویرایش موضوع");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteUserTopic(id);
      await loadTopics();
      setDeleteConfirm({ show: false, topicId: "", topicName: "" });
      onTopicsChange?.();
    } catch (error: any) {
      alert(error.message || "خطا در حذف موضوع");
    }
  };

  const confirmDelete = (topic: UserTopic) => {
    setDeleteConfirm({
      show: true,
      topicId: topic.id,
      topicName: topic.label,
    });
  };

  const startEdit = (topic: UserTopic) => {
    setEditingId(topic.id);
    setFormLabel(topic.label);
    setFormColor(topic.color || "#3b82f6");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormLabel("");
    setFormColor("#3b82f6");
  };

  return (
    <div className="topics-manager-backdrop" onClick={onClose}>
      <div className="topics-manager" onClick={(e) => e.stopPropagation()}>
        <div className="topics-manager-header">
          <h2>مدیریت موضوع‌ها</h2>
          <button className="close-btn" onClick={onClose}>
            <X size={24} />
          </button>
        </div>

        <div className="topics-manager-content">
          {/* Default Topics */}
          <div className="topics-section">
            <h3>موضوع‌های پیش‌فرض</h3>
            <div className="topics-list">
              {DefaultNewsTopics.map((topic) => (
                <div key={topic} className="topic-item default">
                  <div className="topic-info">
                    <span className="topic-label">
                      {topicLabels[topic] || topic}
                    </span>
                    <span className="topic-badge">پیش‌فرض</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Custom Topics */}
          <div className="topics-section">
            <div className="section-header">
              <h3>موضوع‌های سفارشی</h3>
              <button
                className="add-topic-btn"
                onClick={() => setShowAddForm(true)}
              >
                <Plus size={18} />
                افزودن موضوع
              </button>
            </div>

            {loading ? (
              <div className="loading-state">در حال بارگذاری...</div>
            ) : (
              <div className="topics-list">
                {showAddForm && (
                  <div className="topic-item editing">
                    <div className="topic-form">
                      <input
                        type="text"
                        placeholder="نام (انگلیسی، بدون فاصله)"
                        value={formName}
                        onChange={(e) =>
                          setFormName(e.target.value.toLowerCase())
                        }
                        className="topic-input"
                      />
                      <input
                        type="text"
                        placeholder="برچسب (فارسی)"
                        value={formLabel}
                        onChange={(e) => setFormLabel(e.target.value)}
                        className="topic-input"
                      />
                      <input
                        type="color"
                        value={formColor}
                        onChange={(e) => setFormColor(e.target.value)}
                        className="color-input"
                      />
                      <div className="form-actions">
                        <button className="save-btn" onClick={handleAdd}>
                          <Save size={16} />
                          ذخیره
                        </button>
                        <button
                          className="cancel-btn"
                          onClick={() => {
                            setShowAddForm(false);
                            setFormName("");
                            setFormLabel("");
                            setFormColor("#3b82f6");
                          }}
                        >
                          انصراف
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {customTopics.map((topic) => (
                  <div key={topic.id} className="topic-item custom">
                    {editingId === topic.id ? (
                      <div className="topic-form">
                        <input
                          type="text"
                          value={formLabel}
                          onChange={(e) => setFormLabel(e.target.value)}
                          className="topic-input"
                          placeholder="برچسب"
                        />
                        <input
                          type="color"
                          value={formColor}
                          onChange={(e) => setFormColor(e.target.value)}
                          className="color-input"
                        />
                        <div className="form-actions">
                          <button
                            className="save-btn"
                            onClick={() => handleUpdate(topic.id)}
                          >
                            <Save size={16} />
                            ذخیره
                          </button>
                          <button className="cancel-btn" onClick={cancelEdit}>
                            انصراف
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="topic-info">
                          <div
                            className="topic-color"
                            style={{ backgroundColor: topic.color }}
                          />
                          <span className="topic-label">{topic.label}</span>
                          <span className="topic-name">({topic.name})</span>
                        </div>
                        <div className="topic-actions">
                          <button
                            className="edit-btn"
                            onClick={() => startEdit(topic)}
                            title="ویرایش"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            className="delete-btn"
                            onClick={() => confirmDelete(topic)}
                            title="حذف"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}

                {customTopics.length === 0 && !showAddForm && (
                  <div className="empty-state">هیچ موضوع سفارشی وجود ندارد</div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteConfirm.show && (
        <ConfirmDialog
          title="حذف موضوع"
          message={`آیا از حذف موضوع "${deleteConfirm.topicName}" اطمینان دارید؟ این عمل قابل بازگشت نیست.`}
          confirmText="حذف"
          cancelText="انصراف"
          type="danger"
          onConfirm={() => handleDelete(deleteConfirm.topicId)}
          onCancel={() =>
            setDeleteConfirm({ show: false, topicId: "", topicName: "" })
          }
        />
      )}
    </div>
  );
};

export default TopicsManager;
