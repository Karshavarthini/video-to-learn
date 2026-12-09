import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Play, Clock, Sparkles, CheckCircle, FileText, 
  Download, Layers, MessageSquare, Send, X, RefreshCw, RotateCw, PictureInPicture, Zap, AlertCircle, Search, Cpu
} from 'lucide-react';
import { getVideoDetail, queryChat, getExportUrl, reanalyzeVideo, getVideoStatus } from '../api';
import { ContentTypeBadge } from '../utils/contentTypeUtils';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function DocumentationViewer({ videoId, onBack, isSidebarCollapsed, setIsSidebarCollapsed }) {
  const { id: routeVideoId } = useParams();
  const navigate = useNavigate();
  const activeVideoId = videoId || routeVideoId;

  const [wasSidebarCollapsedState] = useState(() => isSidebarCollapsed);

  useEffect(() => {
    if (setIsSidebarCollapsed) {
      setIsSidebarCollapsed(true);
    }
    return () => {
      if (setIsSidebarCollapsed && wasSidebarCollapsedState !== undefined) {
        setIsSidebarCollapsed(wasSidebarCollapsedState);
      }
    };
  }, []);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [activeSection, setActiveSection] = useState('summary');
  const [isMiniPip, setIsMiniPip] = useState(false);
  const [topicSearch, setTopicSearch] = useState('');
  
  // Re-analysis state
  const [reanalyzing, setReanalyzing] = useState(false);
  const [showReanalyzeModal, setShowReanalyzeModal] = useState(false);
  
  // AI Chat Drawer State
  const [chatOpen, setChatOpen] = useState(false);
  const [chatQuestion, setChatQuestion] = useState('');
  const [chatPersona, setChatPersona] = useState('default');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatWidth, setChatWidth] = useState(480);
  const [isResizing, setIsResizing] = useState(false);
  const [ragStage, setRagStage] = useState(0);

  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: 'Ask me anything about this video! I answer strictly grounded in the video transcript with exact timestamp citations.',
      citations: []
    }
  ]);

  // Multi-stage RAG loading step progression effect
  useEffect(() => {
    if (!chatLoading) {
      setRagStage(0);
      return;
    }
    const timer1 = setTimeout(() => setRagStage(1), 700);
    const timer2 = setTimeout(() => setRagStage(2), 1700);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [chatLoading]);

  const rafRef = useRef(null);

  // High-Performance 60 FPS Mouse Drag Resizing Effect (VSync Throttled)
  const handleMouseDown = (e) => {
    e.preventDefault();
    setIsResizing(true);
  };

  useEffect(() => {
    if (!isResizing) {
      document.body.classList.remove('is-resizing');
      return;
    }

    document.body.classList.add('is-resizing');

    const handleMouseMove = (e) => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
      rafRef.current = requestAnimationFrame(() => {
        const newWidth = window.innerWidth - e.clientX;
        const minWidth = 380;
        const maxWidth = Math.min(960, window.innerWidth * 0.85);
        if (newWidth >= minWidth && newWidth <= maxWidth) {
          setChatWidth(newWidth);
        }
      });
    };

    const handleMouseUp = () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
      document.body.classList.remove('is-resizing');
      setIsResizing(false);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
      document.body.classList.remove('is-resizing');
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  // Custom Markdown Component Renderers for Table Containment & Styled Code Blocks
  const markdownComponents = {
    table: ({ node, ...props }) => (
      <div className="chat-table-wrapper">
        <table className="chat-markdown-table" {...props} />
      </div>
    ),
    code: ({ node, inline, className, children, ...props }) => {
      return inline ? (
        <code className="chat-inline-code" {...props}>
          {children}
        </code>
      ) : (
        <div className="chat-code-block-wrapper">
          <pre className="chat-preformatted" {...props}>
            <code>{children}</code>
          </pre>
        </div>
      );
    }
  };

  const iframeRef = useRef(null);
  const centerWorkspaceRef = useRef(null);
  const isProgrammaticScroll = useRef(false);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate('/documents');
    }
  };

  const [processingState, setProcessingState] = useState({
    status: 'PROCESSING',
    stage: 'METADATA_FETCH',
    progress: 15,
    title: '',
    thumbnail: '',
    channel: ''
  });

  useEffect(() => {
    let pollInterval = null;

    const checkStatus = async () => {
      if (!activeVideoId) return;
      try {
        const statusRes = await getVideoStatus(activeVideoId);
        const currStatus = statusRes.processing_status;
        const currStage = statusRes.processing_stage || 'METADATA_FETCH';
        const currProgress = statusRes.processing_progress || (currStatus === 'COMPLETED' ? 100 : 25);

        setProcessingState({
          status: currStatus,
          stage: currStage,
          progress: currProgress,
          title: statusRes.title || '',
          thumbnail: statusRes.thumbnail_url || '',
          channel: statusRes.channel_name || ''
        });

        if (currStatus === 'COMPLETED') {
          const fullDetail = await getVideoDetail(activeVideoId);
          setData(fullDetail);
          setLoading(false);
          setReanalyzing(false);
          if (pollInterval) clearInterval(pollInterval);
        } else if (currStatus === 'FAILED') {
          setError(statusRes.error_message || 'Video intelligence extraction failed.');
          setLoading(false);
          setReanalyzing(false);
          if (pollInterval) clearInterval(pollInterval);
        }
      } catch (err) {
        console.error('Status polling error:', err);
      }
    };

    if (activeVideoId) {
      setLoading(true);
      checkStatus();
      pollInterval = setInterval(checkStatus, 2000);
    }

    return () => {
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [activeVideoId, reanalyzing]);

  const handleConfirmReanalyze = async () => {
    setShowReanalyzeModal(false);
    setReanalyzing(true);
    setLoading(true);
    setProcessingState({
      status: 'PROCESSING',
      stage: 'METADATA_FETCH',
      progress: 15,
      title: data?.video?.title || processingState.title || '',
      thumbnail: data?.video?.thumbnail_url || processingState.thumbnail || '',
      channel: data?.video?.channel_name || processingState.channel || ''
    });
    try {
      await reanalyzeVideo(activeVideoId);
      // Status polling useEffect will automatically track stage progress (15% -> 35% -> 60% -> 80% -> 95% -> 100%)
    } catch (err) {
      setReanalyzing(false);
      setLoading(false);
      alert('Failed to start video re-analysis.');
    }
  };

  // Scroll Spy to sync active section indicator while scrolling
  useEffect(() => {
    const container = centerWorkspaceRef.current;
    if (!container) return;

    const handleScroll = () => {
      if (isProgrammaticScroll.current) return;

      const topicKeys = (data?.topics || []).map((t, idx) => `topic-${t.topic_order || (idx + 1)}`);
      const sections = ['summary', 'takeaway', 'concepts', 'roadmap', 'topics', ...topicKeys];
      const containerRect = container.getBoundingClientRect();

      let currentActive = 'summary';
      for (const sId of sections) {
        const elem = window.document.getElementById(sId);
        if (elem) {
          const rect = elem.getBoundingClientRect();
          const topDiff = rect.top - containerRect.top;
          if (topDiff <= 140 && rect.bottom - containerRect.top > 0) {
            currentActive = sId;
          }
        }
      }
      setActiveSection(currentActive);
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, [loading, data]);

  // Keep active topic sub-item visible in table of contents navigation tree
  useEffect(() => {
    if (activeSection && activeSection.startsWith('topic-')) {
      const activeSubitem = window.document.querySelector('.nav-subitem.active');
      if (activeSubitem) {
        activeSubitem.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [activeSection]);

  // Handle seeking YouTube player
  const handleSeek = (seconds) => {
    setCurrentTime(seconds);
    if (iframeRef.current) {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'seekTo', args: [seconds, true] }),
        '*'
      );
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
        '*'
      );
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const getSourceBadge = (sourceType) => {
    switch (sourceType) {
      case 'official':
        return <span className="badge-chip badge-success">Official chapter</span>;
      case 'transcript':
        return <span className="badge-chip">Transcript marker</span>;
      case 'ai_detected':
        return <span className="badge-chip">AI detected</span>;
      default:
        return <span className="badge-chip badge-warning">Estimated</span>;
    }
  };

  // Preset prompt quick trigger
  const handleSendPresetPrompt = (promptText) => {
    setChatQuestion(promptText);
    sendQuestion(promptText);
  };

  const sendQuestion = async (text) => {
    if (!text.trim() || chatLoading) return;

    const historyPayload = messages
      .filter((m) => m.sender === 'user' || m.sender === 'ai')
      .slice(-6)
      .map((m) => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        content: m.text
      }));

    setMessages((prev) => [...prev, { sender: 'user', text }]);
    setChatLoading(true);
    setChatQuestion('');

    try {
      const res = await queryChat(activeVideoId, text, chatPersona, historyPayload);
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: res.answer,
          citations: res.citations || []
        }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: 'Failed to retrieve answer. Please try again.',
          citations: []
        }
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // Handle Grounded Chat Submit
  const handleChatSubmit = async (e) => {
    e.preventDefault();
    sendQuestion(chatQuestion);
  };

  // Handle Export Downloads
  const handleExport = (format) => {
    const url = getExportUrl(activeVideoId, format);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', '');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const STAGES = [
    { 
      key: 'METADATA_FETCH', 
      label: 'Ingesting Video Metadata & Title', 
      percent: 15,
      detail: 'Fetching video metadata, duration & channel info via YouTube API...'
    },
    { 
      key: 'AUDIO_DOWNLOAD', 
      label: 'Extracting High-Fidelity Audio Stream (yt-dlp)', 
      percent: 35,
      detail: 'Extracting 160kbps AAC audio stream for neural speech recognition'
    },
    { 
      key: 'WHISPER_TRANSCRIBE', 
      label: 'Transcribing Speech via OpenAI Whisper ASR', 
      percent: 60,
      detail: 'Multilingual speech-to-text alignment & timestamp chunking'
    },
    { 
      key: 'VECTOR_INDEXING', 
      label: 'Indexing 1536d Dynamic Vector Embeddings', 
      percent: 80,
      detail: 'Building dense semantic vector index (pgvector) for grounded AI search'
    },
    { 
      key: 'AI_DOC_SYNTHESIS', 
      label: 'Synthesizing Masterclass Documentation via Groq AI (qwen3.8-27b)', 
      percent: 95,
      detail: 'Generating executive summary, topic roadmap, code notes & takeaways'
    }
  ];

  if (loading || reanalyzing || !data || data.processing_status === 'PENDING' || data.processing_status === 'PROCESSING') {
    const currentProgress = processingState.progress || 25;

    return (
      <div style={{ padding: '60px 20px', maxWidth: '880px', margin: '0 auto', color: 'var(--text-primary)' }}>
        <div style={{ 
          padding: '36px', 
          borderRadius: '20px', 
          background: 'var(--surface)', 
          border: '1px solid var(--border)', 
          boxShadow: '0 20px 50px rgba(0,0,0,0.12)' 
        }}>
          
          {/* Header Info */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '20px', marginBottom: '28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              {processingState.thumbnail ? (
                <img src={processingState.thumbnail} alt="Thumbnail" style={{ width: '135px', height: '80px', borderRadius: '10px', objectFit: 'cover', border: '1px solid var(--border)' }} />
              ) : (
                <div style={{ width: '135px', height: '80px', borderRadius: '10px', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border)' }}>
                  <Sparkles size={32} style={{ color: 'var(--primary)' }} />
                </div>
              )}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                  <span className="badge badge-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 600 }}>
                    <RotateCw size={13} className="animate-spin" /> Processing Video Intelligence
                  </span>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--primary)' }}>{currentProgress}% Completed</span>
                </div>
                <h3 style={{ fontSize: '19px', fontWeight: 700, margin: '0 0 4px 0', color: 'var(--text-primary)' }}>
                  {processingState.title || 'Extracting Video Intelligence...'}
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>
                  {processingState.channel || 'YouTube Content'}
                </p>
              </div>
            </div>

            {/* Circular Progress Ring */}
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <svg width={64} height={64} className="progress-ring-svg">
                <circle
                  stroke="var(--border)"
                  strokeWidth={5}
                  fill="transparent"
                  r={26}
                  cx={32}
                  cy={32}
                />
                <circle
                  className="progress-ring-circle"
                  stroke="url(#proc-progress-grad)"
                  strokeWidth={5}
                  strokeDasharray={2 * Math.PI * 26}
                  strokeDashoffset={(2 * Math.PI * 26) - (currentProgress / 100) * (2 * Math.PI * 26)}
                  strokeLinecap="round"
                  fill="transparent"
                  r={26}
                  cx={32}
                  cy={32}
                />
                <defs>
                  <linearGradient id="proc-progress-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#6366F1" />
                    <stop offset="50%" stopColor="#A855F7" />
                    <stop offset="100%" stopColor="#EC4899" />
                  </linearGradient>
                </defs>
              </svg>
              <span style={{ position: 'absolute', fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                {currentProgress}%
              </span>
            </div>
          </div>

          {/* Animated Gradient Progress Bar */}
          <div style={{ width: '100%', height: '10px', background: 'var(--border)', borderRadius: '10px', overflow: 'hidden', marginBottom: '28px' }}>
            <div style={{ 
              width: `${currentProgress}%`, 
              height: '100%', 
              background: 'linear-gradient(90deg, #6366f1 0%, #a855f7 50%, #ec4899 100%)', 
              transition: 'width 0.5s ease-in-out',
              boxShadow: '0 0 16px rgba(168, 85, 247, 0.7)' 
            }} />
          </div>

          {/* Interactive Checklist Steps */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {STAGES.map((st, idx) => {
              const isDone = currentProgress > st.percent || (processingState.status === 'COMPLETED' && currentProgress === 100);
              const isCurrent = !isDone && currentProgress <= st.percent && (idx === 0 || currentProgress > STAGES[idx - 1].percent);
              const isAudioStage = (st.key === 'AUDIO_DOWNLOAD' || st.key === 'WHISPER_TRANSCRIBE') && isCurrent;

              return (
                <div 
                  key={st.key} 
                  className={isCurrent ? 'active-stage-card' : ''}
                  style={{ 
                    display: 'flex', 
                    flexDirection: 'column',
                    gap: '6px', 
                    padding: '14px 18px', 
                    borderRadius: '12px',
                    background: isDone ? 'var(--bg)' : isCurrent ? undefined : 'transparent',
                    border: isDone ? '1px solid var(--border)' : isCurrent ? undefined : '1px solid transparent',
                    opacity: isDone || isCurrent ? 1 : 0.55,
                    transition: 'all 0.3s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                      {isDone ? (
                        <CheckCircle size={20} style={{ color: '#10b981', flexShrink: 0 }} />
                      ) : isCurrent ? (
                        <RotateCw size={20} className="animate-spin" style={{ color: 'var(--primary)', flexShrink: 0 }} />
                      ) : (
                        <div style={{ width: '20px', height: '20px', borderRadius: '50%', border: '2px solid var(--text-muted)', flexShrink: 0 }} />
                      )}
                      
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '14px', fontWeight: isCurrent ? 700 : 500, color: isCurrent ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                          {st.label}
                        </span>
                        
                        {/* Audio Waveform Visualizer for Audio/Whisper Stages */}
                        {isAudioStage && (
                          <span className="audio-waveform-container" title="Active Audio Extraction">
                            <span className="wave-bar bar-1" />
                            <span className="wave-bar bar-2" />
                            <span className="wave-bar bar-3" />
                            <span className="wave-bar bar-4" />
                            <span className="wave-bar bar-5" />
                          </span>
                        )}
                      </div>
                    </div>

                    {isCurrent && (
                      <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--primary)', background: 'var(--secondary-soft)', padding: '2px 8px', borderRadius: '10px' }}>
                        Active Stage
                      </span>
                    )}
                  </div>

                  {/* Stage Detailed Sub-badge */}
                  {isCurrent && st.detail && (
                    <div style={{ marginLeft: '34px', fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ color: 'var(--secondary)' }}>•</span> {st.detail}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Notice Footer */}
          <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '12px', color: 'var(--text-secondary)' }}>
            <Zap size={15} style={{ color: '#f59e0b', flexShrink: 0 }} />
            <span>High-precision audio extraction (`yt-dlp`) & OpenAI Whisper ASR transcription may take 15–30s for long videos. Please stay on this page!</span>
          </div>

        </div>
      </div>
    );
  }

  if (error || !data || (data && data.processing_status === 'FAILED')) {
    const errMsg = error || data?.error_message || 'Video intelligence extraction failed.';

    return (
      <div style={{ padding: '60px 20px', maxWidth: '750px', margin: '0 auto', color: 'var(--text-primary)' }}>
        <div style={{ 
          padding: '32px', 
          borderRadius: '16px', 
          background: 'rgba(239, 68, 68, 0.05)', 
          border: '1px solid rgba(239, 68, 68, 0.2)', 
          backdropFilter: 'blur(12px)',
          textAlign: 'center'
        }}>
          <AlertCircle size={40} style={{ color: '#ef4444', margin: '0 auto 16px auto' }} />
          <h3 style={{ fontSize: '20px', fontWeight: 600, margin: '0 0 8px 0', color: '#ef4444' }}>
            Video Processing Interrupted
          </h3>
          <p className="body-text" style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px', maxWidth: '600px', margin: '0 auto 24px auto', lineHeight: '1.6' }}>
            {errMsg}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px' }}>
            <button className="btn-primary" onClick={handleConfirmReanalyze} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <RotateCw size={16} /> Retry Processing
            </button>
            <button className="btn-secondary" onClick={handleBack} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <ArrowLeft size={16} /> Back to Documents
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { title, youtube_id, topics = [], document: docData, duration_seconds } = data;
  const sortedTopics = [...topics].sort((a, b) => a.start_time - b.start_time);
  const filteredTopics = sortedTopics.filter(t => 
    !topicSearch || 
    t.title?.toLowerCase().includes(topicSearch.toLowerCase()) ||
    t.summary?.toLowerCase().includes(topicSearch.toLowerCase())
  );
  const keyConcepts = [...(docData?.key_concepts || [])].sort((a, b) => a.timestamp_seconds - b.timestamp_seconds);
  const totalVideoDuration = duration_seconds || (sortedTopics.length > 0 ? sortedTopics[sortedTopics.length - 1].end_time : 300);

  const segmentColors = ['var(--primary)', 'var(--secondary)'];

  const scrollToSection = (sectionId) => {
    const element = window.document.getElementById(sectionId);
    const container = centerWorkspaceRef.current;
    console.log('[DEBUG scrollToSection] sectionId:', sectionId, 'element:', element, 'container:', container);

    if (element && container) {
      setActiveSection(sectionId);
      isProgrammaticScroll.current = true;
      const elementRect = element.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      const targetScrollTop = Math.max(0, container.scrollTop + (elementRect.top - containerRect.top) - 16);
      console.log('[DEBUG scrollToSection] Math calculated target:', targetScrollTop);

      const startScrollTop = container.scrollTop;
      const distance = targetScrollTop - startScrollTop;
      const duration = 350;
      const startTime = performance.now();

      const animateScroll = (currentTime) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easeProgress = progress * (2 - progress);
        container.scrollTop = startScrollTop + distance * easeProgress;

        if (progress < 1) {
          requestAnimationFrame(animateScroll);
        } else {
          setTimeout(() => {
            isProgrammaticScroll.current = false;
          }, 100);
        }
      };

      requestAnimationFrame(animateScroll);
    } else {
      console.warn('[DEBUG scrollToSection] FAILED TO SCROLL - element or container missing:', { sectionId, element: !!element, container: !!container });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', position: 'relative' }}>
      {/* Top Navigation Bar */}
      <div className="header" style={{ flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0, flex: 1 }}>
          <button
            onClick={handleBack}
            className="btn-ghost"
            style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0, padding: '6px 12px', fontSize: '13px' }}
          >
            <ArrowLeft size={16} />
            <span>Back to library</span>
          </button>
          <div style={{ height: '16px', width: '1px', background: 'var(--border)', flexShrink: 0 }}></div>
          <h3 style={{ fontSize: '15px', fontWeight: 500, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '480px' }}>
            {title}
          </h3>
          <ContentTypeBadge type={data?.content_type || document?.content_type || 'Technical Tutorial'} size="sm" />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          {/* SINGLE Primary CTA per view: Grounded AI chat */}
          <button 
            className="btn-primary" 
            style={{ padding: '6px 14px', fontSize: '13px' }}
            onClick={() => setChatOpen(!chatOpen)}
          >
            <MessageSquare size={14} /> Grounded AI chat
          </button>

          {/* Re-analyze Video Action */}
          <button 
            className="btn-outline" 
            style={{ padding: '6px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}
            onClick={() => setShowReanalyzeModal(true)}
            disabled={reanalyzing}
          >
            <RotateCw size={14} className={reanalyzing ? "animate-spin" : ""} /> 
            {reanalyzing ? "Re-analyzing..." : "Re-analyze Video"}
          </button>

          {/* Supporting export action: Export PDF ONLY */}
          <button 
            className="btn-outline" 
            style={{ padding: '6px 12px', fontSize: '13px' }}
            onClick={() => handleExport('pdf')}
          >
            <FileText size={14} /> Export PDF
          </button>
        </div>
      </div>

      {/* 3-Column Workspace */}
      <div className="workbench-3col">
        {/* Left Navigation Tree */}
        <div className="col-nav-tree">
          <div className="sidebar-section-title">On this document</div>
          
          <button
            type="button"
            className={`nav-item ${activeSection === 'summary' ? 'active' : ''}`}
            onClick={() => scrollToSection('summary')}
            style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '10px 12px' }}
          >
            <FileText size={16} />
            <span>Executive summary</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeSection === 'takeaway' ? 'active' : ''}`}
            onClick={() => scrollToSection('takeaway')}
            style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '10px 12px' }}
          >
            <Zap size={16} />
            <span>Main takeaway</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeSection === 'concepts' ? 'active' : ''}`}
            onClick={() => scrollToSection('concepts')}
            style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '10px 12px' }}
          >
            <Layers size={16} />
            <span>Key concepts</span>
          </button>

          {(document?.roadmap?.length > 0 || document?.facts_and_figures?.length > 0) && (
            <button
              type="button"
              className={`nav-item ${activeSection === 'roadmap' ? 'active' : ''}`}
              onClick={() => scrollToSection('roadmap')}
              style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '10px 12px' }}
            >
              <Clock size={16} />
              <span>Roadmap & data</span>
            </button>
          )}

          {/* Topics Breakdown Section Header */}
          <div style={{ marginTop: '16px', marginBottom: '8px' }}>
            <div 
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between',
                padding: '6px 4px',
                cursor: 'pointer'
              }}
              onClick={() => scrollToSection('topics')}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '13.5px', color: 'var(--text-primary)' }}>
                <FileText size={16} style={{ color: 'var(--primary)' }} />
                <span>Topics breakdown</span>
              </div>
              <span style={{
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--primary)',
                background: 'var(--secondary-soft)',
                padding: '2px 8px',
                borderRadius: '12px'
              }}>
                {sortedTopics.length} Chapters
              </span>
            </div>

            {/* Quick Filter Search Box */}
            {sortedTopics.length > 3 && (
              <div style={{
                position: 'relative',
                marginTop: '8px',
                marginBottom: '10px'
              }}>
                <Search size={13} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input 
                  type="text" 
                  placeholder="Filter topics..." 
                  value={topicSearch}
                  onChange={(e) => setTopicSearch(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 10px 6px 30px',
                    fontSize: '12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                    color: 'var(--text-primary)',
                    outline: 'none'
                  }}
                />
              </div>
            )}
          </div>

          {/* Interactive Topic Chapter Cards */}
          {filteredTopics.length > 0 && (
            <div className="syllabus-cards-container">
              {filteredTopics.map((t, idx) => {
                const chapterNum = t.topic_order || (idx + 1);
                const sectionKey = `topic-${chapterNum}`;
                const isSectionActive = activeSection === sectionKey;
                const isLive = currentTime >= t.start_time && currentTime <= t.end_time;

                return (
                  <div
                    key={t.id || idx}
                    className={`syllabus-card ${isSectionActive ? 'is-active' : ''} ${isLive ? 'is-live' : ''}`}
                    onClick={() => {
                      scrollToSection(sectionKey);
                      if (t.start_time !== undefined) {
                        handleSeek(t.start_time);
                      }
                    }}
                  >
                    {/* Top Row: Chapter Badge + Interactive Timestamp Pill */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' }}>
                      <span className="syllabus-chapter-tag">
                        Ch {String(chapterNum).padStart(2, '0')}
                      </span>
                      
                      <button
                        type="button"
                        className="syllabus-timestamp-chip"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSeek(t.start_time);
                          scrollToSection(sectionKey);
                        }}
                        title={`Seek video to ${formatTime(t.start_time)}`}
                      >
                        <Play size={10} style={{ fill: 'currentColor' }} />
                        <span>{formatTime(t.start_time)}</span>
                      </button>
                    </div>

                    {/* Topic Title */}
                    <div className="syllabus-card-title">
                      {t.title}
                    </div>

                    {/* Soft 2-Line Description (Time Intelligence) */}
                    {t.summary && (
                      <p className="syllabus-card-desc">
                        {t.summary}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Center Workspace */}
        <div className="col-center-workspace" ref={centerWorkspaceRef}>
          {/* Synchronized YouTube Video Player System */}
          <div className={`player-wrapper ${isMiniPip ? 'mini-pip' : ''}`}>
            <div className="player-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)' }}>
                <Play size={14} />
                <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>Interactive synchronized player</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <button
                  onClick={() => setIsMiniPip(!isMiniPip)}
                  style={{
                    padding: '3px 8px',
                    fontSize: '12px',
                    borderRadius: '4px',
                    border: '1px solid var(--border)',
                    background: isMiniPip ? 'var(--secondary-soft)' : 'transparent',
                    color: isMiniPip ? 'var(--secondary)' : 'var(--text-secondary)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                  title={isMiniPip ? "Expand video player" : "Float mini-PIP player"}
                >
                  <PictureInPicture size={12} />
                  <span>{isMiniPip ? "Dock" : "Mini PIP"}</span>
                </button>

                <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                  Time: {formatTime(currentTime)}
                </span>

                <div style={{ display: 'flex', gap: '4px' }}>
                  {[1, 1.25, 1.5, 2].map((spd) => (
                    <button
                      key={spd}
                      onClick={() => {
                        if (iframeRef.current) {
                          iframeRef.current.contentWindow.postMessage(
                            JSON.stringify({ event: 'command', func: 'setPlaybackRate', args: [spd] }),
                            '*'
                          );
                        }
                      }}
                      style={{
                        padding: '2px 6px',
                        fontSize: '11px',
                        borderRadius: '4px',
                        border: '1px solid var(--border)',
                        background: 'transparent',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer'
                      }}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="player-container">
              <iframe
                ref={iframeRef}
                src={`https://www.youtube.com/embed/${youtube_id}?enablejsapi=1&autoplay=0&rel=0&controls=1`}
                title={title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              ></iframe>
            </div>

            {/* Visual Topic Waveform Progress Bar */}
            <div className="topic-waveform-bar" title="Click topic segment to jump to video time">
              {sortedTopics.map((t, idx) => {
                const topicDur = Math.max(t.end_time - t.start_time, 5);
                const flexPct = (topicDur / totalVideoDuration) * 100;
                const isActive = currentTime >= t.start_time && currentTime <= t.end_time;
                const bgCol = segmentColors[idx % segmentColors.length];
                return (
                  <div
                    key={t.id || idx}
                    className={`waveform-segment ${isActive ? 'active-segment' : ''}`}
                    style={{
                      width: `${flexPct}%`,
                      background: bgCol,
                      opacity: isActive ? 1 : 0.5
                    }}
                    onClick={() => handleSeek(t.start_time)}
                    title={`Topic ${idx + 1}: ${t.title} (${formatTime(t.start_time)})`}
                  />
                );
              })}
            </div>

            {/* Integrated Video Metadata Bar */}
            <div style={{ padding: '12px 16px', background: 'var(--surface)', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <ContentTypeBadge type={data?.content_type || docData?.content_type || 'Technical Tutorial'} size="sm" />
                {docData?.secondary_type && (
                  <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '10px', background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                    {docData.secondary_type}
                  </span>
                )}
                {docData?.audience_level && (
                  <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '10px', background: 'var(--secondary-soft)', color: 'var(--secondary)', border: '1px solid var(--secondary)' }}>
                    {docData.audience_level}
                  </span>
                )}
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {data?.channel_name || 'YouTube Creator'} • {Math.round(totalVideoDuration / 60)} min
                </span>
              </div>

              <a
                href={`https://www.youtube.com/watch?v=${youtube_id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline"
                style={{ padding: '4px 10px', fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              >
                <Play size={11} /> Watch on YouTube
              </a>
            </div>
          </div>

          {/* Single Unified Knowledge Document Panel */}
          <div className="glass-panel" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '28px' }}>
            
            {/* Document Header Title Block */}
            <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '16px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>
                {title}
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '13px', color: 'var(--text-muted)' }}>
                <span>Generated Knowledge Documentation</span>
                <span>•</span>
                <span>{keyConcepts.length} Key Concepts</span>
                <span>•</span>
                <span>{sortedTopics.length} Chapters</span>
              </div>
            </div>

            {/* Section 1: Executive Summary */}
            <div id="summary" style={{ scrollMarginTop: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)', fontWeight: 600, marginBottom: '12px', fontSize: '16px' }}>
                <Sparkles size={18} />
                <span style={{ color: 'var(--text-primary)' }}>Executive summary</span>
              </div>
              <p style={{ fontSize: '15px', lineHeight: '1.7', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                {docData?.executive_summary}
              </p>

              {/* Viewer Outcomes */}
              {docData?.viewer_outcomes && docData.viewer_outcomes.length > 0 && (
                <div style={{ marginTop: '16px', padding: '14px 16px', borderRadius: 'var(--radius-sm)', background: 'var(--bg)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <CheckCircle size={14} /> Key Learning Outcomes:
                  </div>
                  <ul style={{ paddingLeft: '18px', margin: 0, fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                    {docData.viewer_outcomes.map((outcome, oIdx) => (
                      <li key={oIdx} style={{ marginBottom: '4px' }}>{outcome}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Section 2: Main Takeaway Highlighted Callout Box */}
            {docData?.main_takeaway && (
              <div
                id="takeaway"
                style={{
                  padding: '20px 24px',
                  borderRadius: 'var(--radius-md)',
                  background: 'linear-gradient(135deg, rgba(45, 212, 191, 0.08) 0%, rgba(108, 142, 250, 0.05) 100%)',
                  borderLeft: '4px solid var(--secondary)',
                  borderTop: '1px solid rgba(45, 212, 191, 0.25)',
                  borderRight: '1px solid rgba(45, 212, 191, 0.25)',
                  borderBottom: '1px solid rgba(45, 212, 191, 0.25)',
                  scrollMarginTop: '20px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--secondary)', fontWeight: 600, fontSize: '15px', marginBottom: '8px' }}>
                  <Zap size={18} />
                  <span style={{ color: 'var(--text-primary)' }}>Main takeaway</span>
                </div>
                <p style={{ fontSize: '15px', fontWeight: 400, color: 'var(--text-primary)', lineHeight: '1.6', margin: 0 }}>
                  {docData.main_takeaway}
                </p>
              </div>
            )}

            {/* Section 3: Key Concepts & Timestamps */}
            {keyConcepts.length > 0 && (
              <div id="concepts" style={{ scrollMarginTop: '20px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)', fontWeight: 600, marginBottom: '16px', fontSize: '16px' }}>
                  <Layers size={18} />
                  <span style={{ color: 'var(--text-primary)' }}>Key concepts & watch timestamps</span>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {keyConcepts.map((concept, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '14px 16px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg)',
                        border: '1px solid var(--border)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px'
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                          <span style={{ fontSize: '11px', fontWeight: 600, padding: '2px 6px', borderRadius: '4px', background: 'var(--secondary-soft)', color: 'var(--secondary)' }}>
                            0{idx + 1}
                          </span>
                          <strong style={{ color: 'var(--text-primary)', fontSize: '14px', fontWeight: 500 }}>{concept.title}</strong>
                        </div>
                        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: '1.5' }}>
                          {concept.description}
                        </p>
                      </div>
                      
                      <button
                        className="btn-outline"
                        style={{ padding: '5px 10px', fontSize: '12px', flexShrink: 0 }}
                        onClick={() => handleSeek(concept.timestamp_seconds)}
                      >
                        <Play size={12} />
                        <span>Watch {formatTime(concept.timestamp_seconds)}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Section 4: Content Roadmap & Data */}
            {(docData?.roadmap?.length > 0 || docData?.facts_and_figures?.length > 0) && (
              <div id="roadmap" style={{ scrollMarginTop: '20px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)', fontWeight: 600, marginBottom: '16px', fontSize: '16px' }}>
                  <Clock size={18} />
                  <span style={{ color: 'var(--text-primary)' }}>Content Roadmap & Specifications</span>
                </div>

                {docData?.roadmap && docData.roadmap.length > 0 && (
                  <div style={{ marginBottom: '16px' }}>
                    <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-muted)', marginBottom: '8px' }}>
                      Topic Sequence Roadmap:
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {docData.roadmap.map((step, sIdx) => {
                        const parts = (step.timestamp || '00:00').split(':');
                        const seconds = parts.length === 2 ? parseInt(parts[0]) * 60 + parseInt(parts[1]) : 0;
                        return (
                          <button
                            key={sIdx}
                            onClick={() => handleSeek(seconds)}
                            style={{
                              padding: '5px 10px',
                              borderRadius: '6px',
                              fontSize: '12px',
                              border: '1px solid var(--border)',
                              background: 'var(--bg)',
                              color: 'var(--text-primary)',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px'
                            }}
                          >
                            <span style={{ color: 'var(--primary)', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                              {step.timestamp}
                            </span>
                            <span>{step.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {docData?.facts_and_figures && docData.facts_and_figures.length > 0 && (
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-muted)', marginBottom: '8px' }}>
                      Key Specifications & Data Points:
                    </div>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                          <th style={{ padding: '8px 12px', color: 'var(--text-muted)', background: 'var(--bg)' }}>Item / Specification</th>
                          <th style={{ padding: '8px 12px', color: 'var(--text-muted)', background: 'var(--bg)' }}>Value / Details</th>
                        </tr>
                      </thead>
                      <tbody>
                        {docData.facts_and_figures.map((ff, ffIdx) => (
                          <tr key={ffIdx} style={{ borderBottom: '1px solid var(--border)' }}>
                            <td style={{ padding: '8px 12px', fontWeight: 500, color: 'var(--primary)' }}>{ff.item}</td>
                            <td style={{ padding: '8px 12px', color: 'var(--text-primary)' }}>{ff.value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Section 5: Detailed Topic Notes Markdown */}
            <div id="topics" style={{ scrollMarginTop: '20px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)', fontWeight: 600, marginBottom: '16px', fontSize: '16px' }}>
                <FileText size={18} />
                <span style={{ color: 'var(--text-primary)' }}>Detailed Topic Breakdown & Notes</span>
              </div>
              <div className="markdown-body">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    h3({ node, children, ...props }) {
                      const rawText = React.Children.toArray(children).join('');
                      const match = rawText.match(/Chapter\s+(\d+)/i);
                      let headingId = undefined;
                      if (match) {
                        headingId = `topic-${match[1]}`;
                      } else if (sortedTopics && sortedTopics.length > 0) {
                        const foundIdx = sortedTopics.findIndex(t => rawText.toLowerCase().includes(t.title.toLowerCase()));
                        if (foundIdx !== -1) {
                          headingId = `topic-${sortedTopics[foundIdx].topic_order || (foundIdx + 1)}`;
                        }
                      }
                      return (
                        <h3 id={headingId} style={{ scrollMarginTop: '20px' }} {...props}>
                          {children}
                        </h3>
                      );
                    }
                  }}
                >
                  {docData?.markdown_content || ''}
                </ReactMarkdown>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Full-Screen Pointer Lock Barrier during Active Drag */}
      {isResizing && (
        <div 
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            cursor: 'ew-resize',
            userSelect: 'none',
            WebkitUserSelect: 'none'
          }}
        />
      )}

      {/* Grounded AI Chat Assistant Drawer Overlay */}
      {chatOpen && (
        <div 
          className="chat-drawer-panel"
          style={{
            position: 'absolute',
            top: '60px',
            right: '0',
            width: `${chatWidth}px`,
            maxWidth: '90vw',
            height: 'calc(100% - 60px)',
            background: 'var(--surface)',
            borderLeft: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 40,
            boxShadow: '-8px 0 24px rgba(0,0,0,0.25)',
            willChange: 'width',
            transition: isResizing ? 'none' : 'width 0.15s ease-out'
          }}
        >
          {/* Left Edge Mouse Drag Handle */}
          <div
            onMouseDown={handleMouseDown}
            title="Drag left/right to resize AI chat panel"
            style={{
              position: 'absolute',
              left: '-4px',
              top: 0,
              bottom: 0,
              width: '8px',
              cursor: 'ew-resize',
              zIndex: 50,
              background: isResizing ? 'var(--primary)' : 'transparent',
              transition: 'background 0.2s ease'
            }}
            className="chat-resize-handle"
          />

          {/* Chat Header */}
          <div style={{ padding: '16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MessageSquare size={16} style={{ color: 'var(--primary)' }} />
              <span style={{ fontWeight: 500, fontSize: '15px', color: 'var(--text-primary)' }}>Grounded AI chat</span>
            </div>
            <button onClick={() => setChatOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
              <X size={16} />
            </button>
          </div>

          {/* Persona Selection Toggles */}
          <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', display: 'flex', gap: '6px', overflowX: 'auto' }}>
            {[
              { id: 'default', label: 'Standard' },
              { id: 'explain_like_5', label: 'Simple' },
              { id: 'interview_prep', label: 'Interview' },
              { id: 'production_implementation', label: 'Production' }
            ].map(p => (
              <button
                key={p.id}
                onClick={() => setChatPersona(p.id)}
                style={{
                  padding: '4px 10px',
                  borderRadius: '12px',
                  fontSize: '12px',
                  fontWeight: 400,
                  border: '1px solid',
                  cursor: 'pointer',
                  borderColor: chatPersona === p.id ? 'var(--primary)' : 'var(--border)',
                  background: chatPersona === p.id ? 'var(--secondary-soft)' : 'transparent',
                  color: chatPersona === p.id ? 'var(--secondary)' : 'var(--text-secondary)'
                }}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Quick Preset AI Chips */}
          <div className="chat-preset-chips">
            {[
              "Summarize main takeaway",
              "Show code implementation",
              "Top interview questions",
              "Key timestamp markers"
            ].map((chip, cIdx) => (
              <button
                key={cIdx}
                className="prompt-chip"
                onClick={() => handleSendPresetPrompt(chip)}
              >
                <Zap size={12} style={{ color: 'var(--secondary)' }} />
                <span>{chip}</span>
              </button>
            ))}
          </div>

          {/* Chat Messages */}
          <div style={{ flex: 1, padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {messages.map((m, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '96%',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  fontSize: '13px',
                  lineHeight: '1.6',
                  background: m.sender === 'user' ? 'var(--primary)' : 'var(--bg)',
                  color: m.sender === 'user' ? '#FFFFFF' : 'var(--text-primary)',
                  border: m.sender === 'user' ? 'none' : '1px solid var(--border)'
                }}
              >
                {m.sender === 'user' ? (
                  <div>{m.text}</div>
                ) : (
                  <div className="markdown-body" style={{ fontSize: '13px', lineHeight: '1.6' }}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>{m.text}</ReactMarkdown>
                  </div>
                )}
                {m.citations && m.citations.length > 0 && (
                  <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid var(--border)', fontSize: '12px' }}>
                    <div style={{ fontWeight: 500, color: 'var(--secondary)', marginBottom: '4px' }}>Citations:</div>
                    {m.citations.map((c, cIdx) => (
                      <button
                        key={cIdx}
                        onClick={() => handleSeek(c.timestamp_seconds)}
                        style={{
                          background: 'var(--secondary-soft)',
                          border: 'none',
                          color: 'var(--secondary)',
                          padding: '2px 8px',
                          borderRadius: '10px',
                          cursor: 'pointer',
                          marginRight: '6px',
                          marginBottom: '4px',
                          fontSize: '12px'
                        }}
                      >
                        ▶ Watch {c.formatted_time}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {chatLoading && (
              <div className="rag-loading-card">
                <div className="rag-stepper">
                  <div className={`rag-step ${ragStage >= 0 ? 'active' : ''}`}>
                    <Search size={13} className={ragStage === 0 ? 'spin-pulse' : ''} />
                    <span>Searching video vector embeddings (pgvector)...</span>
                  </div>
                  <div className={`rag-step ${ragStage >= 1 ? 'active' : ''}`}>
                    <Sparkles size={13} className={ragStage === 1 ? 'spin-pulse' : ''} />
                    <span>Grounding transcript citations & timestamps...</span>
                  </div>
                  <div className={`rag-step ${ragStage >= 2 ? 'active' : ''}`}>
                    <Cpu size={13} className={ragStage === 2 ? 'spin-pulse' : ''} />
                    <span>Synthesizing persona response...</span>
                  </div>
                </div>

                {/* Shimmering Skeleton Lines */}
                <div className="skeleton-bubble">
                  <div className="skeleton-line w-75" />
                  <div className="skeleton-line w-90" />
                  <div className="skeleton-line w-50" />
                </div>
              </div>
            )}
          </div>

          {/* Chat Form */}
          <form onSubmit={handleChatSubmit} style={{ padding: '12px', borderTop: '1px solid var(--border)', display: 'flex', gap: '8px' }}>
            <input
              type="text"
              placeholder="Ask about this video..."
              value={chatQuestion}
              onChange={(e) => setChatQuestion(e.target.value)}
              disabled={chatLoading}
              style={{
                flex: 1,
                background: 'var(--bg)',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                padding: '10px 12px',
                color: 'var(--text-primary)',
                fontSize: '13px',
                outline: 'none'
              }}
            />
            <button type="submit" className="btn-primary" style={{ padding: '10px 14px' }} disabled={chatLoading || !chatQuestion.trim()}>
              <Send size={14} />
            </button>
          </form>
        </div>
      )}

      {/* Re-analyze Confirmation Modal Overlay */}
      {showReanalyzeModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 100
        }}>
          <div style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: '16px',
            padding: '24px',
            maxWidth: '440px',
            width: '90%',
            boxShadow: '0 20px 40px rgba(0,0,0,0.3)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{ background: 'var(--secondary-soft)', padding: '10px', borderRadius: '12px', color: 'var(--secondary)' }}>
                <RotateCw size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>Re-analyze Video Intelligence?</h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>Refresh transcript & AI documentation</p>
              </div>
            </div>
            <p style={{ fontSize: '13px', lineHeight: '1.5', color: 'var(--text-secondary)', marginBottom: '20px' }}>
              This will re-fetch YouTube transcript captions, purge old knowledge records, re-index vector search embeddings, and re-generate full AI documentation.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button className="btn-outline" style={{ padding: '8px 16px', fontSize: '13px' }} onClick={() => setShowReanalyzeModal(false)}>
                Cancel
              </button>
              <button className="btn-primary" style={{ padding: '8px 16px', fontSize: '13px' }} onClick={handleConfirmReanalyze}>
                Start Re-analysis
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

