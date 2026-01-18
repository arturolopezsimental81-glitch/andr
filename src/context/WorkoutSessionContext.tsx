/**
 * Workout Session Context
 * 
 * Single source of truth for active workout session across the app.
 * This context wraps useWorkoutSession and provides the session state
 * to all components without creating multiple hook instances.
 */

import React, { createContext, useContext, ReactNode, useMemo, useCallback } from 'react';
import { useWorkoutSession } from '@/hooks/useWorkoutSession';
import { ActiveSession, Routine, RoutineExercise } from '@/types/routines';
import { Exercise } from '@/types/fitness';
import { exerciseLibrary } from '@/data/seedData';
import { supabase } from '@/integrations/supabase/client';
import { newId } from '@/lib/uuid';

// Type for exercises from programs (different structure than RoutineExercise)
interface WorkoutExercise {
  id: string;
  exerciseId: string;
  sets: number;
  reps: string;
  weight: number;
  notes?: string;
}

interface WorkoutSessionContextValue {
  // Session state
  activeSession: ActiveSession | null;
  hasActiveSession: boolean;
  isMinimized: boolean;
  isSaving: boolean;
  
  // Session lifecycle
  startSessionFromRoutine: (routine: Routine) => Promise<ActiveSession | null>;
  startSessionFromWorkout: (params: {
    workoutId: string;
    workoutName: string;
    exercises: WorkoutExercise[];
    programId?: string;
  }) => Promise<ActiveSession | null>;
  startQuickSession: (name?: string) => ActiveSession;
  cancelSession: () => void;
  completeSession: () => Promise<boolean>;
  minimizeSession: () => void;
  resumeSession: () => void;
  pauseTimer: () => void;
  unpauseTimer: () => void;
  
  // Exercise management
  addExerciseToSession: (exerciseId: string, exerciseName: string) => void;
  removeExerciseFromSession: (exerciseRowId: string) => void;
  replaceExerciseInSession: (oldExerciseRowId: string, newExerciseId: string, newExerciseName: string) => void;
  reorderSessionExercises: (exerciseIds: string[]) => void;
  
  // Set management
  updateSet: (exerciseRowId: string, setId: string, updates: any) => void;
  addSet: (exerciseRowId: string) => void;
  removeSet: (exerciseRowId: string, setId: string) => void;
  duplicateSet: (exerciseRowId: string, setId: string) => void;
  
  // Rest timer
  startRestTimer: (duration: number) => void;
  stopRestTimer: () => void;
  
  // Utilities
  formatElapsedTime: () => string;
  getSessionStats: () => { completedSets: number; totalSets: number; volume: number };
}

const WorkoutSessionContext = createContext<WorkoutSessionContextValue | null>(null);

interface CompletedSessionData {
  id: string;
  workoutId: string;
  programId?: string;
  startedAt: string;
  completedAt: string;
  exercises: {
    exerciseId: string;
    sets: {
      setNumber: number;
      weight: number;
      reps: number;
      completed: boolean;
    }[];
  }[];
}

interface WorkoutSessionProviderProps {
  children: ReactNode;
  userId: string | null;
  customExercises: Exercise[];
  completedSessions?: CompletedSessionData[];
  onSessionComplete?: (session: CompletedSessionData) => void | Promise<void>;
}

export const WorkoutSessionProvider: React.FC<WorkoutSessionProviderProps> = ({
  children,
  userId,
  customExercises,
  completedSessions = [],
  onSessionComplete,
}) => {
  // Combine library + custom exercises
  const allExercises = useMemo(() => {
    return [...exerciseLibrary, ...customExercises];
  }, [customExercises]);

  // Use a ref to always have the latest callback without causing re-renders
  const onSessionCompleteRef = React.useRef(onSessionComplete);
  React.useEffect(() => {
    onSessionCompleteRef.current = onSessionComplete;
  }, [onSessionComplete]);

  // Stable callback that always calls the latest version (handles both sync and async)
  const stableOnSessionComplete = React.useCallback(async (session: CompletedSessionData) => {
    console.log('[WorkoutSessionContext] Calling onSessionComplete with:', session.id);
    await onSessionCompleteRef.current?.(session);
  }, []);

  // Single instance of the workout session hook - pass stable callback
  const sessionHook = useWorkoutSession(userId, allExercises, stableOnSessionComplete);

  // Wrap startSession to handle different input formats
  const startSessionFromRoutine = useCallback(async (routine: Routine): Promise<ActiveSession | null> => {
    console.log('[SessionContext] Starting session from routine:', routine.name);
    return sessionHook.startSession(routine);
  }, [sessionHook.startSession]);

  // Helper to get last weight/reps for an exercise from completed sessions
  // Searches by both exerciseId AND exercise name for better matching
  const getLastPerformance = useCallback((exerciseId: string, exerciseName?: string): { weight: number; reps: number } | null => {
    // Search all completed sessions for this exercise (by ID or name)
    for (const session of completedSessions) {
      // First try to find by ID
      let exerciseData = session.exercises.find(e => e.exerciseId === exerciseId);
      
      // If not found by ID and we have a name, try matching by name
      if (!exerciseData && exerciseName) {
        const normalizedSearchName = exerciseName.toLowerCase().trim();
        exerciseData = session.exercises.find(e => {
          // Check if the session exercise has a name stored (it might be in exerciseId as ex-N)
          // Look up the exercise name from allExercises
          const exerciseInfo = allExercises.find(ex => ex.id === e.exerciseId);
          if (exerciseInfo) {
            return exerciseInfo.name.toLowerCase().trim() === normalizedSearchName;
          }
          return false;
        });
      }
      
      if (exerciseData && exerciseData.sets.length > 0) {
        const completedSets = exerciseData.sets.filter(s => s.completed && s.weight > 0);
        if (completedSets.length > 0) {
          const lastSet = completedSets[completedSets.length - 1];
          console.log(`[SessionContext] Found last performance for ${exerciseName || exerciseId}:`, lastSet.weight, 'kg');
          return { weight: lastSet.weight, reps: lastSet.reps };
        }
      }
    }
    return null;
  }, [completedSessions, allExercises]);

  // New method to start session directly from workout exercises (from programs)
  const startSessionFromWorkout = useCallback(async (params: {
    workoutId: string;
    workoutName: string;
    exercises: WorkoutExercise[];
    programId?: string;
  }): Promise<ActiveSession | null> => {
    const { workoutId, workoutName, exercises, programId } = params;
    
    console.log('[SessionContext] Starting session from workout:', workoutName, 'with', exercises.length, 'exercises');
    
    if (exercises.length === 0) {
      console.warn('[SessionContext] No exercises to start session');
      return null;
    }

    // Convert workout exercises to routine exercises format with last performance data
    const routineExercises: RoutineExercise[] = exercises.map((ex, index) => {
      const exerciseInfo = allExercises.find(e => e.id === ex.exerciseId);
      const exerciseName = exerciseInfo?.name || 'Ejercicio';
      const lastPerformance = getLastPerformance(ex.exerciseId, exerciseName);
      return {
        id: newId(),
        routine_id: workoutId,
        user_id: userId || '',
        exercise_id: ex.exerciseId,
        position: index,
        default_sets: ex.sets || 3,
        default_reps: ex.reps || '10-12',
        default_weight: lastPerformance?.weight || ex.weight || 0,
        created_at: new Date().toISOString(),
        exercise_name: exerciseInfo?.name || 'Ejercicio',
        muscle_group: exerciseInfo?.muscleGroup,
        equipment: exerciseInfo?.equipment,
        // Include last_performance for display in UI
        last_performance: lastPerformance,
      };
    });

    // Create routine object for the session - include programId for cycling
    const routineData: Routine & { program_id?: string } = {
      id: workoutId,
      user_id: userId || '',
      name: workoutName,
      target_mode: 'routine',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      exercises: routineExercises,
      program_id: programId, // CRITICAL: Pass programId for workout cycling
    };

    return sessionHook.startSession(routineData);
  }, [userId, allExercises, getLastPerformance, sessionHook.startSession]);

  const value: WorkoutSessionContextValue = useMemo(() => ({
    // Session state
    activeSession: sessionHook.activeSession,
    hasActiveSession: sessionHook.hasActiveSession,
    isMinimized: sessionHook.isMinimized,
    isSaving: sessionHook.isSaving,
    
    // Session lifecycle
    startSessionFromRoutine,
    startSessionFromWorkout,
    startQuickSession: sessionHook.startQuickSession,
    cancelSession: sessionHook.cancelSession,
    completeSession: sessionHook.completeSession,
    minimizeSession: sessionHook.minimizeSession,
    resumeSession: sessionHook.resumeSession,
    pauseTimer: sessionHook.pauseTimer,
    unpauseTimer: sessionHook.unpauseTimer,
    
    // Exercise management
    addExerciseToSession: sessionHook.addExerciseToSession,
    removeExerciseFromSession: sessionHook.removeExerciseFromSession,
    replaceExerciseInSession: sessionHook.replaceExerciseInSession,
    reorderSessionExercises: sessionHook.reorderSessionExercises,
    
    // Set management
    updateSet: sessionHook.updateSet,
    addSet: sessionHook.addSet,
    removeSet: sessionHook.removeSet,
    duplicateSet: sessionHook.duplicateSet,
    
    // Rest timer
    startRestTimer: sessionHook.startRestTimer,
    stopRestTimer: sessionHook.stopRestTimer,
    
    // Utilities
    formatElapsedTime: sessionHook.formatElapsedTime,
    getSessionStats: sessionHook.getSessionStats,
  }), [
    sessionHook,
    startSessionFromRoutine,
    startSessionFromWorkout,
  ]);

  return (
    <WorkoutSessionContext.Provider value={value}>
      {children}
    </WorkoutSessionContext.Provider>
  );
};

export const useWorkoutSessionContext = (): WorkoutSessionContextValue => {
  const context = useContext(WorkoutSessionContext);
  if (!context) {
    throw new Error('useWorkoutSessionContext must be used within a WorkoutSessionProvider');
  }
  return context;
};
