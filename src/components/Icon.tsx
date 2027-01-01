import React from 'react';

export type IconName =
  | 'home'
  | 'bookOpen'
  | 'chart'
  | 'store'
  | 'edit'
  | 'bell'
  | 'users'
  | 'message'
  | 'bookmark'
  | 'eyeOff'
  | 'swords'
  | 'trophy'
  | 'wallet'
  | 'settings'
  | 'user'
  | 'gift'
  | 'ticket'
  | 'help'
  | 'sun'
  | 'moon'
  | 'monitor'
  | 'chevronLeft'
  | 'chevronRight'
  | 'chevronDown'
  | 'check'
  | 'plus'
  | 'cart'
  | 'trash'
  | 'flame'
  | 'calendar'
  | 'share'
  | 'target'
  | 'clock'
  | 'search'
  | 'x'
  | 'menu'
  | 'play'
  | 'sparkles'
  | 'award'
  | 'coin'
  | 'book'
  | 'compass'
  | 'arrowRight'
  | 'arrowUpRight'
  | 'upload'
  | 'lock'
  | 'more';

interface IconProps {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export const Icon: React.FC<IconProps> = ({
  name,
  size = 18,
  strokeWidth = 1.8,
  className,
}) => {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true,
  };

  switch (name) {
    case 'home':
      return (
        <svg {...common}>
          <path d="m3 10 9-7 9 7" />
          <path d="M5 9v11h14V9" />
          <path d="M9 20v-6h6v6" />
        </svg>
      );
    case 'bookOpen':
      return (
        <svg {...common}>
          <path d="M2.5 5.5A3.5 3.5 0 0 1 6 2h3.5A2.5 2.5 0 0 1 12 4.5V21a2.5 2.5 0 0 0-2.5-2.5H6a3.5 3.5 0 0 0-3.5 3.5Z" />
          <path d="M21.5 5.5A3.5 3.5 0 0 0 18 2h-3.5A2.5 2.5 0 0 0 12 4.5V21a2.5 2.5 0 0 1 2.5-2.5H18a3.5 3.5 0 0 1 3.5 3.5Z" />
        </svg>
      );
    case 'chart':
      return (
        <svg {...common}>
          <path d="M4 20V10" />
          <path d="M10 20V4" />
          <path d="M16 20v-7" />
          <path d="M22 20H2" />
        </svg>
      );
    case 'store':
      return (
        <svg {...common}>
          <path d="M3 9.5 4.5 4h15L21 9.5" />
          <path d="M4 9.5V20h16V9.5" />
          <path d="M3 9.5a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
          <path d="M9 20v-5h6v5" />
        </svg>
      );
    case 'edit':
      return (
        <svg {...common}>
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
        </svg>
      );
    case 'bell':
      return (
        <svg {...common}>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>
      );
    case 'users':
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3" />
          <path d="M3 20a6 6 0 0 1 12 0" />
          <path d="M16 5.5a3 3 0 0 1 0 5.5" />
          <path d="M17 14a5 5 0 0 1 4 6" />
        </svg>
      );
    case 'message':
      return (
        <svg {...common}>
          <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z" />
          <path d="M8 9h8M8 13h5" />
        </svg>
      );
    case 'bookmark':
      return (
        <svg {...common}>
          <path d="M6 3h12a1 1 0 0 1 1 1v18l-7-4-7 4V4a1 1 0 0 1 1-1Z" />
        </svg>
      );
    case 'eyeOff':
      return (
        <svg {...common}>
          <path d="m3 3 18 18" />
          <path d="M10.6 5.2A10.5 10.5 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-2.1 3.1" />
          <path d="M6.5 6.5C3.6 8.5 2 12 2 12s4 7 10 7a9.6 9.6 0 0 0 4.1-.9" />
          <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
        </svg>
      );
    case 'swords':
      return (
        <svg {...common}>
          <path d="m14.5 17.5 3 3L21 17l-3-3" />
          <path d="M3 3l7 7" />
          <path d="M5 3 3 5l7 7 2-2Z" />
          <path d="m14.5 14.5 3 3" />
          <path d="m3 21 5-5" />
          <path d="m21 3-7 7" />
          <path d="m19 3 2 2-7 7-2-2Z" />
        </svg>
      );
    case 'trophy':
      return (
        <svg {...common}>
          <path d="M8 4h8v5a4 4 0 0 1-8 0Z" />
          <path d="M8 6H4v2a3 3 0 0 0 3 3M16 6h4v2a3 3 0 0 1-3 3" />
          <path d="M12 13v4M8 21h8M9 17h6" />
        </svg>
      );
    case 'wallet':
      return (
        <svg {...common}>
          <path d="M4 6h15a2 2 0 0 1 2 2v11H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12" />
          <path d="M15 11h6v4h-6a2 2 0 0 1 0-4Z" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...common}>
          <path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h7M15 18h5" />
          <circle cx="16" cy="6" r="2" />
          <circle cx="8" cy="12" r="2" />
          <circle cx="13" cy="18" r="2" />
        </svg>
      );
    case 'user':
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      );
    case 'gift':
      return (
        <svg {...common}>
          <path d="M3 9h18v12H3ZM2 5h20v4H2Z" />
          <path d="M12 5v16" />
          <path d="M12 5C9 5 6 4.5 6 2.5A2.5 2.5 0 0 1 10.5 2C12 2.8 12 5 12 5ZM12 5c3 0 6-.5 6-2.5A2.5 2.5 0 0 0 13.5 2C12 2.8 12 5 12 5Z" />
        </svg>
      );
    case 'ticket':
      return (
        <svg {...common}>
          <path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4Z" />
          <path d="M14 6v3M14 11v2M14 15v3" />
        </svg>
      );
    case 'help':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9a2.7 2.7 0 1 1 4.3 2.2c-1.2.8-1.8 1.4-1.8 2.8" />
          <path d="M12 17.5h.01" />
        </svg>
      );
    case 'sun':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      );
    case 'moon':
      return (
        <svg {...common}>
          <path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z" />
        </svg>
      );
    case 'monitor':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="13" rx="2" />
          <path d="M8 21h8M12 17v4" />
        </svg>
      );
    case 'chevronLeft':
      return (
        <svg {...common}>
          <path d="m15 18-6-6 6-6" />
        </svg>
      );
    case 'chevronRight':
      return (
        <svg {...common}>
          <path d="m9 18 6-6-6-6" />
        </svg>
      );
    case 'chevronDown':
      return (
        <svg {...common}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    case 'check':
      return (
        <svg {...common}>
          <path d="m5 12 4 4L19 6" />
        </svg>
      );
    case 'plus':
      return (
        <svg {...common}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case 'cart':
      return (
        <svg {...common}>
          <circle cx="9" cy="20" r="1" />
          <circle cx="18" cy="20" r="1" />
          <path d="M2 3h3l2.4 11.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L21 7H6" />
        </svg>
      );
    case 'trash':
      return (
        <svg {...common}>
          <path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6" />
        </svg>
      );
    case 'flame':
      return (
        <svg {...common}>
          <path d="M12 22c4 0 7-2.8 7-7 0-3.1-2-5.5-4.2-7.4.2 2-1 3.4-2.2 3.8.2-3.5-1.4-7-4.1-9.4.2 3.8-3.5 6.8-3.5 11.5C5 18.2 8 22 12 22Z" />
          <path d="M12 22c-1.8 0-3-1.4-3-3.1 0-1.4 1-2.5 2-3.5.1 1.2.7 1.8 1.4 2.1.6-1.1.6-2.3.3-3.2 1.7 1.1 2.3 2.8 2.3 4.6 0 1.7-1.3 3.1-3 3.1Z" />
        </svg>
      );
    case 'calendar':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        </svg>
      );
    case 'share':
      return (
        <svg {...common}>
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4" />
        </svg>
      );
    case 'target':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case 'search':
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        </svg>
      );
    case 'x':
      return (
        <svg {...common}>
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      );
    case 'menu':
      return (
        <svg {...common}>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      );
    case 'play':
      return (
        <svg {...common}>
          <path d="m8 5 11 7-11 7Z" />
        </svg>
      );
    case 'sparkles':
      return (
        <svg {...common}>
          <path d="m12 3 1.3 3.7L17 8l-3.7 1.3L12 13l-1.3-3.7L7 8l3.7-1.3Z" />
          <path d="m19 14 .8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8ZM5 14l.7 1.8L7.5 16l-1.8.7L5 18.5l-.7-1.8L2.5 16l1.8-.7Z" />
        </svg>
      );
    case 'award':
      return (
        <svg {...common}>
          <circle cx="12" cy="9" r="6" />
          <path d="m8.5 14-1.5 7 5-3 5 3-1.5-7" />
        </svg>
      );
    case 'coin':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M14.5 8.5c-.6-.6-1.5-1-2.5-1-1.7 0-3 1-3 2.3 0 2.7 6 1.4 6 4.2 0 1.3-1.3 2.3-3 2.3-1.1 0-2.1-.4-2.8-1.2M12 6v12" />
        </svg>
      );
    case 'book':
      return (
        <svg {...common}>
          <path d="M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2Z" />
          <path d="M7 19a2 2 0 0 1 2-2h10M8 7h7M8 11h5" />
        </svg>
      );
    case 'compass':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="m15.5 8.5-2 5-5 2 2-5Z" />
        </svg>
      );
    case 'arrowRight':
      return (
        <svg {...common}>
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      );
    case 'arrowUpRight':
      return (
        <svg {...common}>
          <path d="M7 17 17 7M8 7h9v9" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...common}>
          <rect x="4" y="10" width="16" height="11" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
          <path d="M12 14v3" />
        </svg>
      );
    case 'upload':
      return (
        <svg {...common}>
          <path d="M12 16V4" />
          <path d="m7 9 5-5 5 5" />
          <path d="M4 20h16" />
        </svg>
      );
    case 'more':
      return (
        <svg {...common}>
          <circle cx="5" cy="12" r="1" fill="currentColor" />
          <circle cx="12" cy="12" r="1" fill="currentColor" />
          <circle cx="19" cy="12" r="1" fill="currentColor" />
        </svg>
      );
  }
};
