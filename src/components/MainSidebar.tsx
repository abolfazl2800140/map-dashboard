import React, { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Map,
  Newspaper,
  Bookmark,
  BookOpen,
  AlertTriangle,
  MessageSquare,
  ShieldCheck,
  BarChart3,
  User,
  ChevronRight,
  ChevronLeft,
  Moon,
  Sun,
  LogOut,
} from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
import { toPersianNumber } from "../utils/helpers";
import "./MainSidebar.css";

interface MenuItem {
  path: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

const menuItems: MenuItem[] = [
  { path: "/", label: "نقشه آگاهی وضعیتی", icon: <Map size={20} /> },
  { path: "/news", label: "اخبار", icon: <Newspaper size={20} /> },
  {
    path: "/bookmarks",
    label: "اخبار ذخیره شده",
    icon: <Bookmark size={20} />,
  },
  { path: "/rules", label: "قوانین", icon: <BookOpen size={20} /> },
  {
    path: "/alerts",
    label: "هشدارهای خبری",
    icon: <AlertTriangle size={20} />,
    badge: 5,
  },
  { path: "/chatbot", label: "چت‌بات", icon: <MessageSquare size={20} /> },
  {
    path: "/verification",
    label: "صحت‌سنجی اخبار",
    icon: <ShieldCheck size={20} />,
  },
  { path: "/reports", label: "گزارش‌گیری", icon: <BarChart3 size={20} /> },
  { path: "/profile", label: "داشبورد آگاهی وضعیتی", icon: <User size={20} /> },
];

const MainSidebar: React.FC = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <aside className={`main-sidebar ${isCollapsed ? "collapsed" : ""}`}>
      <div className="sidebar-brand">
        {!isCollapsed && (
          <>
            <span className="brand-icon">📡</span>
            <span className="brand-text">دیده‌بان خبری</span>
          </>
        )}
        <button
          className="collapse-btn"
          onClick={() => setIsCollapsed(!isCollapsed)}
          title={isCollapsed ? "باز کردن منو" : "بستن منو"}
        >
          {isCollapsed ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
        </button>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item, index) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
            title={isCollapsed ? item.label : undefined}
            end={item.path === "/"}
            style={{ animationDelay: `${index * 30}ms` }}
          >
            <span className="nav-icon">{item.icon}</span>
            {!isCollapsed && (
              <>
                <span className="nav-label">{item.label}</span>
                {item.badge && (
                  <span className="nav-badge">
                    {toPersianNumber(item.badge)}
                  </span>
                )}
              </>
            )}
            {isCollapsed && item.badge && <span className="nav-badge-dot" />}
            <span className="nav-hover-bg" />
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button
          className="theme-toggle-btn"
          onClick={toggleTheme}
          title={isDark ? "تم روشن" : "تم تاریک"}
        >
          <span className="theme-icon">
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </span>
          {!isCollapsed && (
            <span className="theme-label">
              {isDark ? "تم روشن" : "تم تاریک"}
            </span>
          )}
        </button>
        <button className="logout-btn" onClick={handleLogout} title="خروج">
          <span className="logout-icon">
            <LogOut size={18} />
          </span>
          {!isCollapsed && <span className="logout-label">خروج</span>}
        </button>
        {!isCollapsed && (
          <div className="version-info">
            <span>نسخه ۱.۰.۰</span>
          </div>
        )}
      </div>
    </aside>
  );
};

export default MainSidebar;
