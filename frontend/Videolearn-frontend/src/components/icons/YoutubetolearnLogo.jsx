import React from 'react';

/**
 * Youtubetolearn Brand Logo & Icon Component
 * Faithfully translated from the official brand mark:
 * - Rounded Play Triangle (Video intelligence)
 * - 5 Emerging Circuit Data Traces & 3 Terminal Connection Nodes (Knowledge distillation & AI neural synthesis)
 * - High-visibility production-grade contrast across both Light & Dark modes
 */

export function YoutubetolearnLogoIcon({
  size = 28,
  className = '',
  variant = 'theme', // 'theme' | 'amber'
  animated = true,
  ...props
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={(size * 80) / 102}
      viewBox="0 0 102 80"
      fill="none"
      className={`ytl-logo-icon ${animated ? 'ytl-animated' : ''} ${variant === 'amber' ? 'ytl-amber-accent' : variant === 'luxury-white' ? 'ytl-logo-luxury-white' : 'ytl-theme-accent'} ${className}`}
      {...props}
    >
      {/* 1. Main Rounded Play Triangle */}
      <path
        d="M 12 14 C 9 14, 7 16.5, 7 20 L 7 60 C 7 63.5, 9 66, 12 66 C 13.8 66, 15.5 65, 17 63.8 L 45 43.8 C 47.5 42, 47.5 38, 45 36.2 L 17 16.2 C 15.5 15, 13.8 14, 12 14 Z"
        className="ytl-play-triangle"
      />

      {/* 2. Row 1: Top Angled Circuit Branch + Terminal Node */}
      <g className="ytl-circuit-group ytl-circuit-top">
        <path
          d="M 25 24 L 38 13 L 64 13"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="ytl-trace ytl-trace-1"
        />
        <circle
          cx="74"
          cy="13"
          r="6"
          className="ytl-node ytl-node-1"
        />
      </g>

      {/* 3. Row 2: Upper-Middle Horizontal Data Bar */}
      <path
        d="M 46 26.5 L 68 26.5"
        strokeLinecap="round"
        className="ytl-data-bar ytl-bar-upper"
      />

      {/* 4. Row 3: Center Extended Circuit Branch + Terminal Node */}
      <g className="ytl-circuit-group ytl-circuit-mid">
        <path
          d="M 48 40 L 80 40"
          strokeLinecap="round"
          className="ytl-trace ytl-trace-2"
        />
        <circle
          cx="89"
          cy="40"
          r="6"
          className="ytl-node ytl-node-2"
        />
      </g>

      {/* 5. Row 4: Lower-Middle Horizontal Data Bar */}
      <path
        d="M 46 53.5 L 68 53.5"
        strokeLinecap="round"
        className="ytl-data-bar ytl-bar-lower"
      />

      {/* 6. Row 5: Bottom Angled Circuit Branch + Terminal Node */}
      <g className="ytl-circuit-group ytl-circuit-bot">
        <path
          d="M 25 56 L 38 67 L 64 67"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="ytl-trace ytl-trace-3"
        />
        <circle
          cx="74"
          cy="67"
          r="6"
          className="ytl-node ytl-node-3"
        />
      </g>
    </svg>
  );
}

/**
 * Full Brand Logo (Icon + Styled Geometric Wordmark)
 */
export function YoutubetolearnFullLogo({
  size = 28,
  showText = true,
  className = '',
  ...props
}) {
  return (
    <div
      className={`ytl-full-logo ${className}`}
      style={{ display: 'inline-flex', alignItems: 'center', gap: '12px' }}
      {...props}
    >
      <div className="sidebar-logo-badge">
        <YoutubetolearnLogoIcon size={size} />
      </div>
      {showText && (
        <span className="logo-brand-text">
          Youtubetolearn
        </span>
      )}
    </div>
  );
}

export default YoutubetolearnLogoIcon;
