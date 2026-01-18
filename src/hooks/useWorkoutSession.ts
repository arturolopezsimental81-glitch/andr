/**
 * Workout Session Hook
 * 
 * Manages active workout sessions with persistence to localStorage and Supabase
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

// Type assertion for new tables not yet in generated types
const db = supabase as any;
import { 
  ActiveSession, 
  ActiveSessionExercise, 
  ActiveSessionSet,
  Routine,
  RoutineExercise 
} from '@/types/routines';
import { Exercise } from '@/types/fitness';
import { safeParseStorage, safeSaveStorage, safeRemoveItem } from '@/lib/safeStorage';
import { useToast } from '@/hooks/use-toast';
import { newId } from '@/lib/uuid';

// Type for completed session callback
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

const ACTIVE_SESSION_KEY = 'bodestat_active_session';
const PENDING_ROUTINE_KEY = 'bodestat_pending_routine';

export const useWorkoutSession = (
  userId: string | null, 
  exercises: Exercise[],
  onSessionComplete?: (session: CompletedSessionData) => void | Promise<void>
) => {
  // Initialize from storage - check both active session and pending routine
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(() => {
    // First check for existing active session
    const stored = safeParseStorage<ActiveSession | null>(ACTIVE_SESSION_KEY, null);
    if (stored) return stored;
    return null;
  });
  const [isSaving, setIsSaving] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  // Helper function to build session from pending routine
  const buildSessionFromPending = useCallback(() => {
    const pendingRoutine = safeParseStorage<Routine | null>(PENDING_ROUTINE_KEY, null);
    if (!pendingRoutine || !pendingRoutine.exercises || pendingRoutine.exercises.length === 0) {
      return null;
    }

    console.log('[WorkoutSession] Building session from pending routine:', pendingRoutine.name);
    
    const sessionExercises: ActiveSessionExercise[] = pendingRoutine.exercises
      .sort((a, b) => a.position - b.position)
      .map((re, index) => {
        const exerciseInfo = exercises.find(e => e.id === re.exercise_id);
        const exerciseName = re.exercise_name || exerciseInfo?.name || 'Ejercicio';
        const defaultSets = re.default_sets || 3;
        const defaultReps = parseInt(re.default_reps?.split('-')[0] || '10') || 10;
        const defaultWeight = re.default_weight || 0;
        
        const sets: ActiveSessionSet[] = Array.from({ length: defaultSets }, (_, i) => ({
          id: newId(),
          set_index: i,
          weight: defaultWeight,
          reps: defaultReps,
          completed: false,
        }));

        return {
          id: newId(),
          exercise_id: re.exercise_id,
          exercise_name: exerciseName,
          muscle_group: exerciseInfo?.muscleGroup || re.muscle_group,
          equipment: exerciseInfo?.equipment || re.equipment,
          position: index,
          sets,
        };
      });

    const newSession: ActiveSession = {
      id: newId(),
      routine_id: pendingRoutine.id,
      program_id: (pendingRoutine as any).program_id,
      routine_name: pendingRoutine.name,
      started_at: new Date().toISOString(),
      elapsed_seconds: 0,
      exercises: sessionExercises,
      is_minimized: false,
      is_paused: false,
      current_exercise_index: 0,
    };

    console.log('[WorkoutSession] Created session with', sessionExercises.length, 'exercises');
    return newSession;
  }, [exercises]);

  // Check for pending routine on mount - this runs once and handles both new sessions and resume
  useEffect(() => {
    // Helper function to process pending routine
    const processPendingRoutine = (): boolean => {
      const pendingRoutine = safeParseStorage<Routine | null>(PENDING_ROUTINE_KEY, null);
      
      if (pendingRoutine && pendingRoutine.exercises && pendingRoutine.exercises.length > 0) {
        console.log('[WorkoutSession] Found pending routine, building new session:', pendingRoutine.name);
        
        // Build session using the exercises from the pending routine directly
        // NOT using buildSessionFromPending which depends on cached exercises state
        const sessionExercises: ActiveSessionExercise[] = pendingRoutine.exercises
          .sort((a: RoutineExercise, b: RoutineExercise) => a.position - b.position)
          .map((re: RoutineExercise, index: number) => {
            const exerciseInfo = exercises.find(e => e.id === re.exercise_id);
            const exerciseName = re.exercise_name || exerciseInfo?.name || 'Ejercicio';
            const defaultSets = re.default_sets || 3;
            
            // Use last_performance values if available, otherwise use defaults
            const lastPerf = re.last_performance;
            const defaultReps = parseInt(re.default_reps?.split('-')[0] || '10') || 10;
            const prefilledWeight = lastPerf?.weight ?? (re.default_weight ?? 0);
            const prefilledReps = lastPerf?.reps ?? defaultReps;
            
            const sets: ActiveSessionSet[] = Array.from({ length: defaultSets }, (_, i) => ({
              id: newId(),
              set_index: i,
              weight: prefilledWeight,
              reps: prefilledReps,
              completed: false,
            }));

            return {
              id: newId(),
              exercise_id: re.exercise_id,
              exercise_name: exerciseName,
              muscle_group: exerciseInfo?.muscleGroup || re.muscle_group,
              equipment: exerciseInfo?.equipment || re.equipment,
              position: index,
              sets,
              // Pass through last_performance for display in UI
              last_performance: re.last_performance || null,
            };
          });

        if (sessionExercises.length > 0) {
          const newSession: ActiveSession = {
            id: newId(),
            routine_id: pendingRoutine.id,
            program_id: (pendingRoutine as any).program_id,
            routine_name: pendingRoutine.name,
            started_at: new Date().toISOString(),
            elapsed_seconds: 0,
            exercises: sessionExercises,
            is_minimized: false,
            is_paused: false,
            current_exercise_index: 0,
          };
          
          console.log('[WorkoutSession] Created session with', sessionExercises.length, 'exercises');
          setActiveSession(newSession);
          safeSaveStorage(ACTIVE_SESSION_KEY, newSession);
          safeRemoveItem(PENDING_ROUTINE_KEY);
          return true;
        }
      }
      return false;
    };

    // PRIORITY 1: Always check for pending routine FIRST
    // This handles new workout starts and must override any stale session
    if (processPendingRoutine()) {
      return;
    }
    
    // PRIORITY 2: Check if there's an existing active session in state
    if (activeSession) {
      return;
    }
    
    // PRIORITY 3: Check if there's an active session in storage (resuming from minimize/refresh)
    const existingSession = safeParseStorage<ActiveSession | null>(ACTIVE_SESSION_KEY, null);
    if (existingSession) {
      console.log('[WorkoutSession] Resuming existing session from storage:', existingSession.routine_name);
      setActiveSession(existingSession);
      return;
    }
    
    // If not found immediately, poll briefly (for navigation timing)
    let attempts = 0;
    const maxAttempts = 10; // 10 attempts * 50ms = 500ms max
    
    const intervalId = setInterval(() => {
      attempts++;
      
      // Check if pending routine appeared
      if (processPendingRoutine()) {
        clearInterval(intervalId);
        return;
      }
      
      // Check if session appeared in storage
      const stored = safeParseStorage<ActiveSession | null>(ACTIVE_SESSION_KEY, null);
      if (stored) {
        console.log('[WorkoutSession] Found session in storage after polling');
        setActiveSession(stored);
        clearInterval(intervalId);
        return;
      }
      
      // Stop after max attempts
      if (attempts >= maxAttempts) {
        console.log('[WorkoutSession] No session found after polling');
        clearInterval(intervalId);
      }
    }, 50);
    
    return () => clearInterval(intervalId);
  // Note: We intentionally only run this on mount and when exercises change
  // We don't want to re-run when activeSession changes because that would cause loops
  }, [exercises]);

  // Re-sync from localStorage when window regains focus (for tab switching)
  useEffect(() => {
    const syncFromStorage = () => {
      const stored = safeParseStorage<ActiveSession | null>(ACTIVE_SESSION_KEY, null);
      if (stored) {
        setActiveSession(prev => {
          if (!prev || stored.id !== prev.id) {
            return stored;
          }
          return prev;
        });
      }
    };

    window.addEventListener('focus', syncFromStorage);
    
    const handleStorage = (e: StorageEvent) => {
      if (e.key === ACTIVE_SESSION_KEY || e.key === PENDING_ROUTINE_KEY) {
        // Check if pending routine was added
        if (e.key === PENDING_ROUTINE_KEY && e.newValue) {
          const session = buildSessionFromPending();
          if (session) {
            setActiveSession(session);
            safeSaveStorage(ACTIVE_SESSION_KEY, session);
            safeRemoveItem(PENDING_ROUTINE_KEY);
          }
        } else {
          syncFromStorage();
        }
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener('focus', syncFromStorage);
      window.removeEventListener('storage', handleStorage);
    };
  }, [buildSessionFromPending]);

  // Timer effect - runs when session is active and not paused
  useEffect(() => {
    if (activeSession && !activeSession.is_paused) {
      timerRef.current = setInterval(() => {
        setActiveSession(prev => {
          if (!prev) return prev;
          const updated = { ...prev, elapsed_seconds: prev.elapsed_seconds + 1 };
          safeSaveStorage(ACTIVE_SESSION_KEY, updated);
          return updated;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [activeSession?.is_paused, activeSession?.id]);

  // Rest timer effect
  useEffect(() => {
    if (activeSession?.rest_timer?.is_active && activeSession.rest_timer.remaining > 0) {
      const restTimer = setInterval(() => {
        setActiveSession(prev => {
          if (!prev?.rest_timer?.is_active) return prev;
          
          const newRemaining = prev.rest_timer.remaining - 1;
          
          if (newRemaining <= 0) {
            // Timer finished - will trigger notification from component
            return {
              ...prev,
              rest_timer: { ...prev.rest_timer, remaining: 0, is_active: false },
            };
          }
          
          return {
            ...prev,
            rest_timer: { ...prev.rest_timer, remaining: newRemaining },
          };
        });
      }, 1000);

      return () => clearInterval(restTimer);
    }
  }, [activeSession?.rest_timer?.is_active, activeSession?.rest_timer?.remaining]);

  // Persist session changes
  useEffect(() => {
    if (activeSession) {
      safeSaveStorage(ACTIVE_SESSION_KEY, activeSession);
    }
  }, [activeSession]);

  // Get exercise info helper
  const getExerciseInfo = useCallback((exerciseId: string) => {
    return exercises.find(e => e.id === exerciseId);
  }, [exercises]);

  // Build session exercises from routine exercises array
  const buildSessionExercises = useCallback((routineExercises: RoutineExercise[]): ActiveSessionExercise[] => {
    return routineExercises
      .sort((a, b) => a.position - b.position)
      .map((re, index) => {
        const exerciseInfo = getExerciseInfo(re.exercise_id);
        const exerciseName = re.exercise_name || exerciseInfo?.name || 'Ejercicio';
        const defaultSets = re.default_sets || 3;
        const defaultReps = parseInt(re.default_reps?.split('-')[0] || '10') || 10;
        const defaultWeight = re.default_weight || 0;
        
        const sets: ActiveSessionSet[] = Array.from({ length: defaultSets }, (_, i) => ({
          id: newId(),
          set_index: i,
          weight: defaultWeight,
          reps: defaultReps,
          completed: false,
        }));

        console.log(`[WorkoutSession] Added exercise: ${exerciseName}, ${sets.length} sets`);

        return {
          id: newId(),
          exercise_id: re.exercise_id,
          exercise_name: exerciseName,
          muscle_group: exerciseInfo?.muscleGroup || re.muscle_group,
          equipment: exerciseInfo?.equipment || re.equipment,
          position: index,
          sets,
        };
      });
  }, [getExerciseInfo]);

  // Start new session from routine - fetch exercises from DB if missing
  const startSession = useCallback(async (routine: Routine): Promise<ActiveSession | null> => {
    console.log('[WorkoutSession] Starting session from routine:', routine.name, 'Exercises:', routine.exercises?.length || 0);
    
    let routineExercises = routine.exercises || [];
    
    // If no exercises provided, fetch from DB
    if (routineExercises.length === 0 && routine.id) {
      console.log('[WorkoutSession] No exercises in routine, fetching from DB...');
      try {
        const { data, error } = await db
          .from('routine_exercises')
          .select('*')
          .eq('routine_id', routine.id)
          .order('position', { ascending: true });
        
        if (error) {
          console.error('[WorkoutSession] Error fetching exercises:', error);
        } else if (data && data.length > 0) {
          routineExercises = data as RoutineExercise[];
          console.log('[WorkoutSession] Fetched', routineExercises.length, 'exercises from DB');
        }
      } catch (err) {
        console.error('[WorkoutSession] Fetch error:', err);
      }
    }
    
    if (routineExercises.length === 0) {
      console.warn('[WorkoutSession] No exercises found for routine:', routine.id);
      toast({
        title: 'Sin ejercicios',
        description: 'Añade ejercicios a tu rutina antes de iniciar',
        variant: 'destructive',
      });
      return null;
    }
    
    const sessionExercises = buildSessionExercises(routineExercises);

    const newSession: ActiveSession = {
      id: newId(),
      routine_id: routine.id,
      program_id: (routine as any).program_id, // Track program for cycling
      routine_name: routine.name,
      started_at: new Date().toISOString(),
      elapsed_seconds: 0,
      exercises: sessionExercises,
      is_minimized: false,
      is_paused: false,
      current_exercise_index: 0,
    };

    console.log('[WorkoutSession] Created new session with', sessionExercises.length, 'exercises');
    setActiveSession(newSession);
    safeSaveStorage(ACTIVE_SESSION_KEY, newSession);
    
    return newSession;
  }, [buildSessionExercises, toast]);

  // Start quick session (without routine)
  const startQuickSession = useCallback((name: string = 'Quick Workout') => {
    const newSession: ActiveSession = {
      id: newId(),
      routine_name: name,
      started_at: new Date().toISOString(),
      elapsed_seconds: 0,
      exercises: [],
      is_minimized: false,
      is_paused: false,
      current_exercise_index: 0,
    };

    setActiveSession(newSession);
    safeSaveStorage(ACTIVE_SESSION_KEY, newSession);
    
    return newSession;
  }, []);

  // Add exercise to active session
  const addExerciseToSession = useCallback((exerciseId: string, exerciseName: string) => {
    if (!activeSession) return;

    const exerciseInfo = getExerciseInfo(exerciseId);
    const newExercise: ActiveSessionExercise = {
      id: newId(),
      exercise_id: exerciseId,
      exercise_name: exerciseInfo?.name || exerciseName,
      muscle_group: exerciseInfo?.muscleGroup,
      equipment: exerciseInfo?.equipment,
      position: activeSession.exercises.length,
      sets: [
        { id: newId(), set_index: 0, weight: 0, reps: 10, completed: false },
        { id: newId(), set_index: 1, weight: 0, reps: 10, completed: false },
        { id: newId(), set_index: 2, weight: 0, reps: 10, completed: false },
      ],
    };

    setActiveSession(prev => {
      if (!prev) return prev;
      return { ...prev, exercises: [...prev.exercises, newExercise] };
    });
  }, [activeSession, getExerciseInfo]);

  // Remove exercise from session
  const removeExerciseFromSession = useCallback((exerciseRowId: string) => {
    setActiveSession(prev => {
      if (!prev) return prev;
      const filtered = prev.exercises.filter(e => e.id !== exerciseRowId);
      return { ...prev, exercises: filtered.map((e, i) => ({ ...e, position: i })) };
    });
  }, []);

  // Replace exercise in session
  const replaceExerciseInSession = useCallback((
    oldExerciseRowId: string,
    newExerciseId: string,
    newExerciseName: string
  ) => {
    const exerciseInfo = getExerciseInfo(newExerciseId);
    
    setActiveSession(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map(e => {
          if (e.id !== oldExerciseRowId) return e;
          return {
            ...e,
            exercise_id: newExerciseId,
            exercise_name: exerciseInfo?.name || newExerciseName,
            muscle_group: exerciseInfo?.muscleGroup,
            equipment: exerciseInfo?.equipment,
          };
        }),
      };
    });
  }, [getExerciseInfo]);

  // Reorder exercises in session
  const reorderSessionExercises = useCallback((exerciseIds: string[]) => {
    setActiveSession(prev => {
      if (!prev) return prev;
      
      const reordered = exerciseIds
        .map((id, index) => {
          const exercise = prev.exercises.find(e => e.id === id);
          return exercise ? { ...exercise, position: index } : null;
        })
        .filter(Boolean) as ActiveSessionExercise[];

      return { ...prev, exercises: reordered };
    });
  }, []);

  // Update set
  const updateSet = useCallback((
    exerciseRowId: string,
    setId: string,
    updates: Partial<ActiveSessionSet>
  ) => {
    setActiveSession(prev => {
      if (!prev) return prev;
      
      return {
        ...prev,
        exercises: prev.exercises.map(e => {
          if (e.id !== exerciseRowId) return e;
          return {
            ...e,
            sets: e.sets.map(s => 
              s.id === setId ? { ...s, ...updates } : s
            ),
          };
        }),
      };
    });
  }, []);

  // Add set to exercise
  const addSet = useCallback((exerciseRowId: string) => {
    setActiveSession(prev => {
      if (!prev) return prev;
      
      return {
        ...prev,
        exercises: prev.exercises.map(e => {
          if (e.id !== exerciseRowId) return e;
          const lastSet = e.sets[e.sets.length - 1];
          const newSet: ActiveSessionSet = {
            id: newId(),
            set_index: e.sets.length,
            weight: lastSet?.weight || 0,
            reps: lastSet?.reps || 10,
            completed: false,
          };
          return { ...e, sets: [...e.sets, newSet] };
        }),
      };
    });
  }, []);

  // Remove set from exercise
  const removeSet = useCallback((exerciseRowId: string, setId: string) => {
    setActiveSession(prev => {
      if (!prev) return prev;
      
      return {
        ...prev,
        exercises: prev.exercises.map(e => {
          if (e.id !== exerciseRowId) return e;
          const filtered = e.sets.filter(s => s.id !== setId);
          return {
            ...e,
            sets: filtered.map((s, i) => ({ ...s, set_index: i })),
          };
        }),
      };
    });
  }, []);

  // Duplicate set
  const duplicateSet = useCallback((exerciseRowId: string, setId: string) => {
    setActiveSession(prev => {
      if (!prev) return prev;
      
      return {
        ...prev,
        exercises: prev.exercises.map(e => {
          if (e.id !== exerciseRowId) return e;
          
          const setIndex = e.sets.findIndex(s => s.id === setId);
          if (setIndex === -1) return e;
          
          const setToDupe = e.sets[setIndex];
          const newSet: ActiveSessionSet = {
            ...setToDupe,
            id: newId(),
            completed: false,
          };
          
          const newSets = [...e.sets];
          newSets.splice(setIndex + 1, 0, newSet);
          
          return {
            ...e,
            sets: newSets.map((s, i) => ({ ...s, set_index: i })),
          };
        }),
      };
    });
  }, []);

  // Rest timer controls
  const startRestTimer = useCallback((duration: number) => {
    setActiveSession(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        rest_timer: {
          duration,
          remaining: duration,
          is_active: true,
        },
      };
    });
  }, []);

  const stopRestTimer = useCallback(() => {
    setActiveSession(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        rest_timer: undefined,
      };
    });
  }, []);

  // Minimize/Resume session
  const minimizeSession = useCallback(() => {
    setActiveSession(prev => prev ? { ...prev, is_minimized: true } : prev);
  }, []);

  const resumeSession = useCallback(() => {
    setActiveSession(prev => prev ? { ...prev, is_minimized: false } : prev);
  }, []);

  // Pause/Unpause timer
  const pauseTimer = useCallback(() => {
    setActiveSession(prev => prev ? { ...prev, is_paused: true } : prev);
  }, []);

  const unpauseTimer = useCallback(() => {
    setActiveSession(prev => prev ? { ...prev, is_paused: false } : prev);
  }, []);

  // Cancel session
  const cancelSession = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    setActiveSession(null);
    safeRemoveItem(ACTIVE_SESSION_KEY);
  }, []);

  // Complete and save session to Supabase
  const completeSession = useCallback(async (): Promise<boolean> => {
    if (!activeSession) {
      console.error('[WorkoutSession] Cannot complete: no active session');
      toast({
        title: 'Error',
        description: 'No hay sesión activa',
        variant: 'destructive',
      });
      return false;
    }
    
    if (!userId) {
      console.error('[WorkoutSession] Cannot complete: no user ID');
      toast({
        title: 'Error',
        description: 'Inicia sesión para guardar el entrenamiento',
        variant: 'destructive',
      });
      return false;
    }

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(userId)) {
      console.error('[WorkoutSession] Invalid userId format:', userId);
      toast({
        title: 'Error',
        description: 'ID de usuario inválido',
        variant: 'destructive',
      });
      return false;
    }

    // Validate exercises have exercise_id
    const invalidExercises = activeSession.exercises.filter(e => !e.exercise_id);
    if (invalidExercises.length > 0) {
      console.error('[WorkoutSession] Exercises missing exercise_id:', invalidExercises);
      toast({
        title: 'Error',
        description: `${invalidExercises.length} ejercicio(s) sin ID válido`,
        variant: 'destructive',
      });
      return false;
    }

    setIsSaving(true);
    
    try {
      const endedAt = new Date().toISOString();
      const completedSets = activeSession.exercises.flatMap(e => 
        e.sets.filter(s => s.completed)
      );
      
      const totalVolume = completedSets.reduce((sum, s) => sum + (s.weight * s.reps), 0);
      const totalSets = completedSets.length;
      const totalReps = completedSets.reduce((sum, s) => sum + s.reps, 0);

      console.log('[WorkoutSession] Saving session:', {
        userId,
        routineId: activeSession.routine_id,
        exercises: activeSession.exercises.length,
        completedSets: totalSets,
        totalVolume,
      });

      // For workout_sessions table, we store routine_id if it's a routine (from routines table)
      // NOT the workout_id from programs - that's tracked separately in completed_sessions
      // Check if it's a routine (not a program workout)
      let validRoutineId: string | null = null;
      if (activeSession.routine_id && !activeSession.program_id) {
        // Only check routines table if this is NOT from a program
        const { data: routineExists } = await db
          .from('routines')
          .select('id')
          .eq('id', activeSession.routine_id)
          .single();
        
        if (routineExists) {
          validRoutineId = activeSession.routine_id;
        } else {
          console.warn('[WorkoutSession] Routine not found in DB, saving without routine_id');
        }
      }

      // Insert workout session (using db for new tables not yet in types)
      const { data: sessionData, error: sessionError } = await db
        .from('workout_sessions')
        .insert({
          user_id: userId,
          routine_id: validRoutineId,
          routine_name: activeSession.routine_name,
          started_at: activeSession.started_at,
          ended_at: endedAt,
          duration_seconds: activeSession.elapsed_seconds,
          total_volume_kg: totalVolume,
          total_sets: totalSets,
          total_reps: totalReps,
        })
        .select()
        .single();

      if (sessionError) {
        console.error('[WorkoutSession] Session insert error:', sessionError);
        throw sessionError;
      }

      console.log('[WorkoutSession] Session created:', sessionData.id);

      // Insert exercises with their sets
      for (const exercise of activeSession.exercises) {
        const completedExerciseSets = exercise.sets.filter(s => s.completed);
        if (completedExerciseSets.length === 0) continue;

        // Validate exercise_id exists
        if (!exercise.exercise_id) {
          console.error('[WorkoutSession] Skipping exercise without exercise_id:', exercise);
          continue;
        }

        const { data: exerciseData, error: exerciseError } = await db
          .from('workout_session_exercises')
          .insert({
            session_id: sessionData.id,
            user_id: userId,
            exercise_id: exercise.exercise_id,
            exercise_name: exercise.exercise_name,
            position: exercise.position,
          })
          .select()
          .single();

        if (exerciseError) {
          console.error('[WorkoutSession] Exercise insert error:', exerciseError);
          throw exerciseError;
        }

        // Insert sets
        const setsToInsert = completedExerciseSets.map(s => ({
          session_exercise_id: exerciseData.id,
          user_id: userId,
          set_index: s.set_index,
          weight: s.weight,
          reps: s.reps,
          completed: s.completed,
          notes: s.notes,
        }));

        const { error: setsError } = await db
          .from('workout_session_sets')
          .insert(setsToInsert);

        if (setsError) {
          console.error('[WorkoutSession] Sets insert error:', setsError);
          throw setsError;
        }

        // Update PRs for this exercise
        await updateExercisePR(exercise.exercise_id, exercise.exercise_name, completedExerciseSets);
      }

      // Update user stats
      await updateUserStats(totalVolume, totalSets, totalReps);

      // CRITICAL: Also sync to completed_sessions table for workout cycling
      // For program workouts, use routine_id (which is actually the workout ID from programs)
      // For standalone routines, use routine_id
      // For free sessions, use sessionData.id
      const workoutIdForTracking = activeSession.routine_id || sessionData.id;
      
      console.log('[WorkoutSession] Building completedSessionData:', {
        sessionId: sessionData.id,
        routineId: activeSession.routine_id,
        programId: activeSession.program_id,
        workoutIdForTracking,
      });
      
      const completedSessionData = {
        id: sessionData.id, // Use the ID from workout_sessions
        workoutId: workoutIdForTracking,
        programId: activeSession.program_id,
        startedAt: activeSession.started_at,
        completedAt: endedAt,
        exercises: activeSession.exercises.map(ex => ({
          exerciseId: ex.exercise_id,
          sets: ex.sets.filter(s => s.completed).map((s, idx) => ({
            setNumber: idx + 1,
            weight: s.weight,
            reps: s.reps,
            completed: s.completed,
          })),
        })),
      };
      
      // Call the callback to update AppContext state (which handles sync to DB)
      // CRITICAL: We must await this to ensure DB sync completes before navigation
      if (onSessionComplete) {
        console.log('[WorkoutSession] Calling onSessionComplete callback with ID:', sessionData.id, 'workoutId:', workoutIdForTracking);
        await onSessionComplete(completedSessionData);
        console.log('[WorkoutSession] onSessionComplete callback completed');
      } else {
        console.warn('[WorkoutSession] No onSessionComplete callback provided!');
      }

      // Clear active session
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      setActiveSession(null);
      safeRemoveItem(ACTIVE_SESSION_KEY);

      console.log('[WorkoutSession] Session completed successfully');

      toast({
        title: '¡Entrenamiento completado!',
        description: `${totalSets} series, ${Math.round(totalVolume)} kg de volumen`,
      });

      return true;
    } catch (error) {
      console.error('[WorkoutSession] Error completing session:', error);
      toast({
        title: 'Error',
        description: 'No se pudo guardar el entrenamiento',
        variant: 'destructive',
      });
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [activeSession, userId, toast, onSessionComplete]);

  // Update exercise PR
  const updateExercisePR = async (
    exerciseId: string,
    exerciseName: string,
    sets: ActiveSessionSet[]
  ) => {
    if (!userId) return;

    const maxWeight = Math.max(...sets.map(s => s.weight));
    const maxReps = Math.max(...sets.map(s => s.reps));
    const maxVolume = Math.max(...sets.map(s => s.weight * s.reps));

    try {
      // Get current PR
      const { data: currentPR } = await supabase
        .from('exercise_prs')
        .select('*')
        .eq('user_id', userId)
        .eq('exercise_id', exerciseId)
        .single();

      const isNewPR = 
        !currentPR ||
        maxWeight > (currentPR.best_weight || 0) ||
        maxVolume > (currentPR.best_volume || 0);

      if (isNewPR) {
        const { error } = await supabase
          .from('exercise_prs')
          .upsert({
            user_id: userId,
            exercise_id: exerciseId,
            exercise_name: exerciseName,
            best_weight: Math.max(maxWeight, currentPR?.best_weight || 0),
            best_reps: Math.max(maxReps, currentPR?.best_reps || 0),
            best_volume: Math.max(maxVolume, currentPR?.best_volume || 0),
            achieved_at: new Date().toISOString(),
          }, {
            onConflict: 'user_id,exercise_id',
          });

        if (error) console.error('Error updating PR:', error);
      }
    } catch (error) {
      console.error('Error checking/updating PR:', error);
    }
  };

  // Update user stats after completing session
  const updateUserStats = async (volume: number, sets: number, reps: number) => {
    if (!userId) return;

    try {
      // Get or create user stats
      const { data: existingStats } = await supabase
        .from('user_stats')
        .select('*')
        .eq('user_id', userId)
        .single();

      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];
      
      // Calculate streak
      let newStreak = 1;
      if (existingStats?.last_workout_date) {
        const lastDate = new Date(existingStats.last_workout_date);
        const diffDays = Math.floor((today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
        
        if (diffDays === 0) {
          newStreak = existingStats.current_streak; // Same day
        } else if (diffDays === 1) {
          newStreak = (existingStats.current_streak || 0) + 1; // Consecutive day
        }
      }

      // Get weekly volume
      const weekAgo = new Date(today);
      weekAgo.setDate(weekAgo.getDate() - 7);
      
      const { data: weeklyData } = await supabase
        .from('workout_sessions')
        .select('total_volume_kg')
        .eq('user_id', userId)
        .gte('started_at', weekAgo.toISOString());

      const weeklyVolume = (weeklyData || []).reduce((sum, s) => sum + (s.total_volume_kg || 0), 0) + volume;
      const weeklyWorkouts = (weeklyData?.length || 0) + 1;

      // Get monthly workouts
      const monthAgo = new Date(today);
      monthAgo.setDate(monthAgo.getDate() - 30);
      
      const { data: monthlyData } = await supabase
        .from('workout_sessions')
        .select('id')
        .eq('user_id', userId)
        .gte('started_at', monthAgo.toISOString());

      const monthlyWorkouts = (monthlyData?.length || 0) + 1;

      // Get PR count
      const { count: prCount } = await supabase
        .from('exercise_prs')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      const newStats = {
        user_id: userId,
        total_workouts: (existingStats?.total_workouts || 0) + 1,
        total_volume_kg: (existingStats?.total_volume_kg || 0) + volume,
        total_sets: (existingStats?.total_sets || 0) + sets,
        total_reps: (existingStats?.total_reps || 0) + reps,
        current_streak: newStreak,
        longest_streak: Math.max(newStreak, existingStats?.longest_streak || 0),
        last_workout_date: todayStr,
        weekly_volume_kg: weeklyVolume,
        weekly_workouts: weeklyWorkouts,
        monthly_workouts: monthlyWorkouts,
        pr_count: prCount || 0,
      };

      const { error } = await supabase
        .from('user_stats')
        .upsert(newStats, { onConflict: 'user_id' });

      if (error) console.error('Error updating user stats:', error);

      // Update achievements
      await updateAchievements(newStats);
    } catch (error) {
      console.error('Error updating user stats:', error);
    }
  };

  // Update achievements based on new stats
  const updateAchievements = async (stats: any) => {
    if (!userId) return;

    try {
      // Get all active achievements
      const { data: achievements } = await supabase
        .from('achievements')
        .select('*')
        .eq('active', true);

      if (!achievements) return;

      // Get user's current achievements
      const { data: userAchievements } = await supabase
        .from('user_achievements')
        .select('*')
        .eq('user_id', userId);

      const userAchievementsMap = new Map(
        (userAchievements || []).map(ua => [ua.achievement_id, ua])
      );

      // Check each achievement
      for (const achievement of achievements) {
        let progress = 0;
        
        switch (achievement.requirement_type) {
          case 'total_workouts':
            progress = stats.total_workouts;
            break;
          case 'total_volume':
            progress = stats.total_volume_kg;
            break;
          case 'weekly_volume':
            progress = stats.weekly_volume_kg;
            break;
          case 'streak_days':
            progress = stats.current_streak;
            break;
          case 'monthly_workouts':
            progress = stats.monthly_workouts;
            break;
          case 'pr_count':
            progress = stats.pr_count;
            break;
        }

        const unlocked = progress >= achievement.requirement_value;
        const existing = userAchievementsMap.get(achievement.id);

        if (existing) {
          // Update if progress changed and not already unlocked
          if (progress !== existing.progress || (unlocked && !existing.unlocked)) {
            await supabase
              .from('user_achievements')
              .update({
                progress,
                unlocked,
                unlocked_at: unlocked && !existing.unlocked ? new Date().toISOString() : existing.unlocked_at,
              })
              .eq('id', existing.id);
          }
        } else {
          // Create new user achievement
          await supabase
            .from('user_achievements')
            .insert({
              user_id: userId,
              achievement_id: achievement.id,
              progress,
              unlocked,
              unlocked_at: unlocked ? new Date().toISOString() : null,
            });
        }
      }
    } catch (error) {
      console.error('Error updating achievements:', error);
    }
  };

  // Format elapsed time
  const formatElapsedTime = useCallback(() => {
    if (!activeSession) return '0:00';
    
    const hours = Math.floor(activeSession.elapsed_seconds / 3600);
    const minutes = Math.floor((activeSession.elapsed_seconds % 3600) / 60);
    const seconds = activeSession.elapsed_seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }, [activeSession?.elapsed_seconds]);

  // Get session stats
  const getSessionStats = useCallback(() => {
    if (!activeSession) return { completedSets: 0, totalSets: 0, volume: 0 };

    let completedSets = 0;
    let totalSets = 0;
    let volume = 0;

    activeSession.exercises.forEach(e => {
      e.sets.forEach(s => {
        totalSets++;
        if (s.completed) {
          completedSets++;
          volume += s.weight * s.reps;
        }
      });
    });

    return { completedSets, totalSets, volume };
  }, [activeSession]);

  return {
    activeSession,
    isSaving,
    hasActiveSession: activeSession !== null,
    isMinimized: activeSession?.is_minimized ?? false,
    
    // Session lifecycle
    startSession,
    startQuickSession,
    cancelSession,
    completeSession,
    minimizeSession,
    resumeSession,
    pauseTimer,
    unpauseTimer,
    
    // Exercise management
    addExerciseToSession,
    removeExerciseFromSession,
    replaceExerciseInSession,
    reorderSessionExercises,
    
    // Set management
    updateSet,
    addSet,
    removeSet,
    duplicateSet,
    
    // Rest timer
    startRestTimer,
    stopRestTimer,
    
    // Utilities
    formatElapsedTime,
    getSessionStats,
  };
};
