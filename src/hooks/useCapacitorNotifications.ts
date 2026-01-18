/**
 * Capacitor Notifications Hook
 * 
 * Handles push notifications for Android using Capacitor.
 * Includes workout session reminders, timer notifications, daily reminders, and haptics.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { safeParseStorage, safeSaveStorage } from '@/lib/safeStorage';

// Notification IDs
const NOTIFICATION_IDS = {
  TIMER_COMPLETE: 1001,
  SESSION_REMINDER: 1002,
  SESSION_ONGOING: 1003,
  DAILY_REMINDER: 1004,
};

const SETTINGS_KEY = 'bodestat_notification_settings';

// Motivational messages for daily reminders (ES/EN)
const MOTIVATIONAL_MESSAGES = {
  es: [
    { title: '💪 ¡Hora de entrenar!', body: 'Tu cuerpo te agradecerá cada repetición. ¡Vamos!' },
    { title: '🔥 No rompas la racha', body: 'La consistencia es clave. Un entrenamiento te espera.' },
    { title: '🏋️ Tu mejor versión te espera', body: 'Cada día cuenta. ¿Listo para superarte?' },
    { title: '⚡ El dolor es temporal', body: 'Los resultados son permanentes. ¡A entrenar!' },
    { title: '🎯 Un paso más cerca', body: 'De tus objetivos. No dejes para mañana lo de hoy.' },
    { title: '💥 Sin excusas hoy', body: 'Tu rutina está lista. Solo faltas tú.' },
  ],
  en: [
    { title: '💪 Time to train!', body: 'Your body will thank you for every rep. Let\'s go!' },
    { title: '🔥 Don\'t break the streak', body: 'Consistency is key. A workout awaits you.' },
    { title: '🏋️ Your best self awaits', body: 'Every day counts. Ready to surpass yourself?' },
    { title: '⚡ Pain is temporary', body: 'Results are permanent. Let\'s train!' },
    { title: '🎯 One step closer', body: 'To your goals. Don\'t leave for tomorrow.' },
    { title: '💥 No excuses today', body: 'Your routine is ready. Only you are missing.' },
  ],
};

export interface NotificationSettings {
  enabled: boolean;
  timerNotifications: boolean;
  sessionReminders: boolean;
  dailyReminders: boolean;
  dailyReminderHour: number; // 0-23
  dailyReminderMinute: number; // 0-59
}

const DEFAULT_SETTINGS: NotificationSettings = {
  enabled: true,
  timerNotifications: true,
  sessionReminders: true,
  dailyReminders: false,
  dailyReminderHour: 18,
  dailyReminderMinute: 0,
};

// Check if running in Capacitor native environment
const isCapacitorNative = (): boolean => {
  return typeof (window as any).Capacitor !== 'undefined' && 
         (window as any).Capacitor?.isNativePlatform?.() === true;
};

export const useCapacitorNotifications = () => {
  const [settings, setSettingsState] = useState<NotificationSettings>(() => 
    safeParseStorage(SETTINGS_KEY, DEFAULT_SETTINGS)
  );
  const [isAvailable, setIsAvailable] = useState(false);
  const localNotificationsRef = useRef<any>(null);
  const hapticsRef = useRef<any>(null);
  const ongoingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize Capacitor plugins
  useEffect(() => {
    const init = async () => {
      if (isCapacitorNative()) {
        try {
          // Dynamic import for Capacitor plugins
          const { LocalNotifications } = await import('@capacitor/local-notifications');
          const { Haptics } = await import('@capacitor/haptics');
          
          localNotificationsRef.current = LocalNotifications;
          hapticsRef.current = Haptics;

          // Create notification channel for Android
          try {
            await LocalNotifications.createChannel({
              id: 'workout',
              name: 'Workout Notifications',
              description: 'Notifications for workout timers and reminders',
              importance: 5, // HIGH
              visibility: 1, // PUBLIC
              vibration: true,
              sound: 'beep.wav',
            });
          } catch (e) {
            console.log('[Notifications] Channel already exists or not supported');
          }

          // Request permissions
          const permResult = await LocalNotifications.requestPermissions();
          if (permResult.display === 'granted') {
            setIsAvailable(true);
            console.log('[Capacitor] Notifications initialized');
          }

          // Listen for notification actions
          LocalNotifications.addListener('localNotificationActionPerformed', (action: any) => {
            console.log('[Capacitor] Notification action:', action);
            if (action.notification?.extra?.action === 'resume_workout') {
              window.location.hash = '#resume-workout';
            }
          });
        } catch (error) {
          console.debug('[Capacitor] LocalNotifications not available:', error);
        }
      } else {
        // Web fallback - check Notification API
        if ('Notification' in window) {
          const permission = await Notification.requestPermission();
          setIsAvailable(permission === 'granted');
        }
      }
    };

    init();

    return () => {
      if (ongoingIntervalRef.current) {
        clearInterval(ongoingIntervalRef.current);
      }
    };
  }, []);

  // Haptic feedback
  const vibrate = useCallback(async (type: 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error' = 'medium') => {
    if (isCapacitorNative() && hapticsRef.current) {
      try {
        const { ImpactStyle, NotificationType } = await import('@capacitor/haptics');
        
        switch (type) {
          case 'success':
            await hapticsRef.current.notification({ type: NotificationType.Success });
            break;
          case 'warning':
            await hapticsRef.current.notification({ type: NotificationType.Warning });
            break;
          case 'error':
            await hapticsRef.current.notification({ type: NotificationType.Error });
            break;
          case 'light':
            await hapticsRef.current.impact({ style: ImpactStyle.Light });
            break;
          case 'heavy':
            await hapticsRef.current.impact({ style: ImpactStyle.Heavy });
            break;
          default:
            await hapticsRef.current.impact({ style: ImpactStyle.Medium });
        }
      } catch (error) {
        console.debug('[Haptics] Error:', error);
      }
    } else if ('vibrate' in navigator) {
      // Web fallback
      const patterns: Record<string, number[]> = {
        light: [50],
        medium: [100],
        heavy: [200],
        success: [50, 50, 100],
        warning: [100, 50, 100],
        error: [200, 100, 200],
      };
      navigator.vibrate(patterns[type] || [100]);
    }
  }, []);

  // Schedule rest timer notification
  const scheduleRestTimerNotification = useCallback(async (
    seconds: number,
    workoutName?: string,
    exerciseName?: string
  ) => {
    if (!settings.timerNotifications || !isAvailable) return;

    const scheduleAt = new Date(Date.now() + seconds * 1000);

    if (isCapacitorNative() && localNotificationsRef.current) {
      try {
        await localNotificationsRef.current.schedule({
          notifications: [{
            id: NOTIFICATION_IDS.TIMER_COMPLETE,
            title: '⏱️ ¡Tiempo de descanso terminado!',
            body: exerciseName 
              ? `Continúa con ${exerciseName}` 
              : 'Hora de la siguiente serie',
            channelId: 'workout',
            schedule: { at: scheduleAt },
            smallIcon: 'ic_launcher',
            extra: { action: 'resume_workout' },
          }],
        });
      } catch (error) {
        console.error('[Notifications] Schedule error:', error);
      }
    }
  }, [settings.timerNotifications, isAvailable]);

  // Cancel rest timer notification
  const cancelRestTimerNotification = useCallback(async () => {
    if (isCapacitorNative() && localNotificationsRef.current) {
      try {
        await localNotificationsRef.current.cancel({
          notifications: [{ id: NOTIFICATION_IDS.TIMER_COMPLETE }],
        });
      } catch (error) {
        console.debug('[Notifications] Cancel error:', error);
      }
    }
  }, []);

  // Notify timer complete (immediate)
  const notifyTimerComplete = useCallback(async () => {
    if (!settings.timerNotifications) return;

    // Vibrate
    await vibrate('success');

    if (isCapacitorNative() && localNotificationsRef.current) {
      try {
        await localNotificationsRef.current.schedule({
          notifications: [{
            id: NOTIFICATION_IDS.TIMER_COMPLETE,
            title: '⏱️ ¡Tiempo terminado!',
            body: 'Tu tiempo de descanso ha terminado. Hora de la siguiente serie.',
            channelId: 'workout',
            smallIcon: 'ic_launcher',
          }],
        });
      } catch (error) {
        console.error('[Notifications] Error:', error);
      }
    } else if (isAvailable && 'Notification' in window) {
      new Notification('⏱️ ¡Tiempo terminado!', {
        body: 'Tu tiempo de descanso ha terminado. Hora de la siguiente serie.',
        icon: '/favicon.ico',
      });
    }
  }, [settings.timerNotifications, isAvailable, vibrate]);

  // Session ongoing notification (repeating while session is active)
  const startOngoingSessionNotification = useCallback(async (
    workoutId: string,
    workoutName: string,
    intervalMinutes: number = 10
  ) => {
    if (!settings.sessionReminders || !isAvailable) return;

    // Clear any existing interval
    if (ongoingIntervalRef.current) {
      clearInterval(ongoingIntervalRef.current);
    }

    const sendNotification = async () => {
      if (isCapacitorNative() && localNotificationsRef.current) {
        try {
          await localNotificationsRef.current.schedule({
            notifications: [{
              id: NOTIFICATION_IDS.SESSION_ONGOING,
              title: '💪 ¿Sigues entrenando?',
              body: `Tu sesión "${workoutName}" sigue activa. Toca para continuar.`,
              channelId: 'workout',
              smallIcon: 'ic_launcher',
              ongoing: false,
              extra: { action: 'resume_workout', workoutId },
            }],
          });
        } catch (error) {
          console.error('[Notifications] Ongoing error:', error);
        }
      }
    };

    // Send first notification after interval
    ongoingIntervalRef.current = setInterval(sendNotification, intervalMinutes * 60 * 1000);
  }, [settings.sessionReminders, isAvailable]);

  // Stop ongoing session notification
  const stopOngoingSessionNotification = useCallback(async () => {
    if (ongoingIntervalRef.current) {
      clearInterval(ongoingIntervalRef.current);
      ongoingIntervalRef.current = null;
    }

    if (isCapacitorNative() && localNotificationsRef.current) {
      try {
        await localNotificationsRef.current.cancel({
          notifications: [{ id: NOTIFICATION_IDS.SESSION_ONGOING }],
        });
      } catch (error) {
        console.debug('[Notifications] Cancel ongoing error:', error);
      }
    }
  }, []);

  // Notify session incomplete (when leaving app)
  const notifySessionIncomplete = useCallback(async (workoutName: string) => {
    if (!settings.sessionReminders || !isAvailable) return;

    if (isCapacitorNative() && localNotificationsRef.current) {
      try {
        await localNotificationsRef.current.schedule({
          notifications: [{
            id: NOTIFICATION_IDS.SESSION_REMINDER,
            title: '💪 ¿Ya terminaste tu entrenamiento?',
            body: `Tu sesión "${workoutName}" está en pausa. Toca para continuar.`,
            channelId: 'workout',
            smallIcon: 'ic_launcher',
            extra: { action: 'resume_workout' },
          }],
        });
      } catch (error) {
        console.error('[Notifications] Session incomplete error:', error);
      }
    }
  }, [settings.sessionReminders, isAvailable]);

  // Cancel session notification
  const cancelSessionNotification = useCallback(async () => {
    if (isCapacitorNative() && localNotificationsRef.current) {
      try {
        await localNotificationsRef.current.cancel({
          notifications: [
            { id: NOTIFICATION_IDS.SESSION_REMINDER },
            { id: NOTIFICATION_IDS.SESSION_ONGOING },
          ],
        });
      } catch (error) {
        console.debug('[Notifications] Cancel session error:', error);
      }
    }
    stopOngoingSessionNotification();
  }, [stopOngoingSessionNotification]);

  // Schedule daily reminder
  const scheduleDailyReminder = useCallback(async (
    userName?: string,
    language: 'es' | 'en' = 'es'
  ) => {
    if (!settings.dailyReminders || !isAvailable) return;

    // Cancel existing
    if (isCapacitorNative() && localNotificationsRef.current) {
      try {
        await localNotificationsRef.current.cancel({
          notifications: [{ id: NOTIFICATION_IDS.DAILY_REMINDER }],
        });
      } catch (e) {}
    }

    // Get random message
    const messages = MOTIVATIONAL_MESSAGES[language] || MOTIVATIONAL_MESSAGES.es;
    const randomMsg = messages[Math.floor(Math.random() * messages.length)];

    // Build schedule time for today or tomorrow
    const now = new Date();
    const scheduleTime = new Date();
    scheduleTime.setHours(settings.dailyReminderHour, settings.dailyReminderMinute, 0, 0);
    
    // If time already passed today, schedule for tomorrow
    if (scheduleTime <= now) {
      scheduleTime.setDate(scheduleTime.getDate() + 1);
    }

    const title = userName ? `${randomMsg.title.split('!')[0]}, ${userName}!` : randomMsg.title;

    if (isCapacitorNative() && localNotificationsRef.current) {
      try {
        await localNotificationsRef.current.schedule({
          notifications: [{
            id: NOTIFICATION_IDS.DAILY_REMINDER,
            title,
            body: randomMsg.body,
            channelId: 'workout',
            smallIcon: 'ic_launcher',
            schedule: { 
              at: scheduleTime,
              every: 'day',
              allowWhileIdle: true,
            },
          }],
        });
        console.log('[Notifications] Daily reminder scheduled for', scheduleTime);
      } catch (error) {
        console.error('[Notifications] Daily reminder error:', error);
      }
    }
  }, [settings.dailyReminders, settings.dailyReminderHour, settings.dailyReminderMinute, isAvailable]);

  // Cancel daily reminder
  const cancelDailyReminder = useCallback(async () => {
    if (isCapacitorNative() && localNotificationsRef.current) {
      try {
        await localNotificationsRef.current.cancel({
          notifications: [{ id: NOTIFICATION_IDS.DAILY_REMINDER }],
        });
      } catch (error) {
        console.debug('[Notifications] Cancel daily error:', error);
      }
    }
  }, []);

  // Update settings
  const updateSettings = useCallback((updates: Partial<NotificationSettings>) => {
    setSettingsState(prev => {
      const newSettings = { ...prev, ...updates };
      safeSaveStorage(SETTINGS_KEY, newSettings);
      
      // Handle daily reminders toggle
      if (updates.dailyReminders === false) {
        cancelDailyReminder();
      }
      
      return newSettings;
    });
  }, [cancelDailyReminder]);

  return {
    // Status
    isAvailable,
    isCapacitorNative: isCapacitorNative(),
    settings,
    
    // Settings
    updateSettings,
    
    // Haptics
    vibrate,
    
    // Timer notifications
    scheduleRestTimerNotification,
    cancelRestTimerNotification,
    notifyTimerComplete,
    
    // Session notifications
    startOngoingSessionNotification,
    stopOngoingSessionNotification,
    notifySessionIncomplete,
    cancelSessionNotification,
    
    // Daily reminders
    scheduleDailyReminder,
    cancelDailyReminder,
  };
};
