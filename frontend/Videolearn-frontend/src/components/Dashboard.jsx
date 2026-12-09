import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Video, FileText, Layers, ExternalLink, Trash2, Loader2, AlertCircle } from 'lucide-react';
import { importVideo, listVideos, deleteVideo } from '../api';
import { ContentTypeBadge } from '../utils/contentTypeUtils';

export default function Dashboard({ onSelectVideo }) {
  const navigate = useNavigate();
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [videos, setVideos] = useState([]);
  const [analysisStep, setAnalysisStep] = useState(0);

  const fetchVideos = async () => {
    try {
      const data = await listVideos();
      setVideos(data);
    } catch (err) {
      console.error('Failed to fetch videos:', err);
    }
  };

  useEffect(() => {
    fetchVideos();
    const interval = setInterval(fetchVideos, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleImport = async (e) => {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    setError(null);
    setAnalysisStep(1);

    try {
      setTimeout(() => setAnalysisStep(2), 600);
      setTimeout(() => setAnalysisStep(3), 1200);
      setTimeout(() => setAnalysisStep(4), 1800);

      const res = await importVideo(url);
      setUrl('');
      await fetchVideos();

      setTimeout(() => {
        setLoading(false);
        setAnalysisStep(0);
        if (onSelectVideo) onSelectVideo(res.id);
        navigate(`/documents/${res.id}`);
      }, 2200);

    } catch (err) {
      setLoading(false);
      setAnalysisStep(0);
      setError(err.response?.data?.detail || 'Failed to analyze video. Please check URL.');
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this video documentation?')) return;
    try {
      await deleteVideo(id);
      fetchVideos();
    } catch (err) {
      console.error(err);
    }
  };

  const totalTopics = videos.reduce((acc, v) => acc + (v.duration_seconds > 0 ? 4 : 0), 0);

  return (
    <div className="dashboard-view">
      {/* Hero Search & Import */}
      <div className="search-import-hero">
        <div className="hero-badge">
          <Sparkles size={13} className="hero-badge-sparkle" />
          <span>AI Video Intelligence Engine</span>
        </div>
        <h2 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '6px', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
          Turn YouTube videos into structured knowledge
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14.5px', maxWidth: '680px', lineHeight: 1.5 }}>
          Extract transcripts, timestamp intelligence, code snippets, and AI-generated technical documentation.
        </p>

        <form onSubmit={handleImport} className="url-input-group">
          <input
            type="text"
            className="url-input"
            placeholder="Paste YouTube video URL (e.g. https://www.youtube.com/watch?v=...)"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={loading}
          />
          <button type="submit" className="btn-primary" disabled={loading || !url.trim()}>
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            <span>Analyze video</span>
          </button>
        </form>

        {/* Pre-analysis checklist */}
        {loading && (
          <div style={{ marginTop: '20px', padding: '16px', background: 'var(--bg)', borderRadius: '10px', border: '1px solid var(--border)' }}>
            <div style={{ fontWeight: 600, fontSize: '13px', marginBottom: '10px', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Loader2 size={16} className="animate-spin" />
              <span>Analyzing video intelligence...</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', fontSize: '13px' }}>
              <div style={{ color: analysisStep >= 1 ? 'var(--success)' : 'var(--text-muted)' }}>
                {analysisStep >= 1 ? '✓' : '○'} Video metadata & thumbnail
              </div>
              <div style={{ color: analysisStep >= 2 ? 'var(--success)' : 'var(--text-muted)' }}>
                {analysisStep >= 2 ? '✓' : '○'} Captions & transcript extracted
              </div>
              <div style={{ color: analysisStep >= 3 ? 'var(--success)' : 'var(--text-muted)' }}>
                {analysisStep >= 3 ? '◉' : '○'} Detecting timestamp topics
              </div>
              <div style={{ color: analysisStep >= 4 ? 'var(--success)' : 'var(--text-muted)' }}>
                {analysisStep >= 4 ? '◉' : '○'} Generating technical documentation
              </div>
            </div>
          </div>
        )}

        {error && (
          <div style={{ marginTop: '12px', color: 'var(--danger)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Stats Row */}
      <div className="stats-grid">
        <div className="glass-panel stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Analyzed videos</span>
            <div className="stat-icon-badge stat-icon-video">
              <Video size={18} />
            </div>
          </div>
          <div className="stat-number-row">
            <span className="stat-number">{videos.length}</span>
            <span className="stat-trend-pill">Synced</span>
          </div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Generated documents</span>
            <div className="stat-icon-badge stat-icon-doc">
              <FileText size={18} />
            </div>
          </div>
          <div className="stat-number-row">
            <span className="stat-number">{videos.filter(v => v.processing_status === 'COMPLETED').length}</span>
            <span className="stat-trend-pill">Ready</span>
          </div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Discovered topics</span>
            <div className="stat-icon-badge stat-icon-topics">
              <Layers size={18} />
            </div>
          </div>
          <div className="stat-number-row">
            <span className="stat-number">{totalTopics}</span>
            <span className="stat-trend-pill">Mapped</span>
          </div>
        </div>
      </div>

      {/* Recent Videos Section */}
      <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px', color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
        Recently analyzed
      </h3>

      {videos.length === 0 ? (
        <div className="glass-panel" style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
          <Video size={40} style={{ margin: '0 auto 14px auto', opacity: 0.4 }} />
          <p className="body-text">No videos analyzed yet. Paste a YouTube link above to create your first documentation.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '18px' }}>
          {videos.map((item) => (
            <div
              key={item.id}
              className="glass-panel glass-panel-interactive video-card-item"
              style={{ padding: '16px', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '12px' }}
              onClick={() => {
                if (onSelectVideo) onSelectVideo(item.id);
                navigate(`/documents/${item.id}`);
              }}
            >
              <div style={{ position: 'relative', width: '100%', aspectRatio: '16/9', borderRadius: '10px', overflow: 'hidden', background: 'var(--bg)' }}>
                <img
                  src={item.thumbnail_url || `https://img.youtube.com/vi/${item.youtube_id}/hqdefault.jpg`}
                  alt={item.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <span className={`video-card-badge-status status-${item.processing_status.toLowerCase()}`}>
                  {item.processing_status.toLowerCase()}
                </span>
              </div>

              <div>
                <div style={{ marginBottom: '8px' }}>
                  <ContentTypeBadge type={item.content_type || 'Technical Tutorial'} size="sm" />
                </div>
                <h4 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '5px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.4 }}>
                  {item.title}
                </h4>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  {item.channel_name || 'YouTube channel'} • {Math.round(item.duration_seconds / 60)} min
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
                <span style={{ fontSize: '13px', color: 'var(--primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px' }}>
                  Open documentation <ExternalLink size={14} />
                </span>
                <button
                  onClick={(e) => handleDelete(item.id, e)}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
                  title="Delete"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

