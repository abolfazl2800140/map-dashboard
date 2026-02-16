import React from "react";
import { Outlet } from "react-router-dom";
import MainSidebar from "./MainSidebar";
import "./Layout.css";

const Layout: React.FC = () => {
  return (
    <div className="app-layout">
      <MainSidebar />
      <div className="main-content">
        <Outlet />
      </div>
    </div>
  );
};

export default Layout;
