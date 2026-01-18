/**
 * User Settings Hook
 * 
 * Manages language and units preferences with Supabase persistence.
 * Uses Supabase as source of truth, localStorage as cache.
 */

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { safeParseStorage, safeSaveStorage } from '@/lib/safeStorage';

const SETTINGS_CACHE_KEY = 'bodestat_user_settings';

export type Language = 'es' | 'en' | 'pt';
export type Units = 'metric' | 'imperial';

interface UserSettings {
  language: Language;
  units: Units;
  showPastPerformance: boolean;
}

interface CachedUserSettings extends UserSettings {
  cachedAt: string;
  userId: string;
}

const DEFAULT_SETTINGS: UserSettings = {
  language: 'es',
  units: 'metric',
  showPastPerformance: true,
};

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export const useUserSettings = (userId: string | null) => {
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch settings from database
  const fetchSettings = useCallback(async () => {
    if (!userId) {
      setSettings(DEFAULT_SETTINGS);
      setIsLoading(false);
      return;
    }

    // Check cache first
    const cached = safeParseStorage<CachedUserSettings | null>(SETTINGS_CACHE_KEY, null);
    if (cached && cached.userId === userId) {
      const cacheAge = Date.now() - new Date(cached.cachedAt).getTime();
      if (cacheAge < CACHE_TTL_MS) {
        setSettings({
          language: cached.language,
          units: cached.units,
          showPastPerformance: cached.showPastPerformance ?? true,
        });
        setIsLoading(false);
        return;
      }
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('language, units')
        .eq('id', userId)
        .single();

      if (error) throw error;

      // showPastPerformance is stored in cache only (not in DB)
      const newSettings: UserSettings = {
        language: (data.language as Language) || 'es',
        units: (data.units as Units) || 'metric',
        showPastPerformance: cached?.showPastPerformance ?? true,
      };

      // Cache the result
      const cacheData: CachedUserSettings = {
        ...newSettings,
        cachedAt: new Date().toISOString(),
        userId,
      };
      safeSaveStorage(SETTINGS_CACHE_KEY, cacheData);

      setSettings(newSettings);
    } catch (error) {
      console.error('[UserSettings] Error fetching:', error);
      // Fallback to cache if available
      if (cached && cached.userId === userId) {
        setSettings({
          language: cached.language,
          units: cached.units,
          showPastPerformance: cached.showPastPerformance ?? true,
        });
      }
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  // Update language
  const setLanguage = useCallback(async (language: Language): Promise<boolean> => {
    if (!userId) return false;

    // Update local state immediately for responsiveness
    setSettings(prev => ({ ...prev, language }));

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ language, updated_at: new Date().toISOString() })
        .eq('id', userId);

      if (error) throw error;

      // Update cache
      const cached = safeParseStorage<CachedUserSettings | null>(SETTINGS_CACHE_KEY, null);
      safeSaveStorage(SETTINGS_CACHE_KEY, {
        ...cached,
        language,
        cachedAt: new Date().toISOString(),
        userId,
      });

      // Also update i18n instance
      try {
        const { changeLanguage: i18nChangeLanguage } = await import('@/i18n');
        await i18nChangeLanguage(language);
      } catch (e) {
        console.warn('[UserSettings] Could not update i18n:', e);
      }

      return true;
    } catch (error) {
      console.error('[UserSettings] Error updating language:', error);
      // Revert on error
      fetchSettings();
      return false;
    }
  }, [userId, fetchSettings]);

  // Update units
  const setUnits = useCallback(async (units: Units): Promise<boolean> => {
    if (!userId) return false;

    // Update local state immediately for responsiveness
    setSettings(prev => ({ ...prev, units }));

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ units, updated_at: new Date().toISOString() })
        .eq('id', userId);

      if (error) throw error;

      // Update cache
      const cached = safeParseStorage<CachedUserSettings | null>(SETTINGS_CACHE_KEY, null);
      safeSaveStorage(SETTINGS_CACHE_KEY, {
        ...cached,
        units,
        cachedAt: new Date().toISOString(),
        userId,
      });

      return true;
    } catch (error) {
      console.error('[UserSettings] Error updating units:', error);
      // Revert on error
      fetchSettings();
      return false;
    }
  }, [userId, fetchSettings]);

  // Toggle showPastPerformance (stored only in cache, not DB)
  const setShowPastPerformance = useCallback((show: boolean) => {
    setSettings(prev => ({ ...prev, showPastPerformance: show }));
    
    // Update cache
    const cached = safeParseStorage<CachedUserSettings | null>(SETTINGS_CACHE_KEY, null);
    safeSaveStorage(SETTINGS_CACHE_KEY, {
      ...cached,
      showPastPerformance: show,
      cachedAt: new Date().toISOString(),
      userId: userId || '',
    });
  }, [userId]);

  // Refresh settings
  const refresh = useCallback(() => {
    safeSaveStorage(SETTINGS_CACHE_KEY, null);
    fetchSettings();
  }, [fetchSettings]);

  // Initial fetch
  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  return {
    ...settings,
    isLoading,
    setLanguage,
    setUnits,
    setShowPastPerformance,
    refresh,
  };
};
