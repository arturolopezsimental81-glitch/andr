/**
 * Workout History Hook
 * 
 * Fetches completed workout sessions from Supabase
 */

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { 
  WorkoutSessionDB, 
  WorkoutSessionExerciseDB, 
  WorkoutSessionSetDB 
} from '@/types/routines';

export interface WorkoutHistorySession extends WorkoutSessionDB {
  exercises?: (WorkoutSessionExerciseDB & { sets?: WorkoutSessionSetDB[] })[];
}

export const useWorkoutHistory = (userId: string | null) => {
  const [sessions, setSessions] = useState<WorkoutHistorySession[]>([]);
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    if (!userId) {
      setSessions([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      // Load sessions ordered by date
      const { data: sessionsData, error } = await supabase
        .from('workout_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('started_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      setSessions((sessionsData || []) as WorkoutHistorySession[]);
    } catch (error) {
      console.error('Error loading workout history:', error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // Load full session details (exercises + sets)
  const loadSessionDetails = useCallback(async (sessionId: string): Promise<WorkoutHistorySession | null> => {
    try {
      // Load session
      const { data: session, error: sessionError } = await supabase
        .from('workout_sessions')
        .select('*')
        .eq('id', sessionId)
        .single();

      if (sessionError) throw sessionError;

      // Load exercises
      const { data: exercises, error: exercisesError } = await supabase
        .from('workout_session_exercises')
        .select('*')
        .eq('session_id', sessionId)
        .order('position', { ascending: true });

      if (exercisesError) throw exercisesError;

      // Load sets for each exercise
      const exerciseIds = (exercises || []).map(e => e.id);
      let setsData: WorkoutSessionSetDB[] = [];

      if (exerciseIds.length > 0) {
        const { data, error: setsError } = await supabase
          .from('workout_session_sets')
          .select('*')
          .in('session_exercise_id', exerciseIds)
          .order('set_index', { ascending: true });

        if (setsError) throw setsError;
        setsData = (data || []) as WorkoutSessionSetDB[];
      }

      // Combine exercises with their sets
      const exercisesWithSets = (exercises || []).map(exercise => ({
        ...exercise,
        sets: setsData.filter(s => s.session_exercise_id === exercise.id),
      }));

      return {
        ...session,
        exercises: exercisesWithSets,
      } as WorkoutHistorySession;
    } catch (error) {
      console.error('Error loading session details:', error);
      return null;
    }
  }, []);

  // Get sessions for a specific date (using local timezone)
  const getSessionsForDate = useCallback((date: Date) => {
    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    
    return sessions.filter(session => {
      const sessionDate = new Date(session.started_at);
      const sessionDateStr = `${sessionDate.getFullYear()}-${String(sessionDate.getMonth() + 1).padStart(2, '0')}-${String(sessionDate.getDate()).padStart(2, '0')}`;
      return sessionDateStr === dateStr;
    });
  }, [sessions]);

  // Check if user worked out today
  const hasWorkedOutToday = useCallback(() => {
    return getSessionsForDate(new Date()).length > 0;
  }, [getSessionsForDate]);

  // Get weekly summary
  const getWeeklySummary = useCallback(() => {
    const now = new Date();
    const weekAgo = new Date(now);
    weekAgo.setDate(weekAgo.getDate() - 7);

    const weeklySessions = sessions.filter(s => new Date(s.started_at) >= weekAgo);
    
    return {
      workouts: weeklySessions.length,
      volume: weeklySessions.reduce((sum, s) => sum + (s.total_volume_kg || 0), 0),
      sets: weeklySessions.reduce((sum, s) => sum + (s.total_sets || 0), 0),
      duration: weeklySessions.reduce((sum, s) => sum + (s.duration_seconds || 0), 0),
    };
  }, [sessions]);

  return {
    sessions,
    loading,
    loadHistory,
    loadSessionDetails,
    getSessionsForDate,
    hasWorkedOutToday,
    getWeeklySummary,
  };
};
