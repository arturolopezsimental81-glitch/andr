/**
 * Routines Hook
 * 
 * Manages routines CRUD operations with Supabase persistence
 */

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Routine, RoutineExercise } from '@/types/routines';
import { useToast } from '@/hooks/use-toast';

// Type assertion for new tables not yet in generated types
const db = supabase as any;
export const useRoutines = (userId: string | null) => {
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  // Load routines from Supabase - returns the loaded routines for immediate use
  const loadRoutines = useCallback(async (): Promise<Routine[]> => {
    if (!userId) {
      setRoutines([]);
      setLoading(false);
      return [];
    }

    try {
      setLoading(true);
      
      // Load routines with their exercises (using db for new tables)
      const { data: routinesData, error: routinesError } = await db
        .from('routines')
        .select('*')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false });

      if (routinesError) throw routinesError;

      // Load exercises for all routines
      const routineIds = routinesData?.map(r => r.id) || [];
      let exercisesData: RoutineExercise[] = [];
      
      if (routineIds.length > 0) {
        const { data, error: exercisesError } = await db
          .from('routine_exercises')
          .select('*')
          .in('routine_id', routineIds)
          .order('position', { ascending: true });

        if (exercisesError) throw exercisesError;
        exercisesData = (data || []) as RoutineExercise[];
      }

      // Combine routines with their exercises
      const routinesWithExercises: Routine[] = (routinesData || []).map(routine => ({
        ...routine,
        target_mode: routine.target_mode as 'latest' | 'routine' | 'custom',
        exercises: exercisesData.filter(e => e.routine_id === routine.id),
      }));

      setRoutines(routinesWithExercises);
      return routinesWithExercises;
    } catch (error) {
      console.error('Error loading routines:', error);
      toast({
        title: 'Error',
        description: 'No se pudieron cargar las rutinas',
        variant: 'destructive',
      });
      return [];
    } finally {
      setLoading(false);
    }
  }, [userId, toast]);

  useEffect(() => {
    loadRoutines();
  }, [loadRoutines]);

  // Create new routine
  const createRoutine = useCallback(async (name: string, notes?: string): Promise<Routine | null> => {
    if (!userId) return null;

    try {
      const { data, error } = await db
        .from('routines')
        .insert({
          user_id: userId,
          name,
          notes,
          target_mode: 'latest',
        })
        .select()
        .single();

      if (error) throw error;

      const newRoutine: Routine = {
        ...data,
        target_mode: data.target_mode as 'latest' | 'routine' | 'custom',
        exercises: [],
      };

      setRoutines(prev => [newRoutine, ...prev]);
      
      toast({
        title: 'Rutina creada',
        description: `"${name}" ha sido creada`,
      });

      return newRoutine;
    } catch (error) {
      console.error('Error creating routine:', error);
      toast({
        title: 'Error',
        description: 'No se pudo crear la rutina',
        variant: 'destructive',
      });
      return null;
    }
  }, [userId, toast]);

  // Update routine
  const updateRoutine = useCallback(async (
    routineId: string,
    updates: Partial<Pick<Routine, 'name' | 'notes' | 'target_mode'>>
  ): Promise<boolean> => {
    try {
      const { error } = await db
        .from('routines')
        .update(updates)
        .eq('id', routineId);

      if (error) throw error;

      setRoutines(prev => prev.map(r => 
        r.id === routineId ? { ...r, ...updates } : r
      ));

      return true;
    } catch (error) {
      console.error('Error updating routine:', error);
      toast({
        title: 'Error',
        description: 'No se pudo actualizar la rutina',
        variant: 'destructive',
      });
      return false;
    }
  }, [toast]);

  // Delete routine
  const deleteRoutine = useCallback(async (routineId: string): Promise<boolean> => {
    try {
      const { error } = await db
        .from('routines')
        .delete()
        .eq('id', routineId);

      if (error) throw error;

      setRoutines(prev => prev.filter(r => r.id !== routineId));
      
      toast({
        title: 'Rutina eliminada',
      });

      return true;
    } catch (error) {
      console.error('Error deleting routine:', error);
      toast({
        title: 'Error',
        description: 'No se pudo eliminar la rutina',
        variant: 'destructive',
      });
      return false;
    }
  }, [toast]);

  // Add exercise to routine
  const addExerciseToRoutine = useCallback(async (
    routineId: string,
    exerciseId: string,
    exerciseName: string,
    defaults?: { sets?: number; reps?: string; weight?: number }
  ): Promise<RoutineExercise | null> => {
    if (!userId) return null;

    try {
      // Get current max position
      const routine = routines.find(r => r.id === routineId);
      const maxPosition = routine?.exercises?.reduce((max, e) => Math.max(max, e.position), -1) ?? -1;

      const { data, error } = await db
        .from('routine_exercises')
        .insert({
          routine_id: routineId,
          user_id: userId,
          exercise_id: exerciseId,
          position: maxPosition + 1,
          default_sets: defaults?.sets ?? 3,
          default_reps: defaults?.reps ?? '10-12',
          default_weight: defaults?.weight ?? 0,
        })
        .select()
        .single();

      if (error) throw error;

      const newExercise: RoutineExercise = {
        ...data,
        exercise_name: exerciseName,
      };

      setRoutines(prev => prev.map(r => 
        r.id === routineId 
          ? { ...r, exercises: [...(r.exercises || []), newExercise] }
          : r
      ));

      return newExercise;
    } catch (error) {
      console.error('Error adding exercise:', error);
      toast({
        title: 'Error',
        description: 'No se pudo agregar el ejercicio',
        variant: 'destructive',
      });
      return null;
    }
  }, [userId, routines, toast]);

  // Remove exercise from routine
  const removeExerciseFromRoutine = useCallback(async (
    routineId: string,
    exerciseRowId: string
  ): Promise<boolean> => {
    try {
      const { error } = await db
        .from('routine_exercises')
        .delete()
        .eq('id', exerciseRowId);

      if (error) throw error;

      setRoutines(prev => prev.map(r => 
        r.id === routineId 
          ? { ...r, exercises: r.exercises?.filter(e => e.id !== exerciseRowId) }
          : r
      ));

      return true;
    } catch (error) {
      console.error('Error removing exercise:', error);
      return false;
    }
  }, []);

  // Reorder exercises in routine
  const reorderExercises = useCallback(async (
    routineId: string,
    exerciseIds: string[]
  ): Promise<boolean> => {
    try {
      // Update positions in parallel
      const updates = exerciseIds.map((id, index) => 
        db
          .from('routine_exercises')
          .update({ position: index })
          .eq('id', id)
      );

      await Promise.all(updates);

      setRoutines(prev => prev.map(r => {
        if (r.id !== routineId) return r;
        
        const reorderedExercises = exerciseIds
          .map((id, index) => {
            const exercise = r.exercises?.find(e => e.id === id);
            return exercise ? { ...exercise, position: index } : null;
          })
          .filter(Boolean) as RoutineExercise[];

        return { ...r, exercises: reorderedExercises };
      }));

      return true;
    } catch (error) {
      console.error('Error reordering exercises:', error);
      return false;
    }
  }, []);

  return {
    routines,
    loading,
    loadRoutines,
    createRoutine,
    updateRoutine,
    deleteRoutine,
    addExerciseToRoutine,
    removeExerciseFromRoutine,
    reorderExercises,
  };
};
