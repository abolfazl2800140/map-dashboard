import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "leaflet/dist/leaflet.css";

// Base Styles (App.css first, then Design System overrides)
import "./App.css";
import "./styles/index.css";

// Page Styles (override App.css)
import "./pages/AlertsPage.css";
import "./pages/ChatbotPage.css";
import "./pages/LoginPage.css";
import "./pages/NewsListPage.css";
import "./pages/ProfilePage.css";
import "./pages/ReportsPage.css";
import "./pages/RulesPage.css";
import "./pages/VerificationPage.css";

// Component Styles
import "./components/MainSidebar.css";
import "./components/NewsSidebar.css";
import "./components/FilterPanel.css";
import "./components/Layout.css";
import "./components/NewsCard.css";
import "./components/NewsModal.css";
import "./components/NewsListSidebar.css";
import "./components/TimeMachine.css";
import "./components/TopicsManager.css";
import "./components/ConfirmDialog.css";

import Layout from "./components/Layout";
import App from "./App";
import NewsListPage from "./pages/NewsListPage";
import BookmarksPage from "./pages/BookmarksPage";
import RulesPage from "./pages/RulesPage";
import AlertsPage from "./pages/AlertsPage";
import ChatbotPage from "./pages/ChatbotPage";
import VerificationPage from "./pages/VerificationPage";
import ReportsPage from "./pages/ReportsPage";
import ProfilePage from "./pages/ProfilePage";
import LoginPage from "./pages/LoginPage";
import { ThemeProvider } from "./contexts/ThemeContext";

createRoot(document.getElementById("root")!).render(
  <ThemeProvider>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<Layout />}>
          <Route path="/" element={<App />} />
          <Route path="/news" element={<NewsListPage />} />
          <Route path="/bookmarks" element={<BookmarksPage />} />
          <Route path="/rules" element={<RulesPage />} />
          <Route path="/alerts" element={<AlertsPage />} />
          <Route path="/chatbot" element={<ChatbotPage />} />
          <Route path="/verification" element={<VerificationPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </ThemeProvider>,
);
