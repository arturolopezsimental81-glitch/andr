import { useState, useEffect, useCallback } from 'react';

export interface NotificationSettings {
  enabled: boolean;
  workoutReminders: boolean;
  mealReminders: boolean;
  achievementAlerts: boolean;
  workoutTime: string; // HH:MM format
  mealTimes: {
    breakfast: string;
    lunch: string;
    dinner: string;
  };
}

const DEFAULT_SETTINGS: NotificationSettings = {
  enabled: false,
  workoutReminders: true,
  mealReminders: true,
  achievementAlerts: true,
  workoutTime: '09:00',
  mealTimes: {
    breakfast: '08:00',
    lunch: '13:00',
    dinner: '20:00',
  },
};

const STORAGE_KEY = 'fitapp_notification_settings';

// Safe JSON parser for localStorage
const parseNotificationSettings = (): NotificationSettings => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
  } catch (error) {
    console.warn(`Failed to parse notification settings, using defaults`);
    localStorage.removeItem(STORAGE_KEY);
    return DEFAULT_SETTINGS;
  }
};

export const useNotifications = () => {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [settings, setSettings] = useState<NotificationSettings>(parseNotificationSettings);

  // Check permission on mount
  useEffect(() => {
    if ('Notification' in window) {
      setPermission(Notification.permission);
    }
  }, []);

  // Persist settings
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [settings]);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (!('Notification' in window)) {
      console.log('Notifications not supported');
      return false;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      
      if (result === 'granted') {
        setSettings(s => ({ ...s, enabled: true }));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }, []);

  const sendNotification = useCallback((title: string, options?: NotificationOptions) => {
    if (permission !== 'granted' || !settings.enabled) {
      return null;
    }

    try {
      const notification = new Notification(title, {
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        ...options,
      });

      notification.onclick = () => {
        window.focus();
        notification.close();
      };

      return notification;
    } catch (error) {
      console.error('Error sending notification:', error);
      return null;
    }
  }, [permission, settings.enabled]);

  const notifyAchievement = useCallback((achievementName: string, icon: string) => {
    if (!settings.achievementAlerts) return;
    
    sendNotification('🏆 ¡Nuevo Logro Desbloqueado!', {
      body: `${icon} Has conseguido: ${achievementName}`,
      tag: 'achievement',
      requireInteraction: false,
    });
  }, [settings.achievementAlerts, sendNotification]);

  const notifyWorkoutReminder = useCallback((workoutName?: string) => {
    if (!settings.workoutReminders) return;
    
    sendNotification('💪 ¡Hora de entrenar!', {
      body: workoutName 
        ? `Tu entrenamiento "${workoutName}" te espera` 
        : 'Es hora de tu entrenamiento diario',
      tag: 'workout-reminder',
      requireInteraction: false,
    });
  }, [settings.workoutReminders, sendNotification]);

  const notifyMealReminder = useCallback((mealType: 'breakfast' | 'lunch' | 'dinner') => {
    if (!settings.mealReminders) return;
    
    const mealNames = {
      breakfast: 'desayuno',
      lunch: 'almuerzo', 
      dinner: 'cena',
    };
    
    const mealIcons = {
      breakfast: '🌅',
      lunch: '☀️',
      dinner: '🌙',
    };
    
    sendNotification(`${mealIcons[mealType]} ¡Hora de ${mealNames[mealType]}!`, {
      body: 'No olvides registrar tu comida para mantener tus macros al día',
      tag: `meal-reminder-${mealType}`,
      requireInteraction: false,
    });
  }, [settings.mealReminders, sendNotification]);

  const updateSettings = useCallback((updates: Partial<NotificationSettings>) => {
    setSettings(s => ({ ...s, ...updates }));
  }, []);

  const isSupported = 'Notification' in window;

  return {
    permission,
    settings,
    isSupported,
    requestPermission,
    sendNotification,
    notifyAchievement,
    notifyWorkoutReminder,
    notifyMealReminder,
    updateSettings,
  };
};
