import React from 'react';
import { ChevronLeft, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { cn } from '@/lib/utils';

interface HeaderProps {
  title: string;
  showBack?: boolean;
  showClose?: boolean;
  rightAction?: React.ReactNode;
  transparent?: boolean;
  sticky?: boolean;
  onBack?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  showBack = false,
  showClose = false,
  rightAction,
  transparent = false,
  sticky = true,
  onBack,
}) => {
  const { goBack } = useApp();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      goBack();
    }
  };

  return (
    <header className={cn(
      "pt-safe px-4 py-3 flex items-center justify-between gap-4 z-40",
      sticky && "sticky top-0",
      transparent ? "bg-transparent" : "glass border-b border-border/50"
    )}>
      <div className="w-10">
        {(showBack || showClose) && (
          <button
            onClick={handleBack}
            className="w-10 h-10 rounded-full flex items-center justify-center text-foreground hover:bg-secondary transition-colors"
          >
            {showClose ? <X size={20} /> : <ChevronLeft size={24} />}
          </button>
        )}
      </div>
      
      <h1 className="flex-1 text-center text-lg font-semibold text-foreground truncate">
        {title}
      </h1>
      
      <div className="w-10 flex justify-end">
        {rightAction}
      </div>
    </header>
  );
};