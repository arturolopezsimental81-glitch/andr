import React from 'react';
import { Home, Dumbbell, Utensils, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/context/AppContext';
import { TabId } from '@/types/fitness';
import { cn } from '@/lib/utils';
import { useScrollDirection } from '@/hooks/useScrollDirection';

interface NavItem {
  id: TabId;
  icon: React.ReactNode;
  labelKey: string;
}

const navItems: NavItem[] = [
  { id: 'home', icon: <Home size={22} />, labelKey: 'nav.home' },
  { id: 'programs', icon: <Dumbbell size={22} />, labelKey: 'nav.programs' },
  { id: 'nutrition', icon: <Utensils size={22} />, labelKey: 'nav.nutrition' },
  { id: 'profile', icon: <User size={22} />, labelKey: 'nav.profile' },
];

export const BottomNav: React.FC = () => {
  const { currentTab, setTab } = useApp();
  const { t } = useTranslation();
  const isVisible = useScrollDirection(15);

  const handleTabPress = (id: TabId) => {
    if (id !== 'start') {
      setTab(id);
    }
  };

  return (
    <nav 
      className={cn(
        "fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-xl border-t border-border/50 transition-transform duration-300 ease-out",
        isVisible ? "translate-y-0" : "translate-y-full"
      )}
      style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom, 0px))' }}
    >
      <div className="max-w-xl mx-auto flex items-center justify-around px-4 h-14">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => handleTabPress(item.id)}
            className={cn(
              "flex flex-col items-center justify-center flex-1 py-1.5 transition-all duration-200 active:scale-95",
              currentTab === item.id && "tab-active"
            )}
          >
            <span className={cn(
              "transition-colors mb-0.5",
              currentTab === item.id ? "text-primary" : "text-muted-foreground"
            )}>
              {item.icon}
            </span>
            <span className={cn(
              "text-[10px] font-medium transition-colors",
              currentTab === item.id ? "text-primary" : "text-muted-foreground"
            )}>
              {t(item.labelKey)}
            </span>
            {currentTab === item.id && (
              <div className="absolute bottom-1 w-1 h-1 rounded-full bg-primary" />
            )}
          </button>
        ))}
      </div>
    </nav>
  );
};
