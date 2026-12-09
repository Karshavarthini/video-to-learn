import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  AnimatedDashboard,
  AnimatedVideo,
  AnimatedBookOpen,
  AnimatedFileText,
  AnimatedSettings,
  AnimatedSun,
  AnimatedMoon,
  AnimatedPanelToggle
} from './icons/AnimatedSidebarIcons';
import { YoutubetolearnLogoIcon } from './icons/YoutubetolearnLogo';

export default function Sidebar({ isCollapsed, setIsCollapsed }) {
  const navigate = useNavigate();
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header-row">
        <div 
          className="sidebar-logo" 
          onClick={() => navigate('/')} 
          title="Youtubetolearn"
        >
          <div className="sidebar-logo-badge">
            <YoutubetolearnLogoIcon size={24} />
          </div>
          {!isCollapsed && <span className="logo-brand-text">Youtubetolearn</span>}
        </div>
        
        <button 
          className="sidebar-toggle-btn"
          onClick={() => setIsCollapsed(!isCollapsed)}
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <AnimatedPanelToggle isCollapsed={isCollapsed} size={15} />
        </button>
      </div>

      {!isCollapsed && <div className="sidebar-section-title">Workspace</div>}
      <NavLink 
        to="/" 
        end
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        title="Dashboard"
      >
        <AnimatedDashboard size={18} />
        {!isCollapsed && <span>Dashboard</span>}
      </NavLink>
      <NavLink 
        to="/videos" 
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        title="Video library"
      >
        <AnimatedVideo size={18} />
        {!isCollapsed && <span>Video library</span>}
      </NavLink>

      {!isCollapsed && <div className="sidebar-section-title">Knowledge</div>}
      <NavLink 
        to="/videotobook" 
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        title="Video to Book"
      >
        <AnimatedBookOpen size={18} />
        {!isCollapsed && <span>Video to Book</span>}
      </NavLink>
      <NavLink 
        to="/documents" 
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        title="Documentation"
      >
        <AnimatedFileText size={18} />
        {!isCollapsed && <span>Documentation</span>}
      </NavLink>

      <div style={{ marginTop: 'auto' }}>
        {!isCollapsed && <div className="sidebar-section-title">Preferences</div>}
        <NavLink 
          to="/settings" 
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          title="Settings"
          style={{ marginBottom: '8px' }}
        >
          <AnimatedSettings size={18} />
          {!isCollapsed && <span>Settings</span>}
        </NavLink>

        <button 
          className="theme-toggle-btn"
          onClick={toggleTheme}
          title={theme === 'dark' ? "Switch to light theme" : "Switch to dark theme"}
        >
          {theme === 'dark' ? <AnimatedSun size={16} /> : <AnimatedMoon size={16} />}
          {!isCollapsed && <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>}
        </button>
      </div>
    </aside>
  );
}

