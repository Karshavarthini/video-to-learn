import React, { useMemo, useState } from 'react';
import { Eye, Download, Sparkles, BookOpen, Clock, Layers, Play } from 'lucide-react';
import { YoutubetolearnLogoIcon } from './icons/YoutubetolearnLogo';

const SANS = "Futura, 'Century Gothic', 'Avenir Next', 'Trebuchet MS', -apple-system, BlinkMacSystemFont, sans-serif";
const AMBER = "#F2B632";

/**
 * Deterministic pseudo-random number generator (32-bit FNV-1a hash + SplitMix bit-shift)
 * Produces a unique, invariant mathematical seed for any topic string.
 */
export function seeded(str) {
  let h = 2166136261;
  const s = String(str || "youtubetolearn");
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/**
 * Generative SVG Knowledge Constellation Disc
 * Generates an interconnected network graph representing the video's conceptual map.
 */
export function TopicDisc({ topic, size = 180 }) {
  const nodes = useMemo(() => {
    const rnd = seeded(topic || "youtubetolearn");
    const count = 8 + Math.floor(rnd() * 5);
    const list = [{ x: 100, y: 100, r: 6.5, c: AMBER }];
    for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2;
      const d = 22 + rnd() * 58;
      list.push({ 
        x: 100 + Math.cos(a) * d, 
        y: 100 + Math.sin(a) * d, 
        r: 2.2 + rnd() * 2.8, 
        c: i % 3 === 0 ? "#E0E7FF" : "#F3F6F5" 
      });
    }
    return list;
  }, [topic]);

  const discId = useMemo(() => `disc-${Math.abs(seeded(topic || 'atlas')() * 100000 | 0)}`, [topic]);

  return (
    <svg viewBox="0 0 200 200" width="100%" height="100%" aria-hidden="true" style={{ display: 'block' }}>
      <defs>
        <radialGradient id={discId} cx="40%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#434348" />
          <stop offset="60%" stopColor="#222226" />
          <stop offset="100%" stopColor="#111113" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="96" fill={`url(#${discId})`} stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
      {[30, 55, 80].map((r) => (
        <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#fff" strokeOpacity="0.09" strokeDasharray="3 3" />
      ))}
      {nodes.slice(1).map((n, i) => (
        <line key={`line-${i}`} x1="100" y1="100" x2={n.x} y2={n.y} stroke="#fff" strokeOpacity="0.25" strokeWidth="1" />
      ))}
      {nodes.map((n, i) => (
        <circle key={`node-${i}`} cx={n.x} cy={n.y} r={n.r} fill={n.c} filter="drop-shadow(0 1px 2px rgba(0,0,0,0.6))" />
      ))}
    </svg>
  );
}

/**
 * Geometric Vector Emblem with Astrolabe precision and Amber centroid.
 */
export function Emblem({ width = 64, height = 42 }) {
  return (
    <svg width={width} height={height} viewBox="0 0 70 46" fill="none" stroke="#fff" strokeWidth="1.2" aria-hidden="true">
      <circle cx="35" cy="23" r="14" strokeOpacity="0.85" />
      <circle cx="35" cy="23" r="7" strokeOpacity="0.5" />
      <path d="M35 5v36M17 23h36" strokeOpacity="0.6" />
      <path d="M2 23h12M56 23h12" strokeOpacity="0.75" />
      <circle cx="35" cy="23" r="2.5" fill={AMBER} stroke="none" />
      <circle cx="2" cy="23" r="1.5" fill="#fff" stroke="none" />
      <circle cx="68" cy="23" r="1.5" fill="#fff" stroke="none" />
    </svg>
  );
}

/**
 * Publication 3D Book Cover / Catalog Card
 * Supports two presentation modes:
 * - 'card': Interactive, responsive book jacket with dynamic paper page edges for catalog grids
 * - 'hero': 3D isometric perspective posture (54° / -32°) for modal covers & showcase displays
 */
export default function BookCoverCard({
  video,
  brand = "YOUTUBETOLEARN",
  topic: customTopic,
  mode = "card",
  onReadBook,
  onDownloadPdf,
  pdfUrl,
  className = "",
  style = {}
}) {
  const [isHovered, setIsHovered] = useState(false);

  // Derive topic cleanly
  const topic = customTopic || video?.title || "Technical Knowledge Book";
  const durationMins = Math.round((video?.duration_seconds || 0) / 60);

  // Realistic stacked paper edge shadow simulation
  const pageLayers = 8;
  const pagesShadow = useMemo(() => {
    return Array.from({ length: pageLayers }, (_, i) => {
      const n = i + 1;
      return `${-n}px ${n}px 0 ${n % 2 ? "#d5d5d8" : "#ffffff"}`;
    }).join(", ");
  }, []);

  if (mode === "hero") {
    // Upright Luxury White Architectural Book Cover Mode (Publication Cover Page)
    return (
      <div 
        className={`book-cover-hero-container ${className}`} 
        style={{ 
          display: 'grid', 
          placeItems: 'center', 
          padding: '16px 10px',
          ...style 
        }}
      >
        <div style={{
          width: '320px',
          height: '460px',
          filter: 'drop-shadow(0 20px 30px rgba(0, 0, 0, 0.45))'
        }}>
          <article
            aria-label={`${brand}: ${topic}`}
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              overflow: 'hidden',
              borderRadius: '8px',
              background: '#FFFFFF',
              boxShadow: `${pagesShadow}, 0 15px 35px rgba(0,0,0,.35)`,
              color: '#0F172A',
              fontFamily: SANS,
              borderLeft: '7px solid #1E40AF',
              borderRight: '1px solid #CBD5E1',
              borderTop: '1px solid #E2E8F0',
              borderBottom: '1px solid #CBD5E1'
            }}
          >
            {/* Hardcover Spine Gold Accent */}
            <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: '2px', background: '#F59E0B' }} />

            {/* Corner registration marks */}
            <div style={{ position: 'absolute', top: 16, right: 18, display: 'grid', gridTemplateColumns: 'repeat(2, 4px)', gap: 5 }}>
              {[0, 1, 2, 3].map((i) => (
                <span key={i} style={{ width: 4, height: 4, borderRadius: '50%', background: '#94A3B8', opacity: 0.7 }} />
              ))}
            </div>

            {/* Top Brand Imprint with Official Logo */}
            <div style={{ position: 'absolute', top: 16, left: 18, right: 40, display: 'flex', alignItems: 'center', gap: 8 }}>
              <YoutubetolearnLogoIcon size={26} variant="luxury-white" animated={false} />
              <div>
                <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: '0.08em', color: '#0F172A' }}>
                  {brand}
                </div>
                <div style={{ fontSize: 7, fontWeight: 800, letterSpacing: '0.05em', color: '#1E40AF', textTransform: 'uppercase' }}>
                  TECHNICAL PRESS • 2026
                </div>
              </div>
            </div>

            {/* Dual Hairline Accent */}
            <div style={{ position: 'absolute', top: 48, left: 18, right: 18, height: 1.5, background: '#2563EB' }} />
            <div style={{ position: 'absolute', top: 51, left: 18, right: 18, height: 1, background: '#F59E0B' }} />

            {/* Video Thumbnail Display (16:9 ratio in museum frame) */}
            {video?.thumbnail_url ? (
              <div style={{
                position: 'absolute',
                top: 60,
                left: 18,
                right: 18,
                aspectRatio: '16 / 9',
                maxHeight: '155px',
                borderRadius: '6px',
                overflow: 'hidden',
                border: '1.5px solid #CBD5E1',
                boxShadow: '0 8px 18px rgba(15, 23, 42, 0.12)',
                background: '#0B0F19'
              }}>
                <img 
                  src={video.thumbnail_url} 
                  alt={video.title || 'Video Cover'} 
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} 
                />
              </div>
            ) : null}

            {/* Verified publisher seal badge */}
            <div style={{
              position: 'absolute',
              top: 68,
              right: 24,
              padding: '3px 8px',
              borderRadius: '20px',
              background: '#059669',
              boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
              fontSize: 9,
              color: '#ffffff',
              fontWeight: 800,
              letterSpacing: '0.04em'
            }}>
              ✓ VERIFIED
            </div>

            {/* Brand + Topic block */}
            <div style={{ position: 'absolute', left: 18, right: 18, bottom: 48 }}>
              <div style={{
                fontSize: 8.5,
                fontWeight: 800,
                letterSpacing: '0.1em',
                color: '#D97706',
                textTransform: 'uppercase',
                marginBottom: 3
              }}>
                Technical Knowledge Book
              </div>
              <h2 style={{
                margin: 0,
                fontSize: '18px',
                lineHeight: 1.2,
                fontWeight: 900,
                letterSpacing: '-0.02em',
                color: '#0F172A',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden'
              }}>
                {topic}
              </h2>
              <div style={{ width: 28, height: 2.5, background: '#2563EB', margin: '7px 0 6px', borderRadius: 1.5 }} />
              <p style={{
                margin: 0,
                fontSize: 10,
                lineHeight: 1.35,
                color: '#475569',
                fontWeight: 500,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden'
              }}>
                A Comprehensive Visual Guide &amp; Reference Architecture Manual
              </p>
            </div>

            {/* Bottom barcode & imprint indicators */}
            <div style={{
              position: 'absolute',
              left: 18,
              right: 18,
              bottom: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderTop: '1px solid #E2E8F0',
              paddingTop: '6px',
              fontSize: 8,
              color: '#64748B'
            }}>
              <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>||| | |||| |||</span>
              <span style={{ fontWeight: 800, color: '#2563EB', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Youtubetolearn Press</span>
              <span style={{ fontWeight: 700, color: '#059669' }}>2026</span>
            </div>
          </article>
        </div>
      </div>
    );
  }

  // Standard Catalog Card Mode (Optimized for VideoToBookView grid)
  return (
    <div 
      className={`book-card-item ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        background: 'var(--surface, #1e222d)',
        border: '2px solid #000000',
        borderRadius: 'var(--radius-md, 14px)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxShadow: isHovered 
          ? '0 16px 32px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(242, 182, 50, 0.3)' 
          : '0 4px 14px rgba(0, 0, 0, 0.35)',
        transition: 'all 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
        transform: isHovered ? 'translateY(-4px)' : 'none',
        ...style
      }}
    >
      {/* 3D Book Jacket Presentation Header */}
      <div style={{
        position: 'relative',
        height: '240px',
        padding: '16px',
        overflow: 'hidden',
        background: `
          repeating-linear-gradient(94deg, rgba(255,255,255,.03) 0 1px, transparent 1px 5px),
          radial-gradient(130% 100% at 25% 20%, #2e2e32 0%, #141416 75%)`,
        borderBottom: '2px solid #000000',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        color: '#ffffff',
        fontFamily: SANS
      }}>
        {/* Physical stacked paper edge shadow inside the jacket */}
        <div style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          width: '8px',
          background: 'linear-gradient(to right, rgba(0,0,0,0.5), #ffffff 40%, #e2e8f0 70%, #94a3b8 100%)',
          opacity: 0.85
        }} />

        {/* Top Header Row: Official Logo & Brand Badge */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 2 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <YoutubetolearnLogoIcon size={26} animated={false} />
            <span style={{
              fontSize: '13px',
              fontWeight: 800,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: '#ffffff',
              textShadow: '0 1px 3px rgba(0,0,0,0.8)'
            }}>
              {brand}
            </span>
          </div>

          {/* Verified Publisher Seal */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '3px 9px',
            borderRadius: '20px',
            background: 'linear-gradient(135deg, #2E8B57 0%, #1E663B 100%)',
            border: '1px solid rgba(255,255,255,0.25)',
            boxShadow: '0 2px 6px rgba(0,0,0,0.4)',
            fontSize: '11px',
            fontWeight: 700,
            color: '#ffffff'
          }}>
            <span>✓</span>
            <span style={{ letterSpacing: '0.04em' }}>VERIFIED</span>
          </div>
        </div>

        {/* Video Thumbnail Display (16:9 ratio, distortion-free) */}
        {video?.thumbnail_url ? (
          <div style={{
            position: 'absolute',
            top: '36px',
            right: '16px',
            width: '144px',
            height: '81px',
            borderRadius: '8px',
            overflow: 'hidden',
            border: '1.5px solid rgba(255, 255, 255, 0.25)',
            boxShadow: '0 8px 18px rgba(0, 0, 0, 0.65)',
            transform: isHovered ? 'scale(1.04)' : 'scale(1)',
            transition: 'all 0.3s ease',
            pointerEvents: 'none'
          }}>
            <img 
              src={video.thumbnail_url} 
              alt={video.title || 'Video Thumbnail'} 
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
            <div style={{
              position: 'absolute',
              top: 0, left: 0, right: 0, bottom: 0,
              background: 'linear-gradient(to top, rgba(0,0,0,0.4) 0%, transparent 60%)'
            }} />
          </div>
        ) : null}

        {/* Topic Title & Amber Accent Line */}
        <div style={{ position: 'relative', zIndex: 2, marginTop: 'auto', maxWidth: '78%' }}>
          <div style={{ width: 28, height: 3, background: AMBER, marginBottom: 8, borderRadius: 2 }} />
          <div style={{
            fontSize: '10px',
            fontWeight: 700,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: AMBER,
            marginBottom: '4px'
          }}>
            Video Topic & Reference
          </div>
          <h4 style={{
            margin: 0,
            fontSize: '15px',
            fontWeight: 700,
            color: '#F8FAFC',
            lineHeight: 1.3,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            textShadow: '0 2px 4px rgba(0,0,0,0.7)'
          }}>
            {topic}
          </h4>
        </div>

        {/* Bottom row badges: Video duration, Code, Citations */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: '8px',
          borderTop: '1px solid rgba(255,255,255,0.12)',
          fontSize: '11px',
          color: 'rgba(255,255,255,0.8)',
          zIndex: 2
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span title="Video duration" style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
              ▶ {durationMins > 0 ? `${durationMins}m` : 'Video'}
            </span>
            <span title="Synthesized Code Patterns" style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 700 }}>
              {"</>"} Code
            </span>
            <span title="Verified Citations">
              ❝ Citations
            </span>
          </div>
          <span style={{ fontSize: '10px', opacity: 0.75, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
            Technical Book
          </span>
        </div>
      </div>

      {/* Card Content & Action Area */}
      <div style={{ padding: '18px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div>
          {/* Channel / Author metadata */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary, #94a3b8)', fontWeight: 600 }}>
              {video?.channel_name || 'Technical Tutorial'}
            </span>
            <span style={{
              fontSize: '11px',
              padding: '2px 8px',
              borderRadius: '6px',
              background: 'rgba(99, 102, 241, 0.15)',
              color: '#818cf8',
              fontWeight: 600
            }}>
              PDF Ready
            </span>
          </div>

          {/* Full Video Title */}
          <h3 style={{
            margin: '0 0 12px 0',
            fontSize: '15px',
            fontWeight: 600,
            color: 'var(--text-primary, #f8fafc)',
            lineHeight: 1.4,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden'
          }}>
            {video?.title}
          </h3>

          {/* Metadata chips */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '16px',
            fontSize: '12.5px',
            color: 'var(--text-muted, #64748b)'
          }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Clock size={13} style={{ color: 'var(--primary, #6366f1)' }} /> {durationMins} Mins
            </span>
            <span>•</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Layers size={13} style={{ color: AMBER }} /> Generative Map
            </span>
          </div>
        </div>

        {/* Action Buttons: Read Book & Download PDF */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '10px',
          marginTop: '8px',
          borderTop: '2px solid #000000',
          paddingTop: '14px'
        }}>
          <button 
            onClick={() => onReadBook && onReadBook(video)}
            className="btn-primary"
            style={{
              padding: '9px 14px',
              fontSize: '13px',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              cursor: 'pointer'
            }}
          >
            <Eye size={15} /> Read Book
          </button>

          <a 
            href={pdfUrl}
            target="_blank"
            rel="noreferrer"
            download
            className="btn-glass"
            style={{
              padding: '9px 14px',
              fontSize: '13px',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              textDecoration: 'none'
            }}
          >
            <Download size={14} style={{ color: 'var(--primary, #6366f1)' }} /> Download PDF
          </a>
        </div>
      </div>
    </div>
  );
}
