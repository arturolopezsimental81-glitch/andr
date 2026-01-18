/**
 * Active Workout Session Hook
 * 
 * Manages persistent workout session state across app lifecycle.
 * Persists to localStorage + Supabase for recovery after app close.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { WorkoutSession } from '@/types/fitness';
import { safeParseStorage, safeSaveStorage, safeRemoveItem } from '@/lib/safeStorage';

const ACTIVE_SESSION_KEY = 'fitapp_active_session';

export interface ActiveSessionState {
  session: WorkoutSession | null;
  isMinimized: boolean;
  elapsedSeconds: number;
  isPaused: boolean;
}

const DEFAULT_STATE: ActiveSessionState = {
  session: null,
  isMinimized: false,
  elapsedSeconds: 0,
  isPaused: false,
};

export const useActiveSession = () => {
  const [state, setState] = useState<ActiveSessionState>(() => {
    const saved = safeParseStorage<ActiveSessionState>(ACTIVE_SESSION_KEY, DEFAULT_STATE);
    // Recalculate elapsed time if session was active
    if (saved.session) {
      const startedAt = new Date(saved.session.startedAt).getTime();
      const now = Date.now();
      const calculatedElapsed = Math.floor((now - startedAt) / 1000);
      return { ...saved, elapsedSeconds: calculatedElapsed };
    }
    return saved;
  });

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Timer effect
  useEffect(() => {
    if (state.session && !state.isPaused) {
      timerRef.current = setInterval(() => {
        setState(s => ({ ...s, elapsedSeconds: s.elapsedSeconds + 1 }));
      }, 1000);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [state.session, state.isPaused]);

  // Persist state changes
  useEffect(() => {
    if (state.session) {
      safeSaveStorage(ACTIVE_SESSION_KEY, state);
    } else {
      safeRemoveItem(ACTIVE_SESSION_KEY);
    }
  }, [state]);

  const startSession = useCallback((session: WorkoutSession) => {
    setState({
      session,
      isMinimized: false,
      elapsedSeconds: 0,
      isPaused: false,
    });
  }, []);

  const updateSession = useCallback((updates: Partial<WorkoutSession>) => {
    setState(s => ({
      ...s,
      session: s.session ? { ...s.session, ...updates } : null,
    }));
  }, []);

  const minimizeSession = useCallback(() => {
    setState(s => ({ ...s, isMinimized: true }));
  }, []);

  const resumeSession = useCallback(() => {
    setState(s => ({ ...s, isMinimized: false }));
  }, []);

  const pauseTimer = useCallback(() => {
    setState(s => ({ ...s, isPaused: true }));
  }, []);

  const unpauseTimer = useCallback(() => {
    setState(s => ({ ...s, isPaused: false }));
  }, []);

  const endSession = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    setState(DEFAULT_STATE);
    safeRemoveItem(ACTIVE_SESSION_KEY);
  }, []);

  const formatElapsedTime = useCallback(() => {
    const hours = Math.floor(state.elapsedSeconds / 3600);
    const minutes = Math.floor((state.elapsedSeconds % 3600) / 60);
    const seconds = state.elapsedSeconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }, [state.elapsedSeconds]);

  const hasActiveSession = state.session !== null;

  return {
    ...state,
    hasActiveSession,
    startSession,
    updateSession,
    minimizeSession,
    resumeSession,
    pauseTimer,
    unpauseTimer,
    endSession,
    formatElapsedTime,
  };
};
