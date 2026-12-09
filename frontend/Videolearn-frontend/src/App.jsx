import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import VideoLibrary from './components/VideoLibrary';
import DocumentationList from './components/DocumentationList';
import SettingsView from './components/SettingsView';
import DocumentationViewer from './components/DocumentationViewer';
import VideoToBookView from './components/VideoToBookView';

export default function App() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <div className="app-container">
      <Sidebar 
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
      />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/dashboard" element={<Navigate to="/" replace />} />
          
          <Route path="/videos" element={<VideoLibrary />} />
          <Route path="/videos/:id" element={<DocumentationViewer isSidebarCollapsed={isSidebarCollapsed} setIsSidebarCollapsed={setIsSidebarCollapsed} />} />
          
          <Route path="/videotobook" element={<VideoToBookView isSidebarCollapsed={isSidebarCollapsed} setIsSidebarCollapsed={setIsSidebarCollapsed} />} />
          <Route path="/videotobook/:id" element={<VideoToBookView isSidebarCollapsed={isSidebarCollapsed} setIsSidebarCollapsed={setIsSidebarCollapsed} />} />

          <Route path="/documents" element={<DocumentationList />} />
          <Route path="/documentation" element={<Navigate to="/documents" replace />} />
          <Route path="/documents/:id" element={<DocumentationViewer isSidebarCollapsed={isSidebarCollapsed} setIsSidebarCollapsed={setIsSidebarCollapsed} />} />
          
          <Route path="/settings" element={<SettingsView />} />
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

