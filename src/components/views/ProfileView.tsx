import React from 'react';
import { User, Target, CreditCard, LogOut, ChevronRight, Settings, HelpCircle, Scale, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/context/AppContext';
import { useTheme } from '@/hooks/useTheme';
import { usePremiumStatus } from '@/hooks/usePremiumStatus';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

interface MenuItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  description?: string;
  action: () => void;
}

export const ProfileView: React.FC = () => {
  const { userProfile, logout, navigate } = useApp();
  const { theme, toggleTheme } = useTheme();
  const { isPremium, daysRemaining } = usePremiumStatus(userProfile?.id || null);
  const { t } = useTranslation();

  const menuItems: MenuItem[] = [
    {
      id: 'personal',
      label: t('profile.personalData'),
      icon: <User size={20} />,
      description: t('profile.personalDataDesc'),
      action: () => navigate('profile-personal'),
    },
    {
      id: 'goals',
      label: t('profile.goals'),
      icon: <Target size={20} />,
      description: t('profile.goalsDesc'),
      action: () => navigate('profile-goals'),
    },
    {
      id: 'subscription',
      label: t('profile.subscription'),
      icon: <CreditCard size={20} />,
      description: isPremium 
        ? t('profile.subscriptionPremiumDays', { days: daysRemaining }) 
        : t('profile.subscriptionFree'),
      action: () => navigate('profile-subscription'),
    },
  ];

  const settingsItems: MenuItem[] = [
    {
      id: 'settings',
      label: t('profile.settings'),
      icon: <Settings size={20} />,
      action: () => navigate('settings'),
    },
    {
      id: 'help',
      label: t('profile.help'),
      icon: <HelpCircle size={20} />,
      action: () => navigate('help'),
    },
  ];

  const legalItems: MenuItem[] = [
    {
      id: 'legal',
      label: t('profile.legal'),
      icon: <Scale size={20} />,
      description: t('profile.legalDesc'),
      action: () => navigate('legal'),
    },
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header title={t('profile.title')} />

      <div className="px-4 py-4 space-y-6">
        {/* User Info Card */}
        <FitnessCard variant="large" className="animate-slide-up">
          <div className="flex items-center gap-4">
            {userProfile?.avatarUrl ? (
              <img 
                src={userProfile.avatarUrl} 
                alt="Avatar" 
                className="w-16 h-16 rounded-2xl object-cover"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-progress flex items-center justify-center text-2xl font-bold text-primary-foreground">
                {userProfile?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
            )}
            <div className="flex-1">
              <h2 className="text-xl font-bold text-foreground">{userProfile?.name}</h2>
              <p className="text-sm text-muted-foreground">{userProfile?.email}</p>
              {isPremium && (
                <span className="inline-flex items-center gap-1 mt-1 text-xs font-medium text-accent bg-accent/10 px-2 py-0.5 rounded-full">
                  ⭐ Premium
                </span>
              )}
            </div>
          </div>
        </FitnessCard>

        {/* Dark Mode Toggle */}
        <FitnessCard className="animate-slide-up">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-foreground">
              {theme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
            </div>
            <div className="flex-1">
              <p className="font-medium text-foreground">{t('profile.darkMode')}</p>
              <p className="text-sm text-muted-foreground">
                {theme === 'dark' ? t('profile.enabled') : t('profile.disabled')}
              </p>
            </div>
            <Switch
              checked={theme === 'dark'}
              onCheckedChange={toggleTheme}
            />
          </div>
        </FitnessCard>

        {/* Main Menu */}
        <div className="space-y-2">
          {menuItems.map((item, i) => (
            <FitnessCard 
              key={item.id} 
              variant="interactive"
              onClick={item.action}
              className={cn("animate-slide-up", `stagger-${i + 1}`)}
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                  {item.icon}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-foreground">{item.label}</p>
                  {item.description && (
                    <p className="text-sm text-muted-foreground">{item.description}</p>
                  )}
                </div>
                <ChevronRight size={18} className="text-muted-foreground" />
              </div>
            </FitnessCard>
          ))}
        </div>

        {/* Settings */}
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground px-1 mb-2">{t('profile.settings')}</p>
          {settingsItems.map((item) => (
            <FitnessCard 
              key={item.id} 
              variant="interactive"
              onClick={item.action}
              className="animate-fade-in"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground">
                  {item.icon}
                </div>
                <p className="flex-1 font-medium text-foreground">{item.label}</p>
                <ChevronRight size={18} className="text-muted-foreground" />
              </div>
            </FitnessCard>
          ))}
        </div>

        {/* Legal */}
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground px-1 mb-2">{t('profile.legal')}</p>
          {legalItems.map((item) => (
            <FitnessCard 
              key={item.id} 
              variant="interactive"
              onClick={item.action}
              className="animate-fade-in"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground">
                  {item.icon}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-foreground">{item.label}</p>
                  {item.description && (
                    <p className="text-sm text-muted-foreground">{item.description}</p>
                  )}
                </div>
                <ChevronRight size={18} className="text-muted-foreground" />
              </div>
            </FitnessCard>
          ))}
        </div>

        {/* Logout */}
        <FitnessCard 
          variant="interactive"
          onClick={logout}
          className="border-destructive/20 animate-fade-in"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center text-destructive">
              <LogOut size={20} />
            </div>
            <p className="flex-1 font-medium text-destructive">{t('auth.logout')}</p>
          </div>
        </FitnessCard>

        {/* App Version */}
        <p className="text-center text-xs text-muted-foreground pt-4">
          Bodestat v1.0.0
        </p>
      </div>
    </div>
  );
};
