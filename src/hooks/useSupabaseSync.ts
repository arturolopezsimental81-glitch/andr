import { supabase } from '@/integrations/supabase/client';
import { Program, Workout, WorkoutExercise, Exercise, MealEntry, NutritionTargets, Food } from '@/types/fitness';
import { toast } from 'sonner';

// ============= TYPES FOR COMPLETED SESSIONS =============

interface CompletedSession {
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

// ============= LOAD FROM SUPABASE =============

export const loadProgramsFromSupabase = async (userId: string): Promise<Program[]> => {
  try {
    // Fetch programs
    const { data: programsData, error: programsError } = await supabase
      .from('programs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (programsError) {
      console.error('Error loading programs:', programsError);
      return [];
    }

    if (!programsData || programsData.length === 0) {
      return [];
    }

    // Fetch all workouts for these programs
    const programIds = programsData.map(p => p.id);
    const { data: workoutsData, error: workoutsError } = await supabase
      .from('workouts')
      .select('*')
      .in('program_id', programIds)
      .order('sort_order', { ascending: true });

    if (workoutsError) {
      console.error('Error loading workouts:', workoutsError);
    }

    // Fetch all exercises for these workouts
    const workoutIds = workoutsData?.map(w => w.id) || [];
    let exercisesData: any[] = [];
    
    if (workoutIds.length > 0) {
      const { data, error: exercisesError } = await supabase
        .from('workout_exercises')
        .select('*')
        .in('workout_id', workoutIds)
        .order('sort_order', { ascending: true });

      if (exercisesError) {
        console.error('Error loading workout exercises:', exercisesError);
      }
      exercisesData = data || [];
    }

    // Build the programs structure
    const programs: Program[] = programsData.map(program => {
      const programWorkouts = (workoutsData || [])
        .filter(w => w.program_id === program.id)
        .map(workout => {
          const workoutExercises: WorkoutExercise[] = exercisesData
            .filter(e => e.workout_id === workout.id)
            .map(ex => ({
              id: ex.id,
              exerciseId: ex.exercise_id,
              sets: ex.sets || 3,
              reps: ex.reps || '10-12',
              weight: Number(ex.weight) || 0,
              notes: ex.notes || undefined,
            }));

          return {
            id: workout.id,
            name: workout.name,
            exercises: workoutExercises,
          };
        });

      return {
        id: program.id,
        name: program.name,
        description: program.description || '',
        workouts: programWorkouts,
        isActive: program.is_active || false,
        createdAt: program.created_at,
      };
    });

    return programs;
  } catch (err) {
    console.error('Error in loadProgramsFromSupabase:', err);
    return [];
  }
};

export const loadCustomExercisesFromSupabase = async (userId: string): Promise<Exercise[]> => {
  try {
    const { data, error } = await supabase
      .from('custom_exercises')
      .select('*')
      .eq('user_id', userId);

    if (error) {
      console.error('Error loading custom exercises:', error);
      return [];
    }

    return (data || []).map(ex => ({
      id: ex.id,
      name: ex.name,
      muscleGroup: ex.muscle_group,
      equipment: ex.equipment || 'Ninguno',
      isCustom: true,
    }));
  } catch (err) {
    console.error('Error in loadCustomExercisesFromSupabase:', err);
    return [];
  }
};

export const loadMealEntriesFromSupabase = async (userId: string): Promise<MealEntry[]> => {
  try {
    const { data, error } = await supabase
      .from('meal_entries')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading meal entries:', error);
      return [];
    }

    return (data || []).map(entry => ({
      id: entry.id,
      foodId: entry.food_id,
      quantity: entry.quantity || 1,
      mealType: entry.meal_type,
      date: entry.date,
    }));
  } catch (err) {
    console.error('Error in loadMealEntriesFromSupabase:', err);
    return [];
  }
};

export const loadNutritionTargetsFromSupabase = async (userId: string): Promise<NutritionTargets | null> => {
  try {
    const { data, error } = await supabase
      .from('nutrition_targets')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No row found - user hasn't set targets yet
        return null;
      }
      console.error('Error loading nutrition targets:', error);
      return null;
    }

    return {
      calories: data.calories || 2200,
      protein: data.protein || 150,
      carbs: data.carbs || 250,
      fat: data.fat || 70,
    };
  } catch (err) {
    console.error('Error in loadNutritionTargetsFromSupabase:', err);
    return null;
  }
};

export const loadCustomFoodsFromSupabase = async (userId: string): Promise<Food[]> => {
  try {
    const { data, error } = await supabase
      .from('custom_foods')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading custom foods:', error);
      return [];
    }

    return (data || []).map(food => ({
      id: food.id,
      name: food.name,
      calories: Number(food.calories),
      protein: Number(food.protein),
      carbs: Number(food.carbs),
      fat: Number(food.fat),
      servingSize: food.serving_size,
      category: food.category || 'custom',
      isCustom: true,
    }));
  } catch (err) {
    console.error('Error in loadCustomFoodsFromSupabase:', err);
    return [];
  }
};

export const loadCompletedSessionsFromSupabase = async (userId: string): Promise<CompletedSession[]> => {
  try {
    const { data, error } = await supabase
      .from('completed_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false });

    if (error) {
      console.error('Error loading completed sessions:', error);
      return [];
    }

    return (data || []).map(session => ({
      id: session.id,
      workoutId: session.workout_id,
      programId: session.program_id || undefined,
      startedAt: session.started_at,
      completedAt: session.completed_at,
      exercises: (session.exercises as any[]) || [],
    }));
  } catch (err) {
    console.error('Error in loadCompletedSessionsFromSupabase:', err);
    return [];
  }
};

// ============= SYNC PROGRAMS =============

export const syncCreateProgram = async (program: Program, userId: string): Promise<string | null> => {
  try {
    const { data, error } = await supabase
      .from('programs')
      .insert({
        id: program.id,
        user_id: userId,
        name: program.name,
        description: program.description,
        is_active: program.isActive,
        created_at: program.createdAt,
      })
      .select('id')
      .single();

    if (error) {
      console.error('Error creating program in Supabase:', { code: error.code, message: error.message, details: error.details });
      const reason = error.code === '22P02' ? 'ID inválido' : error.code === '42501' ? 'Sin permisos' : '';
      toast.error(`No se pudo guardar el programa${reason ? `: ${reason}` : ''}`);
      return null;
    }

    // Create workouts if any
    if (program.workouts.length > 0) {
      for (let i = 0; i < program.workouts.length; i++) {
        const workout = program.workouts[i];
        await syncCreateWorkout(program.id, workout, i);
      }
    }

    return data?.id || null;
  } catch (err) {
    console.error('Error in syncCreateProgram:', err);
    toast.error('Error al crear programa');
    return null;
  }
};

export const syncUpdateProgram = async (programId: string, updates: Partial<Program>): Promise<boolean> => {
  try {
    const dbUpdates: any = {};
    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.description !== undefined) dbUpdates.description = updates.description;
    if (updates.isActive !== undefined) dbUpdates.is_active = updates.isActive;
    dbUpdates.updated_at = new Date().toISOString();

    const { error } = await supabase
      .from('programs')
      .update(dbUpdates)
      .eq('id', programId);

    if (error) {
      console.error('Error updating program in Supabase:', error);
      toast.error('No se pudo actualizar el programa');
      return false;
    }

    return true;
  } catch (err) {
    console.error('Error in syncUpdateProgram:', err);
    toast.error('Error al actualizar programa');
    return false;
  }
};

export const syncDeleteProgram = async (programId: string): Promise<boolean> => {
  try {
    // First delete workout exercises
    const { data: workouts } = await supabase
      .from('workouts')
      .select('id')
      .eq('program_id', programId);

    if (workouts && workouts.length > 0) {
      const workoutIds = workouts.map(w => w.id);
      await supabase
        .from('workout_exercises')
        .delete()
        .in('workout_id', workoutIds);
    }

    // Delete workouts
    await supabase
      .from('workouts')
      .delete()
      .eq('program_id', programId);

    // Delete program
    const { error } = await supabase
      .from('programs')
      .delete()
      .eq('id', programId);

    if (error) {
      console.error('Error deleting program in Supabase:', error);
      toast.error('No se pudo eliminar el programa');
      return false;
    }

    return true;
  } catch (err) {
    console.error('Error in syncDeleteProgram:', err);
    toast.error('Error al eliminar programa');
    return false;
  }
};

export const syncSetActiveProgram = async (programId: string, userId: string): Promise<boolean> => {
  try {
    // First, set all programs to inactive
    await supabase
      .from('programs')
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq('user_id', userId);

    // Then set the selected one as active
    const { error } = await supabase
      .from('programs')
      .update({ is_active: true, updated_at: new Date().toISOString() })
      .eq('id', programId);

    if (error) {
      console.error('Error setting active program in Supabase:', error);
      return false;
    }

    return true;
  } catch (err) {
    console.error('Error in syncSetActiveProgram:', err);
    return false;
  }
};

// ============= SYNC WORKOUTS =============

export const syncCreateWorkout = async (programId: string, workout: Workout, sortOrder: number): Promise<string | null> => {
  try {
    const { data, error } = await supabase
      .from('workouts')
      .insert({
        id: workout.id,
        program_id: programId,
        name: workout.name,
        sort_order: sortOrder,
      })
      .select('id')
      .single();

    if (error) {
      console.error('Error creating workout in Supabase:', error);
      return null;
    }

    // Create exercises if any
    if (workout.exercises.length > 0) {
      for (let i = 0; i < workout.exercises.length; i++) {
        const exercise = workout.exercises[i];
        await syncAddExerciseToWorkout(workout.id, exercise, i);
      }
    }

    return data?.id || null;
  } catch (err) {
    console.error('Error in syncCreateWorkout:', err);
    return null;
  }
};

export const syncUpdateWorkout = async (workoutId: string, updates: Partial<Workout>): Promise<boolean> => {
  try {
    const dbUpdates: any = {};
    if (updates.name !== undefined) dbUpdates.name = updates.name;

    const { error } = await supabase
      .from('workouts')
      .update(dbUpdates)
      .eq('id', workoutId);

    if (error) {
      console.error('Error updating workout in Supabase:', error);
      return false;
    }

    return true;
  } catch (err) {
    console.error('Error in syncUpdateWorkout:', err);
    return false;
  }
};

export const syncDeleteWorkout = async (workoutId: string): Promise<boolean> => {
  try {
    // First delete workout exercises
    await supabase
      .from('workout_exercises')
      .delete()
      .eq('workout_id', workoutId);

    // Delete workout
    const { error } = await supabase
      .from('workouts')
      .delete()
      .eq('id', workoutId);

    if (error) {
      console.error('Error deleting workout in Supabase:', error);
      return false;
    }

    return true;
  } catch (err) {
    console.error('Error in syncDeleteWorkout:', err);
    return false;
  }
};

// ============= SYNC WORKOUT EXERCISES =============

export const syncAddExerciseToWorkout = async (workoutId: string, exercise: WorkoutExercise, sortOrder: number): Promise<string | null> => {
  try {
    const { data, error } = await supabase
      .from('workout_exercises')
      .insert({
        id: exercise.id,
        workout_id: workoutId,
        exercise_id: exercise.exerciseId,
        sets: exercise.sets,
        reps: exercise.reps,
        weight: exercise.weight,
        notes: exercise.notes || null,
        sort_order: sortOrder,
      })
      .select('id')
      .single();

    if (error) {
      console.error('Error adding exercise to workout in Supabase:', error);
      return null;
    }

    return data?.id || null;
  } catch (err) {
    console.error('Error in syncAddExerciseToWorkout:', err);
    return null;
  }
};

export const syncUpdateWorkoutExercise = async (exerciseId: string, updates: Partial<WorkoutExercise>): Promise<boolean> => {
  try {
    const dbUpdates: any = {};
    if (updates.sets !== undefined) dbUpdates.sets = updates.sets;
    if (updates.reps !== undefined) dbUpdates.reps = updates.reps;
    if (updates.weight !== undefined) dbUpdates.weight = updates.weight;
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes;

    const { error } = await supabase
      .from('workout_exercises')
      .update(dbUpdates)
      .eq('id', exerciseId);

    if (error) {
      console.error('Error updating workout exercise in Supabase:', error);
      return false;
    }

    return true;
  } catch (err) {
    console.error('Error in syncUpdateWorkoutExercise:', err);
    return false;
  }
};

export const syncRemoveExerciseFromWorkout = async (exerciseId: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('workout_exercises')
      .delete()
      .eq('id', exerciseId);

    if (error) {
      console.error('Error removing exercise from workout in Supabase:', error);
      return false;
    }

    return true;
  } catch (err) {
    console.error('Error in syncRemoveExerciseFromWorkout:', err);
    return false;
  }
};

// ============= SYNC CUSTOM EXERCISES =============

export const syncAddCustomExercise = async (exercise: Exercise, userId: string): Promise<string | null> => {
  try {
    const { data, error } = await supabase
      .from('custom_exercises')
      .insert({
        id: exercise.id,
        user_id: userId,
        name: exercise.name,
        muscle_group: exercise.muscleGroup,
        equipment: exercise.equipment || 'Ninguno',
      })
      .select('id')
      .single();

    if (error) {
      console.error('Error adding custom exercise in Supabase:', { code: error.code, message: error.message, details: error.details });
      const reason = error.code === '22P02' ? 'ID inválido' : error.code === '42501' ? 'Sin permisos' : '';
      toast.error(`No se pudo guardar el ejercicio${reason ? `: ${reason}` : ''}`);
      return null;
    }

    return data?.id || null;
  } catch (err) {
    console.error('Error in syncAddCustomExercise:', err);
    toast.error('Error al guardar ejercicio');
    return null;
  }
};

export const syncDeleteCustomExercise = async (exerciseId: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('custom_exercises')
      .delete()
      .eq('id', exerciseId);

    if (error) {
      console.error('Error deleting custom exercise in Supabase:', error);
      return false;
    }

    return true;
  } catch (err) {
    console.error('Error in syncDeleteCustomExercise:', err);
    return false;
  }
};

// ============= SYNC MEAL ENTRIES =============

export const syncCreateMealEntry = async (entry: MealEntry, userId: string): Promise<string | null> => {
  try {
    const { data, error } = await supabase
      .from('meal_entries')
      .insert({
        id: entry.id,
        user_id: userId,
        food_id: entry.foodId,
        quantity: entry.quantity,
        meal_type: entry.mealType,
        date: entry.date,
      })
      .select('id')
      .single();

    if (error) {
      console.error('Error creating meal entry in Supabase:', { code: error.code, message: error.message, details: error.details });
      const reason = error.code === '22P02' ? 'ID inválido' : error.code === '42501' ? 'Sin permisos' : '';
      toast.error(`No se pudo guardar la comida${reason ? `: ${reason}` : ''}`);
      return null;
    }

    return data?.id || null;
  } catch (err) {
    console.error('Error in syncCreateMealEntry:', err);
    toast.error('Error al registrar comida');
    return null;
  }
};

export const syncDeleteMealEntry = async (entryId: string, userId: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('meal_entries')
      .delete()
      .eq('id', entryId)
      .eq('user_id', userId);

    if (error) {
      console.error('Error deleting meal entry in Supabase:', error);
      toast.error('No se pudo eliminar la comida');
      return false;
    }

    return true;
  } catch (err) {
    console.error('Error in syncDeleteMealEntry:', err);
    toast.error('Error al eliminar comida');
    return false;
  }
};

// ============= SYNC NUTRITION TARGETS =============

export const syncUpsertNutritionTargets = async (targets: NutritionTargets, userId: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('nutrition_targets')
      .upsert({
        user_id: userId,
        calories: targets.calories,
        protein: targets.protein,
        carbs: targets.carbs,
        fat: targets.fat,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' });

    if (error) {
      console.error('Error upserting nutrition targets in Supabase:', error);
      toast.error('No se pudieron guardar los objetivos');
      return false;
    }

    return true;
  } catch (err) {
    console.error('Error in syncUpsertNutritionTargets:', err);
    toast.error('Error al guardar objetivos');
    return false;
  }
};

// ============= SYNC CUSTOM FOODS =============

export const syncCreateCustomFood = async (food: Food, userId: string): Promise<string | null> => {
  try {
    const { data, error } = await supabase
      .from('custom_foods')
      .insert({
        id: food.id,
        user_id: userId,
        name: food.name,
        calories: food.calories,
        protein: food.protein,
        carbs: food.carbs,
        fat: food.fat,
        serving_size: food.servingSize,
        category: food.category || 'custom',
      })
      .select('id')
      .single();

    if (error) {
      console.error('Error creating custom food in Supabase:', { code: error.code, message: error.message, details: error.details });
      const reason = error.code === '22P02' ? 'ID inválido' : error.code === '42501' ? 'Sin permisos' : '';
      toast.error(`No se pudo guardar el alimento${reason ? `: ${reason}` : ''}`);
      return null;
    }

    return data?.id || null;
  } catch (err) {
    console.error('Error in syncCreateCustomFood:', err);
    toast.error('Error al guardar alimento');
    return null;
  }
};

export const syncDeleteCustomFood = async (foodId: string, userId: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('custom_foods')
      .delete()
      .eq('id', foodId)
      .eq('user_id', userId);

    if (error) {
      console.error('Error deleting custom food in Supabase:', error);
      toast.error('No se pudo eliminar el alimento');
      return false;
    }

    return true;
  } catch (err) {
    console.error('Error in syncDeleteCustomFood:', err);
    toast.error('Error al eliminar alimento');
    return false;
  }
};

// ============= SYNC COMPLETED SESSIONS =============

export const syncCreateCompletedSession = async (session: CompletedSession, userId: string): Promise<string | null> => {
  console.log('[syncCreateCompletedSession] Called with:', {
    sessionId: session.id,
    workoutId: session.workoutId,
    programId: session.programId,
    userId,
  });
  
  try {
    // First check if a session for the same workout+program already exists today
    // This prevents duplicate entries from double-tap or race conditions
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString();
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).toISOString();
    
    // Only check for duplicates if we have a valid workoutId
    if (session.workoutId) {
      const { data: existingSession, error: checkError } = await supabase
        .from('completed_sessions')
        .select('id')
        .eq('user_id', userId)
        .eq('workout_id', session.workoutId)
        .gte('completed_at', startOfDay)
        .lt('completed_at', endOfDay)
        .maybeSingle();
      
      if (checkError) {
        console.error('[syncCreateCompletedSession] Error checking for existing session:', checkError);
      }
      
      if (existingSession) {
        console.log('[syncCreateCompletedSession] Session for this workout already exists today, skipping:', existingSession.id);
        return existingSession.id;
      }
    }
    
    // Use insert instead of upsert to ensure we always create a new record
    const { data, error } = await supabase
      .from('completed_sessions')
      .insert({
        id: session.id,
        user_id: userId,
        workout_id: session.workoutId,
        program_id: session.programId || null,
        started_at: session.startedAt,
        completed_at: session.completedAt,
        exercises: session.exercises as any,
      })
      .select('id')
      .single();

    if (error) {
      console.error('[syncCreateCompletedSession] Error inserting completed session:', {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      
      // Handle duplicate key error - session already exists
      if (error.code === '23505') {
        console.log('[syncCreateCompletedSession] Session already exists (duplicate key), returning existing ID');
        return session.id;
      }
      
      // Show specific error for RLS/auth issues, otherwise generic
      if (error.code === '42501' || error.message?.includes('policy')) {
        toast.error('No tienes permisos para guardar esta sesión. Verifica tu sesión.');
      } else if (error.code === 'PGRST301') {
        console.warn('[syncCreateCompletedSession] Session sync failed - user may need to re-authenticate');
      } else {
        // Log but don't show intrusive toast for minor sync issues
        console.warn('[syncCreateCompletedSession] Session sync issue:', error.message);
      }
      return null;
    }

    console.log('[syncCreateCompletedSession] Session saved to DB successfully:', data?.id);
    return data?.id || null;
  } catch (err) {
    console.error('[syncCreateCompletedSession] Unexpected error:', err);
    // Silent fail - session is still saved locally, will sync on next login
    return null;
  }
};
