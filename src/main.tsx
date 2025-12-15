import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
import './App.css';

import Layout from './components/Layout';
import App from './App';
import NewsListPage from './pages/NewsListPage';
import RulesPage from './pages/RulesPage';
import AlertsPage from './pages/AlertsPage';
import ChatbotPage from './pages/ChatbotPage';
import VerificationPage from './pages/VerificationPage';
import ReportsPage from './pages/ReportsPage';
import ProfilePage from './pages/ProfilePage';

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<App />} />
        <Route path="/news" element={<NewsListPage />} />
        <Route path="/rules" element={<RulesPage />} />
        <Route path="/alerts" element={<AlertsPage />} />
        <Route path="/chatbot" element={<ChatbotPage />} />
        <Route path="/verification" element={<VerificationPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>
    </Routes>
  </BrowserRouter>
);
