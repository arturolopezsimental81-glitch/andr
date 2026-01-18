import React from 'react';
import { cn } from '@/lib/utils';

interface FitnessCardProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'default' | 'large' | 'interactive';
  onClick?: () => void;
  style?: React.CSSProperties;
}

export const FitnessCard: React.FC<FitnessCardProps> = ({
  children,
  className,
  variant = 'default',
  onClick,
  style,
}) => {
  const baseStyles = "bg-card border border-border/50 transition-all duration-200";
  
  const variants = {
    default: "rounded-2xl shadow-soft p-4",
    large: "rounded-3xl shadow-soft-lg p-5",
    interactive: "rounded-2xl shadow-soft p-4 hover:shadow-soft-lg hover:scale-[1.02] active:scale-[0.98] cursor-pointer btn-tap",
  };

  return (
    <div 
      className={cn(baseStyles, variants[variant], className)}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      style={style}
    >
      {children}
    </div>
  );
};
