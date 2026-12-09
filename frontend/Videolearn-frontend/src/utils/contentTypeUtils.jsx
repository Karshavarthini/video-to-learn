import React from 'react';
import { 
  Code, GraduationCap, Briefcase, MessageSquare, 
  Film, Wrench, Monitor, Star, Newspaper, FileText 
} from 'lucide-react';

export const CONTENT_TYPES = [
  "ALL",
  "Technical Tutorial",
  "Educational Lecture",
  "Business Presentation",
  "Interview",
  "Documentary",
  "How-To",
  "Product Demo",
  "Review",
  "News/Analysis"
];

export const CATEGORY_CONFIG = {
  "Technical Tutorial": {
    label: "Technical Tutorial",
    color: "#0ea5e9",
    bgSoft: "rgba(14, 165, 233, 0.12)",
    icon: Code
  },
  "Educational Lecture": {
    label: "Educational Lecture",
    color: "#8b5cf6",
    bgSoft: "rgba(139, 92, 246, 0.12)",
    icon: GraduationCap
  },
  "Business Presentation": {
    label: "Business Presentation",
    color: "#f59e0b",
    bgSoft: "rgba(245, 158, 11, 0.12)",
    icon: Briefcase
  },
  "Interview": {
    label: "Interview",
    color: "#10b981",
    bgSoft: "rgba(16, 185, 129, 0.12)",
    icon: MessageSquare
  },
  "Documentary": {
    label: "Documentary",
    color: "#f43f5e",
    bgSoft: "rgba(244, 63, 94, 0.12)",
    icon: Film
  },
  "How-To": {
    label: "How-To Guide",
    color: "#14b8a6",
    bgSoft: "rgba(20, 184, 166, 0.12)",
    icon: Wrench
  },
  "Product Demo": {
    label: "Product Demo",
    color: "#d946ef",
    bgSoft: "rgba(217, 70, 239, 0.12)",
    icon: Monitor
  },
  "Review": {
    label: "Review & Analysis",
    color: "#eab308",
    bgSoft: "rgba(234, 179, 8, 0.12)",
    icon: Star
  },
  "News/Analysis": {
    label: "News & Commentary",
    color: "#3b82f6",
    bgSoft: "rgba(59, 130, 246, 0.12)",
    icon: Newspaper
  }
};

export function getCategoryMeta(type) {
  return CATEGORY_CONFIG[type] || {
    label: type || "Technical Tutorial",
    color: "#0ea5e9",
    bgSoft: "rgba(14, 165, 233, 0.12)",
    icon: FileText
  };
}

export function ContentTypeBadge({ type, size = "md" }) {
  const meta = getCategoryMeta(type);
  const IconComponent = meta.icon;

  const isSmall = size === "sm";

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: isSmall ? '4px' : '6px',
        padding: isSmall ? '2px 8px' : '4px 10px',
        borderRadius: '12px',
        fontSize: isSmall ? '11px' : '12px',
        fontWeight: 500,
        backgroundColor: meta.bgSoft,
        color: meta.color,
        border: `1px solid ${meta.color}33`,
        whiteSpace: 'nowrap'
      }}
    >
      <IconComponent size={isSmall ? 12 : 14} />
      <span>{meta.label}</span>
    </span>
  );
}
