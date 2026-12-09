import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  BookOpen, Download, Search, Sparkles, Clock, Layers, 
  RefreshCw, Eye, BookMarked 
} from 'lucide-react';
import { listVideos, getVideoDetail, getExportUrl } from '../api';
import BookReaderModal from './BookReaderModal';
import BookCoverCard from './BookCoverCard';

export default function VideoToBookView({ isSidebarCollapsed, setIsSidebarCollapsed }) {
  const { id: routeVideoId } = useParams();
  const navigate = useNavigate();
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal reader state
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedDocData, setSelectedDocData] = useState(null);
  const [loadingReader, setLoadingReader] = useState(false);

  useEffect(() => {
    fetchVideoBooks();
  }, []);

  useEffect(() => {
    if (routeVideoId) {
      handleOpenReader({ id: routeVideoId });
    }
  }, [routeVideoId]);

  const fetchVideoBooks = async () => {
    try {
      setLoading(true);
      const data = await listVideos();
      const completed = (data || []).filter(v => v.processing_status === 'COMPLETED' || v.has_document);
      setVideos(completed.length > 0 ? completed : data || []);
    } catch (err) {
      console.error(err);
      setError('Failed to load video books library.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenReader = async (video) => {
    try {
      setSelectedVideo(video);
      setLoadingReader(true);
      const detailData = await getVideoDetail(video.id);
      setSelectedDocData(detailData);
    } catch (err) {
      console.error('Failed to fetch book detail:', err);
      alert('Could not load complete book details.');
    } finally {
      setLoadingReader(false);
    }
  };

  const filteredVideos = videos.filter(v => 
    v.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.channel_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="dashboard-view videotobook-container" style={{ padding: '32px 40px', maxWidth: '1400px', margin: '0 auto', overflowY: 'auto', flex: 1, width: '100%', height: '100%' }}>
      
      {/* Top Header Banner */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '32px',
        gap: '20px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--primary)',
              border: '2px solid #000000',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff'
            }}>
              <BookOpen size={22} />
            </div>
            <div>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Youtubetolearn Engine
              </span>
              <h1 className="display-title" style={{ margin: 0 }}>
                Video to Book Library
              </h1>
            </div>
          </div>
          <p className="body-text" style={{ margin: 0, maxWidth: '650px' }}>
            Transform video lectures and technical crash courses into structured, publication-grade technical books with executive summaries, topic roadmaps, and code notes.
          </p>
        </div>

        {/* Stats Summary Card with Black Border */}
        <div style={{
          display: 'flex',
          gap: '20px',
          padding: '14px 22px',
          background: 'var(--surface)',
          border: '2px solid #000000',
          borderRadius: 'var(--radius-md)',
          boxShadow: '0 4px 10px rgba(0, 0, 0, 0.3)'
        }}>
          <div style={{ textAlign: 'center', paddingRight: '20px', borderRight: '1.5px solid #000000' }}>
            <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--primary)' }}>{videos.length}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Total Books</div>
          </div>
          <div style={{ textAlign: 'center', paddingRight: '20px', borderRight: '1.5px solid #000000' }}>
            <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--secondary)' }}>
              {Math.round(videos.reduce((acc, v) => acc + (v.duration_seconds || 0), 0) / 60)} Mins
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Knowledge Time</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--success)' }}>PDF / Book</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Export Ready</div>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '28px',
        gap: '16px',
        flexWrap: 'wrap'
      }}>
        <div style={{
          position: 'relative',
          flex: '1',
          maxWidth: '480px'
        }}>
          <Search size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            placeholder="Search books by title, topic, or channel..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 14px 10px 42px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface)',
              border: '2px solid #000000',
              color: 'var(--text-primary)',
              fontSize: '14px',
              outline: 'none'
            }}
          />
        </div>

        <button 
          onClick={fetchVideoBooks}
          className="btn-glass"
          style={{
            padding: '9px 16px',
            fontSize: '13.5px'
          }}
        >
          <RefreshCw size={15} /> Refresh Library
        </button>
      </div>

      {/* Main Grid View */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-secondary)' }}>
          <RefreshCw size={32} className="spin-animation" style={{ marginBottom: '16px', color: 'var(--primary)' }} />
          <p className="body-text">Synthesizing technical book catalog...</p>
        </div>
      ) : filteredVideos.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          background: 'var(--surface)',
          border: '2px dashed #000000',
          borderRadius: 'var(--radius-md)'
        }}>
          <BookMarked size={48} style={{ color: 'var(--text-muted)', marginBottom: '16px' }} />
          <h3 style={{ margin: '0 0 8px 0', color: 'var(--text-primary)' }}>No Video Books Found</h3>
          <p className="body-text">
            {searchQuery ? 'Try adjusting your search criteria.' : 'Import a YouTube video from the dashboard to generate your first technical book!'}
          </p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
          gap: '24px'
        }}>
          {filteredVideos.map((video) => {
            const pdfUrl = getExportUrl(video.id, 'pdf');
            return (
              <BookCoverCard 
                key={video.id}
                video={video}
                brand="YOUTUBETOLEARN"
                topic={video.title}
                mode="card"
                pdfUrl={pdfUrl}
                onReadBook={handleOpenReader}
              />
            );
          })}
        </div>
      )}

      {/* Interactive Book Reader Modal */}
      {selectedVideo && (
        <BookReaderModal 
          video={selectedVideo}
          documentData={selectedDocData}
          isSidebarCollapsed={isSidebarCollapsed}
          setIsSidebarCollapsed={setIsSidebarCollapsed}
          onClose={() => {
            setSelectedVideo(null);
            setSelectedDocData(null);
            if (routeVideoId) navigate('/videotobook');
          }}
        />
      )}

    </div>
  );
}
