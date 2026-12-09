import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, ExternalLink, Sparkles, Filter } from 'lucide-react';
import { listVideos, getVideoDetail } from '../api';
import { CONTENT_TYPES, ContentTypeBadge } from '../utils/contentTypeUtils';

export default function DocumentationList({ onSelectVideo }) {
  const navigate = useNavigate();
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  useEffect(() => {
    const fetchAllDocs = async () => {
      try {
        setLoading(true);
        const videos = await listVideos();
        const completed = videos.filter((v) => v.processing_status === 'COMPLETED');
        
        const details = await Promise.all(
          completed.map(async (v) => {
            try {
              return await getVideoDetail(v.id);
            } catch {
              return null;
            }
          })
        );
        
        setDocs(details.filter(Boolean));
      } catch (err) {
        console.error('Failed to load documentation list:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAllDocs();
  }, []);

  const filteredDocs = docs.filter((item) => {
    const type = item.content_type || item.document?.content_type || 'Technical Tutorial';
    return selectedCategory === 'ALL' || type === selectedCategory;
  });

  return (
    <div className="dashboard-view">
      <div style={{ marginBottom: '24px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 500, color: 'var(--text-primary)' }}>Master documentation library</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
          Browse all generated technical documentations, executive summaries, and takeaways across 9 content categories.
        </p>

        {/* Category Filter Chips */}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center', marginTop: '16px' }}>
          <Filter size={14} style={{ color: 'var(--text-muted)', marginRight: '4px' }} />
          {CONTENT_TYPES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              style={{
                padding: '5px 12px',
                borderRadius: '12px',
                fontSize: '12px',
                fontWeight: 400,
                border: '1px solid',
                cursor: 'pointer',
                borderColor: selectedCategory === cat ? 'var(--primary)' : 'var(--border)',
                background: selectedCategory === cat ? 'var(--primary-soft, rgba(14, 165, 233, 0.15))' : 'var(--surface)',
                color: selectedCategory === cat ? 'var(--primary)' : 'var(--text-secondary)'
              }}
            >
              {cat === 'ALL' ? 'All Documentations' : cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          <Sparkles size={32} className="animate-spin" style={{ color: 'var(--primary)', margin: '0 auto 12px auto' }} />
          <p className="body-text">Loading documentation knowledge base...</p>
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
          <FileText size={36} style={{ margin: '0 auto 12px auto', opacity: 0.5 }} />
          <p className="body-text">No documentations available matching category filter. Process a YouTube video to generate documentations.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {filteredDocs.map((item) => (
            <div
              key={item.id}
              className="glass-panel glass-panel-interactive"
              style={{ padding: '20px', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '12px' }}
              onClick={() => {
                if (onSelectVideo) onSelectVideo(item.id);
                navigate(`/documents/${item.id}`);
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px' }}>
                <div>
                  <div style={{ marginBottom: '6px' }}>
                    <ContentTypeBadge type={item.content_type || item.document?.content_type || 'Technical Tutorial'} size="sm" />
                  </div>
                  <h3 style={{ fontSize: '16px', fontWeight: 500, color: 'var(--text-primary)' }}>{item.title}</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    {item.channel_name} • {Math.round(item.duration_seconds / 60)} min • {item.topics?.length || 0} topics
                  </p>
                </div>
                
                <button className="btn-outline" style={{ padding: '6px 14px', fontSize: '13px', flexShrink: 0 }}>
                  <ExternalLink size={14} /> Open document
                </button>
              </div>

              {item.document?.executive_summary && (
                <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '8px', padding: '14px' }}>
                  <div style={{ fontWeight: 500, fontSize: '13px', color: 'var(--primary)', marginBottom: '6px' }}>
                    Executive summary
                  </div>
                  <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                    {item.document.executive_summary}
                  </p>
                </div>
              )}

              {item.document?.main_takeaway && (
                <div style={{ background: 'var(--secondary-soft)', borderLeft: '3px solid var(--secondary)', padding: '12px 16px', borderRadius: '4px' }}>
                  <span style={{ fontWeight: 500, fontSize: '13px', color: 'var(--secondary)' }}>Main takeaway: </span>
                  <span style={{ fontSize: '14px', color: 'var(--text-primary)' }}>{item.document.main_takeaway}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

