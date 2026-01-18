/**
 * Routines & Workout Sessions Types
 * 
 * Types for the new routines flow with persistent workout sessions
 */

import { MuscleGroup } from './fitness';

// ==========================================
// ROUTINES (Templates)
// ==========================================

export interface Routine {
  id: string;
  user_id: string;
  name: string;
  notes?: string;
  program_id?: string; // Track which program this workout belongs to
  target_mode: 'latest' | 'routine' | 'custom';
  created_at: string;
  updated_at: string;
  exercises?: RoutineExercise[];
}

export interface RoutineExercise {
  id: string;
  routine_id: string;
  user_id: string;
  exercise_id: string;
  position: number;
  default_sets: number;
  default_reps: string;
  default_weight: number;
  created_at: string;
  // Populated from exercise lookup
  exercise_name?: string;
  muscle_group?: MuscleGroup;
  equipment?: string;
  // Last performance data (for showing previous weights/reps)
  last_performance?: {
    weight: number;
    reps: number;
  } | null;
}

// ==========================================
// WORKOUT SESSIONS (Completed Workouts)
// ==========================================

export interface WorkoutSessionDB {
  id: string;
  user_id: string;
  routine_id?: string;
  routine_name?: string;
  started_at: string;
  ended_at?: string;
  duration_seconds?: number;
  total_volume_kg: number;
  total_sets: number;
  total_reps: number;
  created_at: string;
}

export interface WorkoutSessionExerciseDB {
  id: string;
  session_id: string;
  user_id: string;
  exercise_id: string;
  exercise_name: string;
  position: number;
  created_at: string;
}

export interface WorkoutSessionSetDB {
  id: string;
  session_exercise_id: string;
  user_id: string;
  set_index: number;
  weight: number;
  reps: number;
  completed: boolean;
  notes?: string;
  created_at: string;
}

// ==========================================
// ACTIVE SESSION (In-Memory + Storage)
// ==========================================

export interface ActiveSessionSet {
  id: string;
  set_index: number;
  weight: number;
  reps: number;
  completed: boolean;
  notes?: string;
}

export interface ActiveSessionExercise {
  id: string;
  exercise_id: string;
  exercise_name: string;
  muscle_group?: MuscleGroup;
  equipment?: string;
  position: number;
  sets: ActiveSessionSet[];
  // Last performance data (for showing previous weights/reps in UI)
  last_performance?: {
    weight: number;
    reps: number;
  } | null;
}

export interface ActiveSession {
  id: string;
  routine_id?: string;
  program_id?: string; // Track which program this workout belongs to (for cycling)
  routine_name: string;
  started_at: string;
  elapsed_seconds: number;
  exercises: ActiveSessionExercise[];
  is_minimized: boolean;
  is_paused: boolean;
  current_exercise_index: number;
  rest_timer?: {
    duration: number;
    remaining: number;
    is_active: boolean;
  };
}

// ==========================================
// ACHIEVEMENTS
// ==========================================

export interface AchievementDefinition {
  id: string;
  key: string;
  title: string;
  description?: string;
  category: string;
  icon?: string;
  points: number;
  requirement_type: string;
  requirement_value: number;
  requirement_unit?: string;
  active: boolean;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  progress: number;
  unlocked: boolean;
  unlocked_at?: string;
  updated_at: string;
  // Joined from achievements table
  achievement?: AchievementDefinition;
}

export interface ExercisePR {
  id: string;
  user_id: string;
  exercise_id: string;
  exercise_name: string;
  best_weight: number;
  best_reps: number;
  best_volume: number;
  achieved_at: string;
  updated_at: string;
}

export interface UserStats {
  id: string;
  user_id: string;
  total_workouts: number;
  total_volume_kg: number;
  total_sets: number;
  total_reps: number;
  current_streak: number;
  longest_streak: number;
  last_workout_date?: string;
  weekly_volume_kg: number;
  weekly_workouts: number;
  monthly_workouts: number;
  pr_count: number;
  nutrition_streak: number;
  updated_at: string;
}
