import React, { useState } from 'react';
import { Bell, Globe, Shield, Moon, Vibrate, Trash2, Download, ChevronRight, Clock, Coffee, Sunset } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { Switch } from '@/components/ui/switch';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/use-toast';
import { useCapacitorNotifications } from '@/hooks/useCapacitorNotifications';
import { useUserSettings } from '@/hooks/useUserSettings';
import { useApp } from '@/context/AppContext';
import { supabase } from '@/integrations/supabase/client';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

export const SettingsView: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const { t } = useTranslation();
  const { userProfile } = useApp();
  const { 
    isAvailable: notifAvailable,
    isCapacitorNative,
    settings: notifSettings, 
    updateSettings: updateNotifSettings,
    vibrate,
    scheduleDailyReminder,
    cancelDailyReminder,
  } = useCapacitorNotifications();

  // Use the new hook for persistent settings
  const { 
    language, 
    units, 
    setLanguage, 
    setUnits, 
    isLoading: settingsLoading 
  } = useUserSettings(userProfile?.id || null);
  
  const [isDeleting, setIsDeleting] = useState(false);

  // Handle language change with persistence
  const handleLanguageChange = async (newLanguage: string) => {
    const success = await setLanguage(newLanguage as 'es' | 'en' | 'pt');
    if (success) {
      toast({
        title: t('settings.languageUpdated'),
        description: t('settings.preferenceSaved'),
      });
    } else {
      toast({
        title: t('common.error'),
        description: t('settings.languageUpdated'),
        variant: "destructive",
      });
    }
  };

  // Handle units change with persistence
  const handleUnitsChange = async (newUnits: string) => {
    const success = await setUnits(newUnits as 'metric' | 'imperial');
    if (success) {
      toast({
        title: t('settings.unitsUpdated'),
        description: t('settings.preferenceSaved'),
      });
    } else {
      toast({
        title: t('common.error'),
        description: t('settings.unitsUpdated'),
        variant: "destructive",
      });
    }
  };

  // Handle haptic feedback toggle
  const handleHapticToggle = async (enabled: boolean) => {
    updateNotifSettings({ enabled });
    if (enabled) {
      await vibrate('success');
    }
  };

  // Handle daily reminders toggle
  const handleDailyRemindersToggle = async (enabled: boolean) => {
    updateNotifSettings({ dailyReminders: enabled });
    if (enabled) {
      await scheduleDailyReminder(userProfile?.name, language as 'es' | 'en');
      toast({
        title: t('settings.dailyReminder'),
        description: t('settings.dailyReminderTime', { hour: notifSettings.dailyReminderHour }),
      });
    } else {
      await cancelDailyReminder();
    }
  };

  const handleExportData = async () => {
    try {
      // Collect data from localStorage and Supabase
      const data = {
        profile: userProfile,
        exportedAt: new Date().toISOString(),
        programs: localStorage.getItem(`fitapp_${userProfile?.id}_programs`),
        meals: localStorage.getItem(`fitapp_${userProfile?.id}_meals`),
        customExercises: localStorage.getItem(`fitapp_${userProfile?.id}_custom_exercises`),
        customFoods: localStorage.getItem(`fitapp_${userProfile?.id}_custom_foods`),
      };
      
      const jsonData = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonData], { type: 'application/json' });
      
      if (isCapacitorNative) {
        // For Capacitor: use Share API
        try {
          const { Filesystem, Directory } = await import('@capacitor/filesystem');
          const { Share } = await import('@capacitor/share');
          
          const fileName = `bodestat-backup-${new Date().toISOString().split('T')[0]}.json`;
          
          // Write to cache directory
          await Filesystem.writeFile({
            path: fileName,
            data: btoa(jsonData),
            directory: Directory.Cache,
          });
          
          // Get the file URI
          const fileInfo = await Filesystem.getUri({
            path: fileName,
            directory: Directory.Cache,
          });
          
          // Share the file
          await Share.share({
            title: 'Exportar datos BodeStat',
            url: fileInfo.uri,
            dialogTitle: 'Guardar backup',
          });
          
          toast({
            title: "Datos exportados",
            description: "Selecciona dónde guardar tu backup.",
          });
        } catch (e) {
          console.error('Capacitor export error:', e);
          // Fallback to web download
          downloadBlob(blob);
        }
      } else {
        // Web: download via blob
        downloadBlob(blob);
      }
    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: "Error",
        description: "No se pudieron exportar los datos",
        variant: "destructive",
      });
    }
  };

  const downloadBlob = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bodestat-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    toast({
      title: "Datos exportados",
      description: "Tu backup ha sido descargado exitosamente.",
    });
  };

  const handleClearData = async () => {
    if (!userProfile?.id) return;
    
    setIsDeleting(true);
    
    try {
      // Delete from Supabase (real deletion)
      const userId = userProfile.id;
      
      // Delete in order to respect foreign keys
      await supabase.from('workout_session_sets').delete().eq('user_id', userId);
      await supabase.from('workout_session_exercises').delete().eq('user_id', userId);
      await supabase.from('workout_sessions').delete().eq('user_id', userId);
      await supabase.from('routine_exercises').delete().eq('user_id', userId);
      await supabase.from('routines').delete().eq('user_id', userId);
      await supabase.from('meal_entries').delete().eq('user_id', userId);
      await supabase.from('custom_foods').delete().eq('user_id', userId);
      await supabase.from('custom_exercises').delete().eq('user_id', userId);
      await supabase.from('exercise_prs').delete().eq('user_id', userId);
      await supabase.from('user_stats').delete().eq('user_id', userId);
      await supabase.from('user_achievements').delete().eq('user_id', userId);
      await supabase.from('completed_sessions').delete().eq('user_id', userId);
      
      // Clear localStorage for this user
      const keysToRemove = [
        `fitapp_${userId}_programs`,
        `fitapp_${userId}_meals`,
        `fitapp_${userId}_nutrition_targets`,
        `fitapp_${userId}_custom_exercises`,
        `fitapp_${userId}_custom_foods`,
        `fitapp_${userId}_completed_sessions`,
        'bodestat_active_session',
        'bodestat_premium_status',
      ];
      
      keysToRemove.forEach(key => localStorage.removeItem(key));
      
      toast({
        title: "Datos eliminados",
        description: "Todos tus datos de entrenamiento y nutrición han sido eliminados permanentemente.",
        variant: "destructive",
      });
      
      // Reload to refresh state
      setTimeout(() => window.location.reload(), 1000);
    } catch (error) {
      console.error('Delete error:', error);
      toast({
        title: "Error",
        description: "No se pudieron eliminar todos los datos. Intenta de nuevo.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24 safe-area-inset">
      <Header title={t('settings.title')} showBack />

      <div className="px-4 py-4 space-y-6">
        {/* Appearance */}
        <div>
          <p className="text-sm font-medium text-muted-foreground px-1 mb-3">{t('settings.appearance')}</p>
          <FitnessCard className="animate-slide-up">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                <Moon size={20} />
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
        </div>

        {/* Notifications */}
        <div>
          <p className="text-sm font-medium text-muted-foreground px-1 mb-3">{t('settings.notifications')}</p>
          <div className="space-y-2">
            {/* Main notification toggle */}
            <FitnessCard className="animate-slide-up stagger-1">
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${notifSettings.enabled ? 'bg-primary/10 text-primary' : 'bg-secondary text-muted-foreground'}`}>
                  <Bell size={20} />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-foreground">{t('settings.notifications')}</p>
                  <p className="text-sm text-muted-foreground">
                    {notifSettings.enabled
                      ? t('settings.notificationsEnabled')
                      : !notifAvailable && !isCapacitorNative
                        ? t('settings.notificationsNative')
                        : t('settings.notificationsDisabled')}
                  </p>
                </div>
                <Switch
                  checked={notifSettings.enabled}
                  onCheckedChange={(checked) => updateNotifSettings({ enabled: checked })}
                />
              </div>
            </FitnessCard>

            {/* Sub-settings when enabled */}
            {notifSettings.enabled && (
              <>
                <FitnessCard className="animate-fade-in">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-progress/10 flex items-center justify-center text-progress">
                      <Clock size={20} />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-foreground">Timer de descanso</p>
                      <p className="text-sm text-muted-foreground">Notificar al terminar</p>
                    </div>
                    <Switch
                      checked={notifSettings.timerNotifications}
                      onCheckedChange={(checked) => updateNotifSettings({ timerNotifications: checked })}
                    />
                  </div>
                </FitnessCard>

                <FitnessCard className="animate-fade-in">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                      <Coffee size={20} />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-foreground">Sesión activa</p>
                      <p className="text-sm text-muted-foreground">Recordar si sales de la app</p>
                    </div>
                    <Switch
                      checked={notifSettings.sessionReminders}
                      onCheckedChange={(checked) => updateNotifSettings({ sessionReminders: checked })}
                    />
                  </div>
                </FitnessCard>

                <FitnessCard className="animate-fade-in">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent">
                      <Sunset size={20} />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-foreground">Recordatorio diario</p>
                      <p className="text-sm text-muted-foreground">
                        {notifSettings.dailyReminders 
                          ? `A las ${notifSettings.dailyReminderHour}:00`
                          : 'Motivación para entrenar'}
                      </p>
                    </div>
                    <Switch
                      checked={notifSettings.dailyReminders}
                      onCheckedChange={handleDailyRemindersToggle}
                    />
                  </div>
                </FitnessCard>
              </>
            )}

            <FitnessCard className="animate-slide-up stagger-2">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground">
                  <Vibrate size={20} />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-foreground">Vibración</p>
                  <p className="text-sm text-muted-foreground">Feedback háptico</p>
                </div>
                <Switch
                  checked={notifSettings.enabled}
                  onCheckedChange={handleHapticToggle}
                />
              </div>
            </FitnessCard>
          </div>
        </div>

        {/* Preferences */}
        <div>
          <p className="text-sm font-medium text-muted-foreground px-1 mb-3">Preferencias</p>
          <div className="space-y-2">
            <FitnessCard className="animate-slide-up stagger-3">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground">
                  <Globe size={20} />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-foreground">Idioma</p>
                </div>
                <Select value={language} onValueChange={handleLanguageChange} disabled={settingsLoading}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="es">Español</SelectItem>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="pt">Português</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </FitnessCard>

            <FitnessCard className="animate-slide-up stagger-4">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground">
                  <Shield size={20} />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-foreground">Unidades</p>
                </div>
                <Select value={units} onValueChange={handleUnitsChange} disabled={settingsLoading}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="metric">Métrico (kg)</SelectItem>
                    <SelectItem value="imperial">Imperial (lb)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </FitnessCard>

          </div>
        </div>

        {/* Data */}
        <div>
          <p className="text-sm font-medium text-muted-foreground px-1 mb-3">Datos</p>
          <div className="space-y-2">
            <FitnessCard 
              variant="interactive"
              onClick={handleExportData}
              className="animate-slide-up stagger-5"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                  <Download size={20} />
                </div>
                <p className="flex-1 font-medium text-foreground">Exportar Datos</p>
                <ChevronRight size={18} className="text-muted-foreground" />
              </div>
            </FitnessCard>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <FitnessCard 
                  variant="interactive"
                  className="border-destructive/20 animate-fade-in"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center text-destructive">
                      <Trash2 size={20} />
                    </div>
                    <p className="flex-1 font-medium text-destructive">Eliminar Datos</p>
                    <ChevronRight size={18} className="text-muted-foreground" />
                  </div>
                </FitnessCard>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-3xl mx-4">
                <AlertDialogHeader>
                  <AlertDialogTitle>⚠️ ¿Eliminar todos los datos?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta acción eliminará <strong>permanentemente</strong> todos tus:
                    <ul className="list-disc list-inside mt-2 space-y-1">
                      <li>Rutinas y programas</li>
                      <li>Historial de entrenamientos</li>
                      <li>Registros de comidas</li>
                      <li>Records personales</li>
                      <li>Logros desbloqueados</li>
                    </ul>
                    <br />
                    Tu perfil de usuario se mantendrá. <strong>Esta acción no se puede deshacer.</strong>
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-xl">Cancelar</AlertDialogCancel>
                  <AlertDialogAction 
                    onClick={handleClearData}
                    disabled={isDeleting}
                    className="bg-destructive text-destructive-foreground rounded-xl"
                  >
                    {isDeleting ? 'Eliminando...' : 'Eliminar todo'}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>
    </div>
  );
};
