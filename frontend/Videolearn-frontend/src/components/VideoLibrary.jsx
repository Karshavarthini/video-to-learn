import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Video, ExternalLink, Trash2, RotateCw, Search, Filter, Sparkles } from 'lucide-react';
import { listVideos, deleteVideo, reanalyzeVideo } from '../api';
import { CONTENT_TYPES, ContentTypeBadge } from '../utils/contentTypeUtils';

export default function VideoLibrary({ onSelectVideo }) {
  const navigate = useNavigate();
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const fetchVideos = async () => {
    try {
      setLoading(true);
      const data = await listVideos();
      setVideos(data);
    } catch (err) {
      console.error('Failed to fetch video library:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVideos();
  }, []);

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this video from library?')) return;
    try {
      await deleteVideo(id);
      fetchVideos();
    } catch (err) {
      console.error(err);
    }
  };

  const handleReanalyze = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Re-analyze this video? This will re-fetch YouTube captions and re-generate AI documentation.')) return;
    try {
      await reanalyzeVideo(id);
      fetchVideos();
    } catch (err) {
      console.error(err);
      alert('Failed to trigger re-analysis.');
    }
  };

  const filteredVideos = videos.filter((item) => {
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (item.channel_name && item.channel_name.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === 'ALL' || item.processing_status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="dashboard-view">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 500, color: 'var(--text-primary)' }}>Video library</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            Browse, search, and manage all your ingested YouTube video documentations.
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '280px' }}>
            <Search size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="url-input"
              placeholder="Search by video title or channel name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '40px', width: '100%' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            <Filter size={16} style={{ color: 'var(--text-muted)', marginRight: '4px' }} />
            {[
              { id: 'ALL', label: 'All Status' },
              { id: 'COMPLETED', label: 'Completed' },
              { id: 'PROCESSING', label: 'Processing' },
              { id: 'FAILED', label: 'Failed' }
            ].map((st) => (
              <button
                key={st.id}
                onClick={() => setStatusFilter(st.id)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: 400,
                  border: '1px solid',
                  cursor: 'pointer',
                  borderColor: statusFilter === st.id ? 'var(--primary)' : 'var(--border)',
                  background: statusFilter === st.id ? 'var(--secondary-soft)' : 'var(--surface)',
                  color: statusFilter === st.id ? 'var(--secondary)' : 'var(--text-secondary)'
                }}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Videos Grid */}
      {loading ? (
        <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          <Sparkles size={32} className="animate-spin" style={{ color: 'var(--primary)', margin: '0 auto 12px auto' }} />
          <p className="body-text">Loading your video library...</p>
        </div>
      ) : filteredVideos.length === 0 ? (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
          <Video size={36} style={{ margin: '0 auto 12px auto', opacity: 0.5 }} />
          <p className="body-text">No videos found matching your filter criteria.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
          {filteredVideos.map((item) => (
            <div
              key={item.id}
              className="glass-panel glass-panel-interactive"
              style={{ padding: '16px', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '12px' }}
              onClick={() => {
                if (onSelectVideo) onSelectVideo(item.id);
                navigate(`/documents/${item.id}`);
              }}
            >
              <div style={{ position: 'relative', width: '100%', aspectRatio: '16/9', borderRadius: '8px', overflow: 'hidden', background: 'var(--bg)' }}>
                <img
                  src={item.thumbnail_url || `https://img.youtube.com/vi/${item.youtube_id}/hqdefault.jpg`}
                  alt={item.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <span className={`status-pill status-${item.processing_status.toLowerCase()}`} style={{ position: 'absolute', top: '10px', right: '10px' }}>
                  {item.processing_status.toLowerCase()}
                </span>
              </div>

              <div>
                <div style={{ marginBottom: '6px' }}>
                  <ContentTypeBadge type={item.content_type || 'Technical Tutorial'} size="sm" />
                </div>
                <h4 style={{ fontSize: '15px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '4px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {item.title}
                </h4>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  {item.channel_name || 'YouTube channel'} • {Math.round(item.duration_seconds / 60)} min
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '10px', borderTop: '1px solid var(--border)' }}>
                <span style={{ fontSize: '13px', color: 'var(--primary)', fontWeight: 400, display: 'flex', alignItems: 'center', gap: '4px' }}>
                  Open documentation <ExternalLink size={14} />
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    onClick={(e) => handleReanalyze(item.id, e)}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
                    title="Re-analyze video intelligence"
                  >
                    <RotateCw size={16} className={item.processing_status === 'PROCESSING' ? 'animate-spin' : ''} />
                  </button>
                  <button
                    onClick={(e) => handleDelete(item.id, e)}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
                    title="Delete video"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

