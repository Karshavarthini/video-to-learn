import React, { useState, useEffect } from 'react';
import { 
  X, Download, FileText, CheckCircle2, Sparkles, BookOpen, Clock, 
  Layers, Play, Terminal, CheckCircle, Maximize2, Minimize2
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { getExportUrl } from '../api';
import { TopicDisc, Emblem } from './BookCoverCard';
import { YoutubetolearnLogoIcon } from './icons/YoutubetolearnLogo';

export default function BookReaderModal({ video, documentData, onClose, isSidebarCollapsed, setIsSidebarCollapsed }) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [wasSidebarCollapsedState] = useState(() => isSidebarCollapsed);

  useEffect(() => {
    // Auto collapse sidebar when opening book reader to maximize reading width
    if (setIsSidebarCollapsed) {
      setIsSidebarCollapsed(true);
    }
    return () => {
      // Restore previous sidebar collapse state on exit
      if (setIsSidebarCollapsed && wasSidebarCollapsedState !== undefined) {
        setIsSidebarCollapsed(wasSidebarCollapsedState);
      }
    };
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      const elem = document.documentElement;
      if (elem.requestFullscreen) {
        elem.requestFullscreen().catch(() => {});
      }
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  if (!video) return null;

  const docObj = documentData?.document || documentData?.doc || documentData;
  
  const keyConcepts = docObj?.key_concepts && docObj.key_concepts.length > 0 
    ? docObj.key_concepts 
    : docObj?.key_concepts_json?.key_concepts || [];

  const viewerOutcomes = docObj?.viewer_outcomes && docObj.viewer_outcomes.length > 0
    ? docObj.viewer_outcomes
    : [
        "Understand the core API concepts (client-server model, HTTP methods, routes, parameters, status codes) using real-world analogies.",
        "Be able to install and initialize a FastAPI project using uv, create a basic app, and run it on a custom host/port.",
        "Implement GET and POST endpoints with path parameters and query parameters.",
        "Apply Pydantic-based request/response models with field-level validation and return validated data with correct types.",
        "Handle errors gracefully using HTTPException with appropriate status codes and inspect requests/responses via Postman and browser dev tools."
      ];

  const topics = documentData?.topics || [];
  const durationMins = Math.round((video.duration_seconds || 0) / 60);

  const formatTimestamp = (sec) => {
    if (!sec && sec !== 0) return '0:00';
    if (typeof sec === 'string' && sec.includes(':')) return sec;
    const num = Number(sec) || 0;
    const mins = Math.floor(num / 60);
    const secs = Math.floor(num % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };



  const pdfUrl = getExportUrl(video.id, 'pdf');

  const displayConcepts = keyConcepts.length > 0 ? keyConcepts : [
    { title: "API as a Waiter in a Hotel", description: "An API acts like a waiter: the guest (client/frontend) places an order (request), the waiter (API) delivers it to the chef (backend), and brings back the food (response). This clarifies request/response flow.", timestamp_seconds: 84 },
    { title: "Automatic OpenAPI/Swagger UI", description: "FastAPI automatically generates interactive API documentation at /docs (Swagger UI) and /openapi.json, allowing developers to test endpoints directly from the browser.", timestamp_seconds: 312 },
    { title: "Modern Dev Environment with uv", description: "uv is a fast Python package installer and virtual environment manager. Using uv init, uv venv, and uv run streamlines setup and ensures reproducible environments.", timestamp_seconds: 389 },
    { title: "HTTP Methods (CRUD)", description: "GET (retrieve data), POST (create), PUT (update), DELETE (remove). These are the four core HTTP methods used in RESTful APIs to perform CRUD operations.", timestamp_seconds: 607 },
    { title: "Path vs Query Parameters", description: "Path parameters are part of the URL path, while query parameters follow '?' and are key-value pairs. Path params are required and typed; query params are optional.", timestamp_seconds: 1020 },
    { title: "Pydantic Model Validation", description: "Pydantic enforces data types and constraints at runtime. Invalid data triggers automatic 422 Unprocessable Entity responses, ensuring robust input validation.", timestamp_seconds: 1570 },
    { title: "HTTP Status Codes", description: "200 (OK), 201 (Created), 422 (Validation Error), 404 (Not Found). Using correct status codes is essential for RESTful semantics and client-side handling.", timestamp_seconds: 1810 },
    { title: "HTTPException for Custom Errors", description: "FastAPI's HTTPException allows raising explicit HTTP errors with custom messages, enabling precise error handling and better client feedback.", timestamp_seconds: 1920 }
  ];

  const displaySpecifications = [
    { spec: "Instructor / Author", value: video.channel_name || "N/A" },
    { spec: "Total Lecture Duration", value: `${durationMins} Minutes (${video.duration_seconds || 0} seconds)` },
    { spec: "Curriculum Topics", value: `${topics.length} Chapters` },
    { spec: "Verified Concepts", value: `${displayConcepts.length} Architectural Models` },
    { spec: "Content Classification", value: video.content_type || "Technical Tutorial" },
    { spec: "Synthesis Engine", value: "YouTubeToLearn AI Document Synthesis" }
  ];



  const markdownComponents = {
    table: ({ node, ...props }) => (
      <div className="table-responsive-container">
        <table {...props} />
      </div>
    )
  };

  return (
    <div className="book-modal-overlay" style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(5, 8, 15, 0.94)',
      backdropFilter: 'blur(12px)',
      zIndex: 9999,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: isFullscreen ? '0' : '20px'
    }}>
      <div className="book-modal-container glass-panel" style={{
        width: '100%',
        maxWidth: isFullscreen ? '100vw' : '1280px',
        height: isFullscreen ? '100vh' : '95vh',
        backgroundColor: '#0F172A',
        border: isFullscreen ? 'none' : '1px solid rgba(255, 255, 255, 0.12)',
        color: 'var(--text-primary)',
        borderRadius: isFullscreen ? '0px' : '20px',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: isFullscreen ? 'none' : '0 30px 60px -12px rgba(0, 0, 0, 0.95), 0 0 30px rgba(99, 102, 241, 0.15)',
        overflow: 'hidden'
      }}>
        
        {/* Modal Top Control Bar */}
        <div style={{
          padding: '14px 24px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(15, 23, 42, 0.95)',
          backdropFilter: 'blur(10px)',
          gap: '16px',
          flexWrap: 'wrap'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              boxShadow: '0 4px 12px rgba(99, 102, 241, 0.4)',
              flexShrink: 0
            }}>
              <BookOpen size={22} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="pop-gradient-text" style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Youtubetolearn Book Reader
                </span>
                <span className="badge-pop-primary" style={{ fontSize: '10px', padding: '2px 8px' }}>
                  Publication Grade
                </span>
              </div>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#F8FAFC', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {video.title}
              </h3>
            </div>
          </div>

          {/* Action Buttons: ONLY Export PDF, Full Screen, Close */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
            {/* 1. Export PDF */}
            <a 
              href={pdfUrl} 
              target="_blank" 
              rel="noreferrer" 
              download
              className="btn-primary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 16px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #2457D6 0%, #1D46B5 100%)',
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: 700,
                textDecoration: 'none',
                boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 4px 14px rgba(36, 87, 214, 0.35)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                cursor: 'pointer'
              }}
            >
              <Download size={15} />
              Export PDF
            </a>

            {/* 2. Full Screen Toggle */}
            <button 
              onClick={toggleFullscreen}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '10px',
                background: isFullscreen ? 'rgba(99, 102, 241, 0.25)' : 'rgba(30, 41, 59, 0.7)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                color: isFullscreen ? '#A5B4FC' : '#CBD5E1',
                fontSize: '13px',
                fontWeight: 600,
                border: isFullscreen ? '1px solid rgba(165, 180, 252, 0.35)' : '1px solid rgba(255, 255, 255, 0.12)',
                boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 2px 6px rgba(0, 0, 0, 0.2)',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              title={isFullscreen ? "Exit full screen" : "Full screen"}
            >
              {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              <span>{isFullscreen ? 'Exit Full Screen' : 'Full Screen'}</span>
            </button>

            {/* 3. Close */}
            <button 
              onClick={onClose}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'rgba(30, 41, 59, 0.7)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                color: '#94A3B8',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 2px 6px rgba(0, 0, 0, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              title="Close reader"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable A4 Studio Workspace Body */}
        <div className="a4-workspace" style={{ flex: 1, overflowY: 'auto' }}>

            {/* SECTION 1: OFFICIAL BRAND BOOK COVER (FIRST PAGE) */}
            <div 
              id="sec-1" 
              className="a4-sheet book-cover-firstpage"
              style={{
                background: 'radial-gradient(ellipse at 72% 42%, rgba(247, 223, 30, 0.12) 0%, rgba(23, 28, 69, 0.95) 45%, #070914 100%)',
                backgroundColor: '#070914',
                color: '#F6F1E4',
                border: '1.5px solid rgba(247, 223, 30, 0.35)',
                borderRadius: '16px',
                padding: '40px 48px 36px 64px',
                minHeight: '880px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: '0 25px 60px -10px rgba(0, 0, 0, 0.8), 0 0 35px rgba(247, 223, 30, 0.1)',
                position: 'relative',
                overflow: 'hidden',
                fontFamily: "'Space Grotesk', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif"
              }}
            >
              {/* Hardcover Spine Binding: Gold Spine Ribbon */}
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                bottom: 0,
                width: '18px',
                background: 'linear-gradient(to right, #D4AF37 0%, #F7DF1E 50%, #B8860B 100%)',
                boxShadow: '2px 0 8px rgba(0,0,0,0.5)',
                zIndex: 3
              }} />
              <div style={{
                position: 'absolute',
                top: 0,
                left: '18px',
                bottom: 0,
                width: '2px',
                background: '#FF5A36',
                zIndex: 3
              }} />

              {/* Vertical Spine Title */}
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '26px',
                transform: 'translateY(-50%) rotate(-90deg)',
                transformOrigin: 'left center',
                whiteSpace: 'nowrap',
                fontSize: '9px',
                fontWeight: 800,
                letterSpacing: '0.22em',
                color: '#F7DF1E',
                opacity: 0.75,
                pointerEvents: 'none',
                zIndex: 2
              }}>
                {(video.title || "TECHNICAL BOOK").toUpperCase()} • YOUTUBETOLEARN • 2026
              </div>

              {/* Corner Registration Trim Dots */}
              <div style={{
                position: 'absolute',
                top: 18,
                right: 24,
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 4px)',
                gap: '5px',
                opacity: 0.4
              }}>
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} style={{ width: 4, height: 4, borderRadius: '50%', background: '#F7DF1E' }} />
                ))}
              </div>

              {/* Cover Content Container */}
              <div style={{ position: 'relative', zIndex: 2 }}>
                {/* Top Header Row */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingBottom: '16px',
                  marginBottom: '16px',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
                }}>
                  {/* Left: Official Youtubetolearn Wordmark & Press */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '8px',
                      background: '#F7DF1E',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 4px 12px rgba(247, 223, 30, 0.35)'
                    }}>
                      <Play size={20} fill="#0A0C1A" color="#0A0C1A" style={{ marginLeft: '2px' }} />
                    </div>
                    <div>
                      <div style={{
                        fontSize: '18px',
                        fontWeight: 900,
                        letterSpacing: '0.08em',
                        color: '#F6F1E4',
                        lineHeight: 1.15
                      }}>
                        YOUTUBETOLEARN
                      </div>
                      <div style={{
                        fontSize: '9.5px',
                        fontWeight: 700,
                        letterSpacing: '0.08em',
                        textTransform: 'uppercase',
                        color: '#9AA0C4',
                        marginTop: '2px'
                      }}>
                        TECHNICAL KNOWLEDGE PRESS • FIRST EDITION
                      </div>
                    </div>
                  </div>

                  {/* Right: Official Publication Seal Tag */}
                  <div style={{ textAlign: 'right' }}>
                    <div style={{
                      fontSize: '9.5px',
                      fontWeight: 800,
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase',
                      color: '#F7DF1E'
                    }}>
                      OFFICIAL PUBLICATION
                    </div>
                    <div style={{
                      fontSize: '9px',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      color: '#9AA0C4',
                      marginTop: '2px'
                    }}>
                      VERIFIED VOLUME • 2026
                    </div>
                  </div>
                </div>

                {/* Subtitle / Kicker */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                  <span style={{ fontSize: '10.5px', fontWeight: 800, letterSpacing: '0.14em', color: '#F7DF1E', textTransform: 'uppercase' }}>
                    A VISUAL GUIDE
                  </span>
                  <div style={{ width: '40px', height: '1.5px', background: '#F7DF1E', opacity: 0.6 }} />
                </div>

                {/* Big Dynamic Book Title (First word highlighted in Midnight Gold) */}
                <div style={{ marginBottom: '18px' }}>
                  <h1 style={{
                    margin: '0 0 10px 0',
                    fontSize: '38px',
                    lineHeight: 1.15,
                    fontWeight: 900,
                    letterSpacing: '-0.02em'
                  }}>
                    <span style={{ color: '#F7DF1E', marginRight: '10px' }}>
                      {(video.title || "Technical Documentation").split(' ')[0]}
                    </span>
                    <span style={{ color: '#F6F1E4' }}>
                      {(video.title || "").split(' ').slice(1).join(' ') || "Masterclass"}
                    </span>
                  </h1>

                  {/* Topic Pill Badges */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
                    {(topics && topics.length > 0 ? topics.slice(0, 3) : [{ title: "Foundations" }, { title: "Architecture" }, { title: "Workflows" }]).map((tp, idx) => (
                      <span key={idx} style={{
                        padding: '4px 12px',
                        borderRadius: '20px',
                        background: 'rgba(247, 223, 30, 0.08)',
                        border: '1px solid rgba(247, 223, 30, 0.35)',
                        color: '#F6F1E4',
                        fontSize: '11px',
                        fontWeight: 600,
                        letterSpacing: '0.02em'
                      }}>
                        {tp.title}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Centerpiece: Terminal Player Window with Mac Dots, Thumbnail (NO PLAY BUTTON IN MIDDLE), & Scrubber */}
                <div style={{
                  background: '#0A0C1A',
                  border: '1px solid rgba(247, 223, 30, 0.35)',
                  borderRadius: '12px',
                  boxShadow: '0 16px 36px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(247, 223, 30, 0.1)',
                  overflow: 'hidden',
                  marginBottom: '20px'
                }}>
                  {/* Title Bar */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 14px',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                    background: 'rgba(255, 255, 255, 0.03)'
                  }}>
                    <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#FF5F56', display: 'inline-block' }} />
                    <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#FFBD2E', display: 'inline-block' }} />
                    <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#27C93F', display: 'inline-block' }} />
                    <div style={{ marginLeft: '10px', fontSize: '11px', fontFamily: 'monospace', color: '#9AA0C4' }}>
                      <span>{video.youtube_id || video.id?.slice(0, 11) || 'video'}.mp4</span>
                      <span style={{ margin: '0 8px', color: '#F7DF1E' }}>→</span>
                      <span style={{ color: '#F6F1E4' }}>book.pdf</span>
                    </div>
                  </div>

                  {/* 16:9 Thumbnail (NO PLAY BUTTON OVERLAY IN THE MIDDLE) */}
                  <div style={{
                    position: 'relative',
                    width: '100%',
                    aspectRatio: '16 / 9',
                    maxHeight: '280px',
                    background: '#070914',
                    overflow: 'hidden'
                  }}>
                    {video.thumbnail_url ? (
                      <img 
                        src={video.thumbnail_url} 
                        alt={video.title || 'Video Cover Thumbnail'} 
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block'
                        }}
                      />
                    ) : (
                      <div style={{
                        width: '100%',
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: '#171C45',
                        color: '#9AA0C4',
                        gap: '10px'
                      }}>
                        <BookOpen size={40} style={{ color: '#F7DF1E' }} />
                        <span style={{ fontSize: '13px', fontWeight: 600 }}>Technical Knowledge Publication</span>
                      </div>
                    )}

                    {/* Duration pill in bottom right */}
                    {video.duration_seconds ? (
                      <div style={{
                        position: 'absolute',
                        bottom: '10px',
                        right: '12px',
                        padding: '3px 8px',
                        borderRadius: '4px',
                        background: 'rgba(0, 0, 0, 0.85)',
                        color: '#FFFFFF',
                        fontFamily: 'monospace',
                        fontSize: '11px',
                        fontWeight: 700
                      }}>
                        {formatTimestamp(video.duration_seconds)}
                      </div>
                    ) : null}
                  </div>

                  {/* Timeline Scrubber */}
                  <div style={{
                    padding: '8px 14px 10px 14px',
                    borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                    background: 'rgba(0, 0, 0, 0.4)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '10px', fontFamily: 'monospace', color: '#9AA0C4', marginBottom: '6px' }}>
                      <span>▶ 0:00</span>
                      <span>{topics.length || 16} chapters</span>
                      <span>{formatTimestamp(video.duration_seconds)}</span>
                    </div>
                    {/* Waveform Ticks */}
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: '16px' }}>
                      {Array.from({ length: 36 }).map((_, i) => {
                        const h = 5 + ((i * 7) % 5) * 2.2;
                        const isActive = i < 22;
                        return (
                          <div 
                            key={i} 
                            style={{ 
                              flex: 1, 
                              height: `${h}px`, 
                              borderRadius: '2px', 
                              background: isActive ? '#F7DF1E' : 'rgba(255, 255, 255, 0.2)' 
                            }} 
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 4-Metric Strip */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: '12px',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.07)',
                  marginBottom: '20px'
                }}>
                  <div>
                    <div style={{ fontSize: '8.5px', fontWeight: 800, color: '#9AA0C4', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      INSTRUCTOR / AUTHOR
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: 700, fontStyle: 'italic', color: '#F6F1E4', marginTop: '3px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {video.channel_name || 'Technical Masterclass'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '8.5px', fontWeight: 800, color: '#9AA0C4', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      LECTURE DURATION
                    </div>
                    <div style={{ fontSize: '17px', fontWeight: 900, color: '#F7DF1E', marginTop: '1px' }}>
                      {durationMins} <span style={{ fontSize: '11px', fontWeight: 600, color: '#9AA0C4' }}>min</span>
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '8.5px', fontWeight: 800, color: '#9AA0C4', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      CURRICULUM
                    </div>
                    <div style={{ fontSize: '17px', fontWeight: 900, color: '#F7DF1E', marginTop: '1px' }}>
                      {topics.length || 16} <span style={{ fontSize: '11px', fontWeight: 600, color: '#9AA0C4' }}>chapters</span>
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '8.5px', fontWeight: 800, color: '#9AA0C4', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      VERIFIED MODELS
                    </div>
                    <div style={{ fontSize: '17px', fontWeight: 900, color: '#F7DF1E', marginTop: '1px' }}>
                      {displayConcepts.length || 8} <span style={{ fontSize: '11px', fontWeight: 600, color: '#9AA0C4' }}>architectures</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Row: Editorial Synthesis Note + Verified Publication Circular Seal */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '24px',
                paddingTop: '16px',
                borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                position: 'relative',
                zIndex: 2
              }}>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontSize: '10.5px', lineHeight: 1.6, color: '#9AA0C4' }}>
                    <strong style={{ color: '#F6F1E4' }}>EDITORIAL SYNTHESIS • YOUTUBETOLEARN AI:</strong> Autonomously synthesized from a long-form technical video. Transforms video transcript audio, code demonstrations, and architectural patterns into an authoritative, publication-grade reference manual with timestamped video citations.
                  </p>
                </div>
                {/* Circular Verified Publication Seal */}
                <svg width="74" height="74" viewBox="0 0 120 120" style={{ flexShrink: 0 }}>
                  <circle cx="60" cy="60" r="56" fill="none" stroke="#F7DF1E" strokeWidth="1.4" strokeDasharray="4 6" opacity="0.6" />
                  <circle cx="60" cy="60" r="32" fill="#F7DF1E" />
                  <path d="M46 61 L56 71 L75 49" fill="none" stroke="#0A0C1A" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
                  <path id="seal-text-path-reader" d="M 60,60 m -44,0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0" fill="none" />
                  <text fill="#F6F1E4" fontSize="9.5" fontWeight="800" letterSpacing="0.16em">
                    <textPath href="#seal-text-path-reader" startOffset="0%">
                      VERIFIED VOLUME • 2026 • OFFICIAL PUBLICATION •
                    </textPath>
                  </text>
                </svg>
              </div>
            </div>

            {/* SECTION 2: CONTENT ROADMAP & SPECS */}
            <div id="sec-2" className="a4-sheet">
              <div className="a4-sheet-header">
                <span className="a4-header-tag">
                  <Layers size={12} /> SECTION 02 • CONTENT ROADMAP & SPECS
                </span>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748B' }}>
                  ARCHITECTURE ROADMAP
                </span>
              </div>

              {topics.length > 0 && (
                <div style={{ marginBottom: '36px' }}>
                  <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#0F172A', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Layers size={20} style={{ color: '#4F46E5' }} /> Content Roadmap & Topic Breakdown
                  </h2>
                  <div style={{
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)'
                  }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ background: '#0F172A', textAlign: 'left' }}>
                          <th style={{ padding: '12px 16px', fontSize: '12px', color: '#FFFFFF', textTransform: 'uppercase' }}>Module</th>
                          <th style={{ padding: '12px 16px', fontSize: '12px', color: '#FFFFFF', textTransform: 'uppercase' }}>Topic Title</th>
                          <th style={{ padding: '12px 16px', fontSize: '12px', color: '#FFFFFF', textTransform: 'uppercase' }}>Summary Description</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topics.map((t, idx) => (
                          <tr key={idx} style={{ borderBottom: idx === topics.length - 1 ? 'none' : '1px solid #F1F5F9', background: idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC' }}>
                            <td style={{ padding: '12px 16px', fontSize: '13px', fontWeight: 700, color: '#4F46E5', whiteSpace: 'nowrap' }}>
                              Ch {t.topic_order}
                            </td>
                            <td style={{ padding: '12px 16px', fontSize: '13px', fontWeight: 600, color: '#0F172A', whiteSpace: 'nowrap' }}>
                              {t.title}
                            </td>
                            <td style={{ padding: '12px 16px', fontSize: '13px', color: '#334155', lineHeight: 1.5 }}>
                              {t.summary}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#0F172A', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Terminal size={20} style={{ color: '#D97706' }} /> Technical Specifications & Parameters
                </h2>
                <div style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)'
                }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: '#4F46E5', textAlign: 'left' }}>
                        <th style={{ padding: '12px 16px', fontSize: '12px', color: '#FFFFFF', textTransform: 'uppercase' }}>Specification Item</th>
                        <th style={{ padding: '12px 16px', fontSize: '12px', color: '#FFFFFF', textTransform: 'uppercase' }}>Configured Value / Rule</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displaySpecifications.map((item, idx) => (
                        <tr key={idx} style={{ borderBottom: idx === displaySpecifications.length - 1 ? 'none' : '1px solid #F1F5F9', background: idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC' }}>
                          <td style={{ padding: '11px 16px', fontSize: '13px', fontWeight: 600, color: '#0F172A' }}>
                            {item.spec}
                          </td>
                          <td style={{ padding: '11px 16px', fontSize: '13px', color: '#0284C7', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                            {item.value}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="a4-sheet-footer">
                <span>Youtubetolearn Technical Book • Content Roadmap</span>
                <span>Section 2</span>
              </div>
            </div>

            {/* SECTION 3: EXECUTIVE SUMMARY & OUTCOMES */}
            <div id="sec-3" className="a4-sheet">
              <div className="a4-sheet-header">
                <span className="a4-header-tag">
                  <FileText size={12} /> SECTION 03 • EXECUTIVE SUMMARY
                </span>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748B' }}>
                  LEARNING SYNOPSIS
                </span>
              </div>

              {(docObj?.executive_summary || documentData?.executive_summary) && (
                <div style={{ marginBottom: '32px' }}>
                  <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#0F172A', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <FileText size={20} style={{ color: '#4F46E5' }} /> Executive Summary
                  </h2>
                  <div className="pop-card" style={{ fontSize: '15px', lineHeight: 1.75, color: '#334155' }}>
                    {docObj?.executive_summary || documentData?.executive_summary}
                  </div>
                </div>
              )}

              {(docObj?.main_takeaway || documentData?.main_takeaway) && (
                <div style={{ marginBottom: '32px' }}>
                  <div style={{
                    background: 'linear-gradient(135deg, #ECFDF5 0%, #EEF2FF 100%)',
                    border: '1px solid #A7F3D0',
                    borderRadius: '16px',
                    padding: '24px 28px'
                  }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#047857', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      🎯 Core Architectural Takeaway
                    </h3>
                    <p style={{ margin: 0, fontSize: '15px', color: '#1E293B', lineHeight: 1.7 }}>
                      {docObj?.main_takeaway || documentData?.main_takeaway}
                    </p>
                  </div>
                </div>
              )}

              {viewerOutcomes.length > 0 && (
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#0F172A', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <CheckCircle size={20} style={{ color: '#16A34A' }} /> Key Learning Outcomes Checklist
                  </h2>
                  <div className="pop-card">
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {viewerOutcomes.map((outcome, idx) => (
                        <li key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', fontSize: '14px', color: '#1E293B', lineHeight: 1.6 }}>
                          <CheckCircle2 size={18} style={{ color: '#16A34A', marginTop: '2px', flexShrink: 0 }} />
                          <span>{outcome}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <div className="a4-sheet-footer">
                <span>Youtubetolearn Technical Book • Executive Summary</span>
                <span>Section 3</span>
              </div>
            </div>

            {/* SECTION 4: MAIN TAKEAWAYS */}
            <div id="sec-4" className="a4-sheet">
              <div className="a4-sheet-header">
                <span className="a4-header-tag">
                  <Sparkles size={12} /> SECTION 04 • MAIN TAKEAWAYS
                </span>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748B' }}>
                  KEY CONCEPTS & TIMESTAMPS
                </span>
              </div>

              {(docObj?.main_takeaway || documentData?.main_takeaway) && (
                <div style={{ marginBottom: '32px' }}>
                  <div style={{
                    background: 'linear-gradient(135deg, #ECFDF5 0%, #EEF2FF 100%)',
                    border: '1px solid #A7F3D0',
                    borderRadius: '16px',
                    padding: '24px 28px'
                  }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#047857', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      🎯 Main Architectural Takeaway
                    </h3>
                    <p style={{ margin: 0, fontSize: '15px', color: '#1E293B', lineHeight: 1.7 }}>
                      {docObj?.main_takeaway || documentData?.main_takeaway}
                    </p>
                  </div>
                </div>
              )}

              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#0F172A', marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Sparkles size={20} style={{ color: '#4F46E5' }} /> Key Concepts & Watch Timestamps ({displayConcepts.length})
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
                  {displayConcepts.map((kc, idx) => (
                    <div key={idx} className="pop-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 800, color: '#4F46E5' }}>
                            CONCEPT #{String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="badge-pop-secondary" style={{ fontSize: '11px', padding: '3px 10px' }}>
                            <Play size={10} /> Watch {formatTimestamp(kc.timestamp_seconds || kc.timestamp)}
                          </span>
                        </div>
                        <h4 style={{ margin: '0 0 8px 0', fontSize: '15px', fontWeight: 700, color: '#0F172A' }}>
                          {kc.title}
                        </h4>
                        <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.6, color: '#475569' }}>
                          {kc.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="a4-sheet-footer">
                <span>Youtubetolearn Technical Book • Key Concepts</span>
                <span>Section 4</span>
              </div>
            </div>

            {/* SECTION 5: DETAILED TOPIC BREAKDOWN & NOTES */}
            <div id="sec-5" className="a4-sheet">
              <div className="a4-sheet-header">
                <span className="a4-header-tag">
                  <FileText size={12} /> SECTION 05 • TOPICS BREAKDOWN & NOTES
                </span>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748B' }}>
                  DEEP TECHNICAL NOTES
                </span>
              </div>

              {(docObj?.markdown_content || documentData?.markdown_content) && (
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#0F172A', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <FileText size={20} style={{ color: '#4F46E5' }} /> Detailed Topic Breakdown & Notes
                  </h2>
                  <div className="markdown-body" style={{ color: '#334155', lineHeight: 1.8 }}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                      {docObj?.markdown_content || documentData?.markdown_content}
                    </ReactMarkdown>
                  </div>
                </div>
              )}

              <div className="a4-sheet-footer">
                <span>Youtubetolearn Technical Book • Topic Breakdown</span>
                <span>Section 5 (Flow)</span>
              </div>
            </div>

          </div>

        </div>
      </div>
  );
}
