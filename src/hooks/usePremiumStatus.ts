/**
 * Premium Status Hook
 * 
 * Calculates real premium status using multiple DB columns:
 * - Primary: premium_active + premium_expires_at
 * - Fallback: subscription + subscription_start_date (computed 30 days)
 * 
 * Premium is active if any of these conditions are met:
 * 1. premium_active === true AND premium_expires_at > now
 * 2. subscription === 'premium' AND subscription_start_date + 30 days > now
 */

import { useCallback, useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

const PREMIUM_DURATION_DAYS = 30;

interface PremiumStatus {
  isActive: boolean;
  startedAt: string | null;
  expiresAt: string | null;
  daysRemaining: number;
}

const DEFAULT_STATUS: PremiumStatus = {
  isActive: false,
  startedAt: null,
  expiresAt: null,
  daysRemaining: 0,
};

// Cache key per user to avoid stale data
const getCacheKey = (userId: string) => `bodestat_premium_${userId}`;

export const usePremiumStatus = (userId: string | null) => {
  const [status, setStatus] = useState<PremiumStatus>(DEFAULT_STATUS);
  const [isLoading, setIsLoading] = useState(true);
  const fetchedRef = useRef(false);
  const lastUserIdRef = useRef<string | null>(null);

  // Calculate expiry date from start date
  const calculateExpiry = (startDate: string): Date => {
    const start = new Date(startDate);
    return new Date(start.getTime() + PREMIUM_DURATION_DAYS * 24 * 60 * 60 * 1000);
  };

  // Calculate days remaining
  const calculateDaysRemaining = (expiresAt: Date): number => {
    const now = new Date();
    const diffMs = expiresAt.getTime() - now.getTime();
    return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  };

  // Fetch premium status from database
  const fetchPremiumStatus = useCallback(async (forceRefresh = false) => {
    if (!userId) {
      setStatus(DEFAULT_STATUS);
      setIsLoading(false);
      return;
    }

    // Check cache first (unless forcing refresh)
    if (!forceRefresh) {
      const cacheKey = getCacheKey(userId);
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          const parsed = JSON.parse(cached);
          // Cache is valid for 5 minutes
          if (parsed.timestamp && Date.now() - parsed.timestamp < 5 * 60 * 1000) {
            console.log('[PremiumStatus] Using cached status');
            setStatus(parsed.status);
            setIsLoading(false);
            return;
          }
        }
      } catch (e) {
        // Ignore cache errors
      }
    }

    try {
      console.log('[PremiumStatus] Fetching from database for user:', userId, forceRefresh ? '(forced)' : '');
      
      // Query the profile with all premium-related fields
      const { data, error } = await supabase
        .from('profiles')
        .select('subscription, subscription_start_date, premium_active, premium_started_at, premium_expires_at')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('[PremiumStatus] Query error:', error);
        throw error;
      }

      console.log('[PremiumStatus] Database response:', data);

      let isActive = false;
      let startedAt: string | null = null;
      let expiresAt: string | null = null;
      let daysRemaining = 0;
      const now = new Date();

      // Method 1: Check premium_active and premium_expires_at (primary)
      if (data?.premium_active === true && data?.premium_expires_at) {
        const expiresDate = new Date(data.premium_expires_at);
        if (expiresDate > now) {
          isActive = true;
          startedAt = data.premium_started_at || null;
          expiresAt = data.premium_expires_at;
          daysRemaining = calculateDaysRemaining(expiresDate);
          console.log('[PremiumStatus] Active via premium_active/premium_expires_at');
        }
      }

      // Method 2: Fallback to subscription + subscription_start_date
      if (!isActive && data?.subscription === 'premium' && data?.subscription_start_date) {
        const expiresDate = calculateExpiry(data.subscription_start_date);
        if (expiresDate > now) {
          isActive = true;
          startedAt = data.subscription_start_date;
          expiresAt = expiresDate.toISOString();
          daysRemaining = calculateDaysRemaining(expiresDate);
          console.log('[PremiumStatus] Active via subscription/subscription_start_date');
          
          // Normalize: write back the premium_* fields for consistency
          try {
            await supabase
              .from('profiles')
              .update({
                premium_active: true,
                premium_started_at: data.subscription_start_date,
                premium_expires_at: expiresDate.toISOString(),
              })
              .eq('id', userId);
            console.log('[PremiumStatus] Normalized premium fields');
          } catch (e) {
            console.warn('[PremiumStatus] Failed to normalize fields:', e);
          }
        }
      }

      const newStatus: PremiumStatus = {
        isActive,
        startedAt,
        expiresAt,
        daysRemaining,
      };

      console.log('[PremiumStatus] Final status:', newStatus);
      setStatus(newStatus);

      // Update cache
      const cacheKey = getCacheKey(userId);
      try {
        localStorage.setItem(cacheKey, JSON.stringify({
          status: newStatus,
          timestamp: Date.now(),
        }));
      } catch (e) {
        // Ignore cache errors
      }
    } catch (error) {
      console.error('[PremiumStatus] Error fetching:', error);
      setStatus(DEFAULT_STATUS);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  // Activate premium (set all fields atomically)
  const activatePremium = useCallback(async (): Promise<boolean> => {
    if (!userId) return false;

    const now = new Date();
    const startedAt = now.toISOString();
    const expiresAt = new Date(now.getTime() + PREMIUM_DURATION_DAYS * 24 * 60 * 60 * 1000).toISOString();

    try {
      console.log('[PremiumStatus] Activating premium for user:', userId);
      
      const { error } = await supabase
        .from('profiles')
        .update({
          // Set all premium-related fields atomically
          subscription: 'premium',
          subscription_start_date: startedAt,
          premium_active: true,
          premium_started_at: startedAt,
          premium_expires_at: expiresAt,
        })
        .eq('id', userId);

      if (error) {
        console.error('[PremiumStatus] Activation error:', error);
        throw error;
      }

      const newStatus: PremiumStatus = {
        isActive: true,
        startedAt,
        expiresAt,
        daysRemaining: PREMIUM_DURATION_DAYS,
      };

      console.log('[PremiumStatus] Premium activated:', newStatus);
      setStatus(newStatus);

      // Update cache immediately
      const cacheKey = getCacheKey(userId);
      try {
        localStorage.setItem(cacheKey, JSON.stringify({
          status: newStatus,
          timestamp: Date.now(),
        }));
      } catch (e) {
        // Ignore
      }

      return true;
    } catch (error) {
      console.error('[PremiumStatus] Activation error:', error);
      return false;
    }
  }, [userId]);

  // Deactivate premium
  const deactivatePremium = useCallback(async (): Promise<boolean> => {
    if (!userId) return false;

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          subscription: 'free',
          subscription_start_date: null,
          premium_active: false,
          premium_started_at: null,
          premium_expires_at: null,
        })
        .eq('id', userId);

      if (error) throw error;

      setStatus(DEFAULT_STATUS);
      
      // Clear cache
      const cacheKey = getCacheKey(userId);
      try {
        localStorage.removeItem(cacheKey);
      } catch (e) {
        // Ignore
      }

      return true;
    } catch (error) {
      console.error('[PremiumStatus] Deactivation error:', error);
      return false;
    }
  }, [userId]);

  // Refresh status (force fetch from database, bypass cache)
  const refresh = useCallback(async () => {
    if (!userId) return;
    console.log('[PremiumStatus] Force refreshing...');
    setIsLoading(true);
    
    // Clear cache for this user
    const cacheKey = getCacheKey(userId);
    try {
      localStorage.removeItem(cacheKey);
    } catch (e) {
      // Ignore
    }
    
    await fetchPremiumStatus(true);
  }, [fetchPremiumStatus, userId]);

  // Initial fetch on mount or when userId changes
  useEffect(() => {
    if (userId && (userId !== lastUserIdRef.current || !fetchedRef.current)) {
      lastUserIdRef.current = userId;
      fetchedRef.current = true;
      fetchPremiumStatus();
    } else if (!userId) {
      lastUserIdRef.current = null;
      fetchedRef.current = false;
      setStatus(DEFAULT_STATUS);
      setIsLoading(false);
    }
  }, [userId, fetchPremiumStatus]);

  return {
    ...status,
    isPremium: status.isActive,
    isLoading,
    activatePremium,
    deactivatePremium,
    refresh,
  };
};
