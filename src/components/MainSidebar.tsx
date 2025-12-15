import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Map,
  Newspaper,
  BookOpen,
  AlertTriangle,
  MessageSquare,
  ShieldCheck,
  BarChart3,
  User,
  ChevronRight,
  ChevronLeft,
  Menu,
} from 'lucide-react';

interface MenuItem {
  path: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

const menuItems: MenuItem[] = [
  { path: '/', label: 'نقشه آگاهی وضعیتی', icon: <Map size={20} /> },
  { path: '/news', label: 'اخبار', icon: <Newspaper size={20} /> },
  { path: '/rules', label: 'قوانین', icon: <BookOpen size={20} /> },
  { path: '/alerts', label: 'هشدارهای خبری', icon: <AlertTriangle size={20} />, badge: 5 },
  { path: '/chatbot', label: 'چت‌بات', icon: <MessageSquare size={20} /> },
  { path: '/verification', label: 'صحت‌سنجی اخبار', icon: <ShieldCheck size={20} /> },
  { path: '/reports', label: 'گزارش‌گیری', icon: <BarChart3 size={20} /> },
  { path: '/profile', label: 'داشبورد آگاهی وضعیتی', icon: <User size={20} /> },
];

const MainSidebar: React.FC = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const location = useLocation();

  return (
    <aside className={`main-sidebar ${isCollapsed ? 'collapsed' : ''}`}>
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
          title={isCollapsed ? 'باز کردن منو' : 'بستن منو'}
        >
          {isCollapsed ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
        </button>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => 
              `nav-item ${isActive ? 'active' : ''}`
            }
            title={isCollapsed ? item.label : undefined}
            end={item.path === '/'}
          >
            <span className="nav-icon">{item.icon}</span>
            {!isCollapsed && (
              <>
                <span className="nav-label">{item.label}</span>
                {item.badge && <span className="nav-badge">{item.badge}</span>}
              </>
            )}
            {isCollapsed && item.badge && (
              <span className="nav-badge-dot" />
            )}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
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
