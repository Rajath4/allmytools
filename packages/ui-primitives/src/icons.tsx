import type { JSX } from 'preact';

interface IconProps {
  class?: string;
  size?: number;
}

const base = (size = 18, cls = '') => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 1.75,
  'stroke-linecap': 'round' as const,
  'stroke-linejoin': 'round' as const,
  class: cls,
  'aria-hidden': true,
});

export function ToolIcon({ name, size = 18, class: cls = '' }: { name: string; size?: number; class?: string }): JSX.Element {
  switch (name) {
    case 'cutout':
    case 'sparkles':
      // Precision subject-isolation crop frame (replaces generic AI sparkles)
      return (
        <svg {...base(size, cls)}>
          <path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9" />
          <path d="M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9" />
          <path d="M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15" />
          <path d="M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15" />
          <circle cx="12" cy="10" r="2.25" />
          <path d="M8.5 16.5c.7-1.9 2-2.8 3.5-2.8s2.8.9 3.5 2.8" />
        </svg>
      );
    case 'merge':
      return (
        <svg {...base(size, cls)}>
          <path d="M8 6H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3" />
          <path d="M16 6h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-3" />
          <path d="m12 15-3-3 3-3" />
          <path d="M9 12h12" />
        </svg>
      );
    case 'split':
      return (
        <svg {...base(size, cls)}>
          <circle cx="6" cy="6" r="3" />
          <circle cx="6" cy="18" r="3" />
          <path d="M20 4 8.12 15.88" />
          <path d="M14.47 14.48 20 20" />
          <path d="M8.12 8.12 12 12" />
        </svg>
      );
    case 'compress':
      return (
        <svg {...base(size, cls)}>
          <path d="M4 14h6v6" />
          <path d="M20 10h-6V4" />
          <path d="m14 10 7-7" />
          <path d="m3 21 7-7" />
        </svg>
      );
    case 'organize':
      return (
        <svg {...base(size, cls)}>
          <rect width="7" height="7" x="3" y="3" rx="1" />
          <rect width="7" height="7" x="14" y="3" rx="1" />
          <rect width="7" height="7" x="14" y="14" rx="1" />
          <rect width="7" height="7" x="3" y="14" rx="1" />
        </svg>
      );
    case 'pdf-to-img':
      return (
        <svg {...base(size, cls)}>
          <rect width="18" height="18" x="3" y="3" rx="2" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />
        </svg>
      );
    case 'img-to-pdf':
      return (
        <svg {...base(size, cls)}>
          <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
          <polyline points="14 2 14 8 20 8" />
          <path d="M12 18v-6" />
          <path d="m9 15 3-3 3 3" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...base(size, cls)}>
          <rect width="18" height="11" x="3" y="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      );
    case 'unlock':
      return (
        <svg {...base(size, cls)}>
          <rect width="18" height="11" x="3" y="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 9.9-1" />
        </svg>
      );
    case 'watermark':
      return (
        <svg {...base(size, cls)}>
          <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
        </svg>
      );
    case 'sign':
      return (
        <svg {...base(size, cls)}>
          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
          <path d="M2 22h20" />
        </svg>
      );
    case 'edit':
      return (
        <svg {...base(size, cls)}>
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
      );
    case 'crop':
      return (
        <svg {...base(size, cls)}>
          <path d="M6 2v14a2 2 0 0 0 2 2h14" />
          <path d="M18 22V8a2 2 0 0 0-2-2H2" />
        </svg>
      );
    case 'redact':
      return (
        <svg {...base(size, cls)}>
          <rect width="18" height="18" x="3" y="3" rx="2" />
          <path d="M7 9h10" />
          <path d="M7 15h6" />
          <path d="m3 3 18 18" />
        </svg>
      );
    case 'markdown':
      return (
        <svg {...base(size, cls)}>
          <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
          <polyline points="14 2 14 8 20 8" />
          <path d="M8 13h8" />
          <path d="M8 17h5" />
        </svg>
      );
    case 'compare':
      return (
        <svg {...base(size, cls)}>
          <rect width="8" height="16" x="2" y="4" rx="1.5" />
          <rect width="8" height="16" x="14" y="4" rx="1.5" />
          <path d="M10 12h4" />
        </svg>
      );
    case 'repair':
      return (
        <svg {...base(size, cls)}>
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      );
    case 'scan':
      return (
        <svg {...base(size, cls)}>
          <path d="M3 7V5a2 2 0 0 1 2-2h2" />
          <path d="M17 3h2a2 2 0 0 1 2 2v2" />
          <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
          <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'forms':
      return (
        <svg {...base(size, cls)}>
          <rect width="18" height="18" x="3" y="3" rx="2" />
          <path d="M8 8h8" />
          <path d="M8 12h8" />
          <path d="M8 16h5" />
        </svg>
      );
    case 'ocr':
      return (
        <svg {...base(size, cls)}>
          <path d="M4 7V5a2 2 0 0 1 2-2h2" />
          <path d="M16 3h2a2 2 0 0 1 2 2v2" />
          <path d="M20 17v2a2 2 0 0 1-2 2h-2" />
          <path d="M8 21H6a2 2 0 0 1-2-2v-2" />
          <path d="M8 12h8" />
          <path d="M12 8v8" />
        </svg>
      );
    case 'resize':
      return (
        <svg {...base(size, cls)}>
          <path d="M15 3h6v6" />
          <path d="M9 21H3v-6" />
          <path d="M21 3 14 10" />
          <path d="M3 21 10 14" />
        </svg>
      );
    case 'convert':
      return (
        <svg {...base(size, cls)}>
          <path d="M16 3h5v5" />
          <path d="M4 20 21 3" />
          <path d="M21 16v5h-5" />
          <path d="M15 15 21 21" />
          <path d="M4 4 9 9" />
        </svg>
      );
    case 'exif':
      return (
        <svg {...base(size, cls)}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 16v-4" />
          <path d="M12 8h.01" />
        </svg>
      );
    case 'vector':
      return (
        <svg {...base(size, cls)}>
          <path d="M12 19 19 12 22 15 15 22 12 19Z" />
          <path d="M18 13 16.5 5.5 2 2 5.5 16.5 13 18l5-5Z" />
          <path d="m2 2 7.586 7.586" />
          <circle cx="11" cy="11" r="2" />
        </svg>
      );
    case 'upscale':
      return (
        <svg {...base(size, cls)}>
          <rect width="8" height="8" x="3" y="13" rx="1.5" />
          <rect width="12" height="12" x="9" y="3" rx="1.5" />
          <path d="m13 11 4-4" />
          <path d="M14 7h3v3" />
        </svg>
      );
    case 'eraser':
      return (
        <svg {...base(size, cls)}>
          <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21" />
          <path d="M22 21H7" />
          <path d="m5 11 9 9" />
        </svg>
      );
    case 'blur':
      return (
        <svg {...base(size, cls)}>
          <circle cx="12" cy="12" r="9" stroke-dasharray="2.5 2.5" />
          <circle cx="12" cy="12" r="4.5" />
        </svg>
      );
    case 'favicon':
      return (
        <svg {...base(size, cls)}>
          <rect width="18" height="18" x="3" y="3" rx="3" />
          <path d="M3 9h18" />
          <circle cx="7.5" cy="6" r="0.8" fill="currentColor" stroke="none" />
          <rect width="6" height="6" x="9" y="12" rx="1" />
        </svg>
      );
    case 'collage':
      return (
        <svg {...base(size, cls)}>
          <rect width="18" height="18" x="3" y="3" rx="2" />
          <path d="M3 12h18" />
          <path d="M12 3v18" />
        </svg>
      );
    case 'video':
      return (
        <svg {...base(size, cls)}>
          <rect width="15" height="14" x="2" y="5" rx="2" />
          <path d="m17 10 5-3v10l-5-3" />
        </svg>
      );
    case 'audio':
    case 'waveform':
      return (
        <svg {...base(size, cls)}>
          <path d="M3 12h2" />
          <path d="M7 8v8" />
          <path d="M11 4v16" />
          <path d="M15 7v10" />
          <path d="M19 10v4" />
        </svg>
      );
    case 'subtitles':
      return (
        <svg {...base(size, cls)}>
          <rect width="20" height="14" x="2" y="5" rx="2" />
          <path d="M6 12h4" />
          <path d="M14 12h4" />
          <path d="M6 15h8" />
        </svg>
      );
    case 'record':
      return (
        <svg {...base(size, cls)}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="3.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'sql':
      return (
        <svg {...base(size, cls)}>
          <ellipse cx="12" cy="5" rx="8" ry="3" />
          <path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5" />
          <path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3" />
        </svg>
      );
    case 'archive':
      return (
        <svg {...base(size, cls)}>
          <rect width="18" height="16" x="3" y="4" rx="2" />
          <path d="M3 9h18" />
          <path d="M10 13h4" />
        </svg>
      );
    case 'qr':
      return (
        <svg {...base(size, cls)}>
          <rect width="6" height="6" x="3" y="3" rx="1" />
          <rect width="6" height="6" x="15" y="3" rx="1" />
          <rect width="6" height="6" x="3" y="15" rx="1" />
          <path d="M15 15h3v3h-3z" />
          <path d="M21 15v6h-6" />
        </svg>
      );
    case 'diff':
      return (
        <svg {...base(size, cls)}>
          <path d="M8 6h13" />
          <path d="M8 12h13" />
          <path d="M8 18h13" />
          <path d="M3 6h2" />
          <path d="M4 5v2" />
          <path d="M3 18h2" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...base(size, cls)}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'code':
      return (
        <svg {...base(size, cls)}>
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      );
    case 'workflow':
      return (
        <svg {...base(size, cls)}>
          <rect width="6" height="6" x="3" y="3" rx="1.5" />
          <rect width="6" height="6" x="15" y="15" rx="1.5" />
          <path d="M9 6h4a2 2 0 0 1 2 2v7" />
          <path d="M15 9h3" />
        </svg>
      );
    case 'sliders':
      return (
        <svg {...base(size, cls)}>
          <line x1="4" x2="20" y1="6" y2="6" />
          <line x1="4" x2="20" y1="12" y2="12" />
          <line x1="4" x2="20" y1="18" y2="18" />
          <circle cx="9" cy="6" r="2" fill="currentColor" />
          <circle cx="15" cy="12" r="2" fill="currentColor" />
          <circle cx="10" cy="18" r="2" fill="currentColor" />
        </svg>
      );
    default:
      return (
        <svg {...base(size, cls)}>
          <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
        </svg>
      );
  }
}

export const IconSearch = ({ size = 16, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </svg>
);

export const IconUpload = ({ size = 24, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" x2="12" y1="3" y2="15" />
  </svg>
);

export const IconDownload = ({ size = 16, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" x2="12" y1="15" y2="3" />
  </svg>
);

export const IconShield = ({ size = 15, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

export const IconClose = ({ size = 18, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

export const IconChevronDown = ({ size = 16, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);

export const IconRotate = ({ size = 15, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
    <path d="M21 3v5h-5" />
  </svg>
);

export const IconTrash = ({ size = 15, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <path d="M3 6h18" />
    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
  </svg>
);

export const IconUndo = ({ size = 15, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <path d="M3 7v6h6" />
    <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
  </svg>
);

export const IconRedo = ({ size = 15, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <path d="M21 7v6h-6" />
    <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13" />
  </svg>
);

export const IconArrowRight = ({ size = 15, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
);

export const IconSun = ({ size = 16, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2m-7.07-14.93 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2m-14.93 7.07 1.41-1.41m11.32-11.32 1.41-1.41" />
  </svg>
);

export const IconMoon = ({ size = 16, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </svg>
);

export const IconEye = ({ size = 15, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

export const IconCopy = ({ size = 15, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
  </svg>
);

export const IconZoomIn = ({ size = 14, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
    <path d="M11 8v6" />
    <path d="M8 11h6" />
  </svg>
);

export const IconCheck = ({ size = 14, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

export const IconFolder = ({ size = 15, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
  </svg>
);

export const IconZoomOut = ({ size = 14, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
    <path d="M8 11h6" />
  </svg>
);

export const IconSliders = ({ size = 15, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <line x1="4" x2="20" y1="6" y2="6" />
    <line x1="4" x2="20" y1="12" y2="12" />
    <line x1="4" x2="20" y1="18" y2="18" />
    <circle cx="9" cy="6" r="2" fill="currentColor" />
    <circle cx="15" cy="12" r="2" fill="currentColor" />
    <circle cx="10" cy="18" r="2" fill="currentColor" />
  </svg>
);

export const IconRefresh = ({ size = 14, class: cls = '' }: IconProps) => (
  <svg {...base(size, cls)}>
    <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
    <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
    <path d="M16 16h5v5" />
  </svg>
);
