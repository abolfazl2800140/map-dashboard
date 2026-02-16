import React, { useState, useRef, useEffect } from "react";
import {
  MessageSquare,
  Send,
  BookOpen,
  Globe,
  Link as LinkIcon,
  Loader2,
  Bot,
  User,
  Trash2,
  Plus,
} from "lucide-react";
import type { ChatMessage, ChatMode, ChatSession } from "../types/news";
import { chatModeLabels, chatModeIcons } from "../utils/helpers";

const ChatbotPage: React.FC = () => {
  const [activeMode, setActiveMode] = useState<ChatMode>("internal");
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [newsLinkInput, setNewsLinkInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeSession = sessions.find((s) => s.id === activeSessionId);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeSession?.messages]);

  const createNewSession = () => {
    const newSession: ChatSession = {
      id: `session-${Date.now()}`,
      mode: activeMode,
      messages: [],
      createdAt: new Date(),
      title: `گفتگوی جدید - ${chatModeLabels[activeMode]}`,
    };
    setSessions([newSession, ...sessions]);
    setActiveSessionId(newSession.id);
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    let currentSession = activeSession;
    if (!currentSession) {
      const newSession: ChatSession = {
        id: `session-${Date.now()}`,
        mode: activeMode,
        messages: [],
        createdAt: new Date(),
        title: inputValue.slice(0, 30) + (inputValue.length > 30 ? "..." : ""),
      };
      setSessions([newSession, ...sessions]);
      setActiveSessionId(newSession.id);
      currentSession = newSession;
    }

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: "user",
      content: inputValue,
      timestamp: new Date(),
      mode: activeMode,
    };

    setSessions((prev) =>
      prev.map((s) =>
        s.id === currentSession!.id
          ? { ...s, messages: [...s.messages, userMessage] }
          : s
      )
    );

    setInputValue("");
    setIsLoading(true);

    // Simulate AI response
    setTimeout(() => {
      const responses: Record<ChatMode, string> = {
        internal: `بر اساس اسناد داخلی، در مورد "${inputValue}" اطلاعات زیر یافت شد:\n\nاین موضوع در چندین سند داخلی مورد بررسی قرار گرفته است. طبق گزارش‌های موجود، وضعیت فعلی پایدار است و نیاز به پیگیری بیشتر دارد.`,
        web_search: `نتایج جستجوی وب برای "${inputValue}":\n\n۱. منابع معتبر خبری این موضوع را تأیید کرده‌اند.\n۲. چندین رسانه بین‌المللی گزارش‌های مشابهی منتشر کرده‌اند.\n۳. کارشناسان نظرات متفاوتی در این باره دارند.`,
        news_link: `تحلیل لینک خبری:\n\nمنبع: معتبر\nتاریخ انتشار: امروز\nخلاصه: ${inputValue}\n\nاین خبر از منبع معتبری منتشر شده و با سایر گزارش‌ها همخوانی دارد.`,
      };

      const assistantMessage: ChatMessage = {
        id: `msg-${Date.now()}`,
        role: "assistant",
        content: responses[activeMode],
        timestamp: new Date(),
        mode: activeMode,
        sources:
          activeMode === "web_search"
            ? ["BBC فارسی", "رویترز", "ایرنا"]
            : undefined,
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === currentSession!.id
            ? { ...s, messages: [...s.messages, assistantMessage] }
            : s
        )
      );
      setIsLoading(false);
    }, 1500);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const deleteSession = (sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    if (activeSessionId === sessionId) {
      setActiveSessionId(null);
    }
  };

  const modeIcons: Record<ChatMode, React.ReactNode> = {
    internal: <BookOpen size={20} />,
    web_search: <Globe size={20} />,
    news_link: <LinkIcon size={20} />,
  };

  return (
    <div className="chatbot-page">
      <header className="chatbot-header">
        <h1>
          <MessageSquare size={24} />
          چت‌بات هوشمند
        </h1>
      </header>

      <div className="chatbot-container">
        {/* Sidebar */}
        <aside className="chat-sidebar">
          <button className="new-chat-btn" onClick={createNewSession}>
            <Plus size={18} />
            گفتگوی جدید
          </button>

          <div className="mode-selector">
            <h3>حالت چت‌بات</h3>
            {(["internal", "web_search", "news_link"] as ChatMode[]).map(
              (mode) => (
                <button
                  key={mode}
                  className={`mode-btn ${activeMode === mode ? "active" : ""}`}
                  onClick={() => setActiveMode(mode)}
                >
                  {modeIcons[mode]}
                  <span>{chatModeLabels[mode]}</span>
                </button>
              )
            )}
          </div>

          <div className="sessions-list">
            <h3>تاریخچه گفتگوها</h3>
            {sessions.length === 0 ? (
              <p className="no-sessions">گفتگویی وجود ندارد</p>
            ) : (
              sessions.map((session) => (
                <div
                  key={session.id}
                  className={`session-item ${
                    activeSessionId === session.id ? "active" : ""
                  }`}
                  onClick={() => setActiveSessionId(session.id)}
                >
                  <div className="session-info">
                    <span className="session-icon">
                      {chatModeIcons[session.mode]}
                    </span>
                    <span className="session-title">{session.title}</span>
                  </div>
                  <button
                    className="delete-session-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSession(session.id);
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Main Chat Area */}
        <main className="chat-main">
          {/* Mode Info */}
          {activeMode === "news_link" && (
            <div className="news-link-input-container">
              <label>لینک خبر را وارد کنید:</label>
              <div className="news-link-input">
                <input
                  type="url"
                  value={newsLinkInput}
                  onChange={(e) => setNewsLinkInput(e.target.value)}
                  placeholder="https://example.com/news/..."
                />
                <button
                  onClick={() => {
                    if (newsLinkInput) {
                      setInputValue(`تحلیل این خبر: ${newsLinkInput}`);
                      setNewsLinkInput("");
                    }
                  }}
                  disabled={!newsLinkInput}
                >
                  <LinkIcon size={18} />
                </button>
              </div>
            </div>
          )}

          {/* Messages */}
          <div className="messages-container">
            {!activeSession || activeSession.messages.length === 0 ? (
              <div className="empty-chat">
                <div className="empty-icon">{modeIcons[activeMode]}</div>
                <h2>{chatModeLabels[activeMode]}</h2>
                <p>
                  {activeMode === "internal" &&
                    "سوالات خود را درباره اسناد و منابع داخلی بپرسید."}
                  {activeMode === "web_search" &&
                    "با استفاده از جستجوی وب، اطلاعات به‌روز دریافت کنید."}
                  {activeMode === "news_link" &&
                    "لینک یک خبر را وارد کنید تا تحلیل شود."}
                </p>
              </div>
            ) : (
              activeSession.messages.map((message) => (
                <div key={message.id} className={`message ${message.role}`}>
                  <div className="message-avatar">
                    {message.role === "user" ? (
                      <User size={20} />
                    ) : (
                      <Bot size={20} />
                    )}
                  </div>
                  <div className="message-content">
                    <p>{message.content}</p>
                    {message.sources && (
                      <div className="message-sources">
                        <span>منابع:</span>
                        {message.sources.map((source, i) => (
                          <span key={i} className="source-tag">
                            {source}
                          </span>
                        ))}
                      </div>
                    )}
                    <span className="message-time">
                      {message.timestamp.toLocaleTimeString("fa-IR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
              ))
            )}
            {isLoading && (
              <div className="message assistant loading">
                <div className="message-avatar">
                  <Bot size={20} />
                </div>
                <div className="message-content">
                  <Loader2 className="spin" size={20} />
                  <span>در حال پردازش...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="chat-input-container">
            <textarea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="پیام خود را بنویسید..."
              rows={1}
              disabled={isLoading}
            />
            <button
              className="send-btn"
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || isLoading}
            >
              <Send size={20} />
            </button>
          </div>
        </main>
      </div>
    </div>
  );
};

export default ChatbotPage;
