import React from 'react';

/**
 * 21st.dev inspired Animated Sidebar Icons
 * Features:
 * - Fluid hover-triggered line animations & stroke-dash drawing
 * - Kinetic micro-interactions matching 21st.dev motion standards
 * - GPU accelerated CSS transitions & keyframe transforms
 * - Reactive to parent (.nav-item:hover, .nav-item.active, etc.)
 */

// 1. DASHBOARD ICON (Staggered tile expand, line draw & subtle 3D lift)
export function AnimatedDashboard({ size = 18, color = 'currentColor', className = '', strokeWidth = 2, ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`animated-icon animated-dashboard-icon ${className}`}
      {...props}
    >
      {/* Top Left Card */}
      <rect x="3" y="3" width="7" height="9" rx="1.5" className="dash-tile dash-tile-tl" />
      {/* Top Right Card */}
      <rect x="14" y="3" width="7" height="5" rx="1.5" className="dash-tile dash-tile-tr" />
      {/* Bottom Right Card */}
      <rect x="14" y="12" width="7" height="9" rx="1.5" className="dash-tile dash-tile-br" />
      {/* Bottom Left Card */}
      <rect x="3" y="16" width="7" height="5" rx="1.5" className="dash-tile dash-tile-bl" />
    </svg>
  );
}

// 2. VIDEO LIBRARY ICON (Camera frame stroke, lens pop, and spinning/pulsing reels)
export function AnimatedVideo({ size = 18, color = 'currentColor', className = '', strokeWidth = 2, ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`animated-icon animated-video-icon ${className}`}
      {...props}
    >
      {/* Camera Body */}
      <rect x="2" y="6" width="13" height="12" rx="2" className="video-body" />
      {/* Camera Projection Lens */}
      <path d="m15 10 6-3.5v11L15 14v-4Z" className="video-lens" />
      {/* Center Recording / Play Indicator */}
      <polygon points="6.5 10 10.5 12 6.5 14" fill="currentColor" stroke="none" className="video-play-tri" />
      {/* Top mini sensor/tape circle */}
      <circle cx="5.5" cy="8.5" r="0.75" fill="currentColor" className="video-rec-dot" />
    </svg>
  );
}

// 3. VIDEO TO BOOK ICON (Opening book pages, flutter motion & page lines drawing)
export function AnimatedBookOpen({ size = 18, color = 'currentColor', className = '', strokeWidth = 2, ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`animated-icon animated-book-icon ${className}`}
      {...props}
    >
      {/* Left Page Base */}
      <path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z" className="book-page book-page-left" />
      {/* Right Page Base */}
      <path d="M22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z" className="book-page book-page-right" />
      {/* Dynamic Reading Lines inside Left Page */}
      <line x1="5" y1="8.5" x2="8.5" y2="8.5" strokeWidth="1.5" className="book-line book-line-1" />
      <line x1="5" y1="12" x2="8" y2="12" strokeWidth="1.5" className="book-line book-line-2" />
      {/* Dynamic Reading Lines inside Right Page */}
      <line x1="15.5" y1="8.5" x2="19" y2="8.5" strokeWidth="1.5" className="book-line book-line-3" />
      <line x1="16" y1="12" x2="19" y2="12" strokeWidth="1.5" className="book-line book-line-4" />
    </svg>
  );
}

// 4. DOCUMENTATION ICON (Document sheet outline, dog-ear fold curl & animated typewriter lines)
export function AnimatedFileText({ size = 18, color = 'currentColor', className = '', strokeWidth = 2, ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`animated-icon animated-doc-icon ${className}`}
      {...props}
    >
      {/* Document outline */}
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" className="doc-sheet" />
      {/* Folded Top-Right Corner */}
      <polyline points="14 2 14 8 20 8" className="doc-corner" />
      {/* Staggered text lines */}
      <line x1="8" y1="13" x2="16" y2="13" className="doc-line doc-line-1" />
      <line x1="8" y1="17" x2="14" y2="17" className="doc-line doc-line-2" />
      <line x1="8" y1="9.5" x2="11" y2="9.5" className="doc-line doc-line-0" />
    </svg>
  );
}

// 5. SETTINGS ICON (Precision mechanical gear rotation 90deg + expanding center hub)
export function AnimatedSettings({ size = 18, color = 'currentColor', className = '', strokeWidth = 2, ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`animated-icon animated-settings-icon ${className}`}
      {...props}
    >
      <g className="gear-rotor">
        <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" className="gear-outer" />
        <circle cx="12" cy="12" r="3" className="gear-core" />
      </g>
    </svg>
  );
}

// 6. SPARKLES LOGO ICON (Dual constellation twinkle, radiant scale & soft spin)
export function AnimatedSparkles({ size = 20, color = 'currentColor', className = '', strokeWidth = 2, ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`animated-icon animated-sparkles-icon ${className}`}
      {...props}
    >
      {/* Primary Hero Star */}
      <path
        d="m12 3-1.91 5.82a2 2 0 0 1-1.27 1.27L3 12l5.82 1.91a2 2 0 0 1 1.27 1.27L12 21l1.91-5.82a2 2 0 0 1 1.27-1.27L21 12l-5.82-1.91a2 2 0 0 1-1.27-1.27L12 3Z"
        className="sparkle-primary"
      />
      {/* Top-Right Secondary Star */}
      <path d="M19 3v4M17 5h4" strokeWidth="1.8" className="sparkle-satellite sparkle-satellite-tr" />
      {/* Bottom-Left Micro Star */}
      <path d="M5 18v2M4 19h2" strokeWidth="1.8" className="sparkle-satellite sparkle-satellite-bl" />
    </svg>
  );
}

// 7. SUN ICON (Radial beam expansion & clockwise 45deg rotation)
export function AnimatedSun({ size = 16, color = 'currentColor', className = '', strokeWidth = 2, ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`animated-icon animated-sun-icon ${className}`}
      {...props}
    >
      {/* Sun Center */}
      <circle cx="12" cy="12" r="4.5" className="sun-center" />
      {/* Sun Rays Group */}
      <g className="sun-rays">
        <line x1="12" y1="2" x2="12" y2="4.5" />
        <line x1="12" y1="19.5" x2="12" y2="22" />
        <line x1="2" y1="12" x2="4.5" y2="12" />
        <line x1="19.5" y1="12" x2="22" y2="12" />
        <line x1="4.93" y1="4.93" x2="6.7" y2="6.7" />
        <line x1="17.3" y1="17.3" x2="19.07" y2="19.07" />
        <line x1="4.93" y1="19.07" x2="6.7" y2="17.3" />
        <line x1="17.3" y1="6.7" x2="19.07" y2="4.93" />
      </g>
    </svg>
  );
}

// 8. MOON ICON (Crescent pitch tilt & night stars sparkle)
export function AnimatedMoon({ size = 16, color = 'currentColor', className = '', strokeWidth = 2, ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`animated-icon animated-moon-icon ${className}`}
      {...props}
    >
      {/* Crescent body */}
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" className="moon-crescent" />
      {/* Night Sky Stars */}
      <circle cx="18" cy="5" r="0.8" fill="currentColor" stroke="none" className="moon-star moon-star-1" />
      <circle cx="15" cy="2" r="0.5" fill="currentColor" stroke="none" className="moon-star moon-star-2" />
    </svg>
  );
}

// 9. PANEL TOGGLE ICON (Sidebar panel frame with sliding bar & directional chevron)
export function AnimatedPanelToggle({ isCollapsed = false, size = 14, color = 'currentColor', className = '', strokeWidth = 2, ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`animated-icon animated-panel-icon ${isCollapsed ? 'collapsed' : 'expanded'} ${className}`}
      {...props}
    >
      {/* Outer Window */}
      <rect width="18" height="18" x="3" y="3" rx="2" className="panel-box" />
      {/* Sidebar divider line */}
      <path d="M9 3v18" className="panel-divider" />
      {/* Directional Chevron */}
      {isCollapsed ? (
        <path d="m14 9 3 3-3 3" className="panel-arrow panel-arrow-right" />
      ) : (
        <path d="m16 15-3-3 3-3" className="panel-arrow panel-arrow-left" />
      )}
    </svg>
  );
}
