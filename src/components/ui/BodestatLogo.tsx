import React from 'react';

interface BodestatLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
}

export const BodestatLogo: React.FC<BodestatLogoProps> = ({ 
  size = 'md', 
  showText = false,
  className = '' 
}) => {
  const sizeMap = {
    sm: { icon: 32, bars: [8, 14, 20, 24], text: 'text-lg' },
    md: { icon: 48, bars: [12, 20, 28, 34], text: 'text-xl' },
    lg: { icon: 64, bars: [16, 26, 36, 44], text: 'text-2xl' },
    xl: { icon: 80, bars: [20, 32, 44, 54], text: 'text-3xl' },
  };

  const config = sizeMap[size];
  const barWidth = size === 'sm' ? 4 : size === 'md' ? 6 : size === 'lg' ? 8 : 10;
  const gap = size === 'sm' ? 2 : size === 'md' ? 3 : 4;

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* Icon - 4 vertical bars with gradient */}
      <svg 
        width={config.icon} 
        height={config.icon} 
        viewBox="0 0 48 48" 
        fill="none"
        className="flex-shrink-0"
      >
        <defs>
          <linearGradient id="bodestat-gradient" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="50%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
        </defs>
        {/* Bar 1 - shortest */}
        <rect x="4" y="30" width="6" height="12" rx="3" fill="url(#bodestat-gradient)" />
        {/* Bar 2 */}
        <rect x="14" y="20" width="6" height="22" rx="3" fill="url(#bodestat-gradient)" />
        {/* Bar 3 */}
        <rect x="24" y="12" width="6" height="30" rx="3" fill="url(#bodestat-gradient)" />
        {/* Bar 4 - tallest, most cyan */}
        <rect x="34" y="6" width="6" height="36" rx="3" fill="url(#bodestat-gradient)" />
      </svg>

      {/* Text */}
      {showText && (
        <span className={`font-bold tracking-tight text-foreground ${config.text}`}>
          bodestat
        </span>
      )}
    </div>
  );
};