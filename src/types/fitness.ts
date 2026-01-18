// User types
export interface UserProfile {
  id: string;
  email: string;
  name: string;
  age: number;
  weight: number;
  height: number;
  experience: 'beginner' | 'intermediate' | 'advanced';
  goal: 'lose_weight' | 'build_muscle' | 'maintain' | 'improve_health' | 'build_strength' | 'improve_endurance';
  subscription: 'free' | 'premium';
  subscriptionStartDate?: string;
  createdAt: string;
  avatarUrl?: string;
  // Extended onboarding fields
  trainingDays?: number;
  focusAreas?: string[];
  lifestyle?: {
    sleep: string;
    nutrition: string;
    stress: string;
  };
}

// Exercise types
export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: string;
  isCustom?: boolean;
}

export type MuscleGroup = 
  | 'chest' 
  | 'back' 
  | 'shoulders' 
  | 'biceps' 
  | 'triceps' 
  | 'legs' 
  | 'core' 
  | 'cardio'
  | 'full_body';

// Workout types
export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  sets: number;
  reps: string;
  weight: number;
  notes?: string;
}

export interface Workout {
  id: string;
  name: string;
  exercises: WorkoutExercise[];
}

export interface Program {
  id: string;
  name: string;
  description: string;
  workouts: Workout[];
  isActive: boolean;
  createdAt: string;
}

// Session types
export interface SetLog {
  id: string;
  setNumber: number;
  weight: number;
  reps: number;
  completed: boolean;
}

export interface ExerciseLog {
  id: string;
  exerciseId: string;
  sets: SetLog[];
}

export interface WorkoutSession {
  id: string;
  workoutId: string;
  programId?: string;
  startedAt: string;
  completedAt?: string;
  exercises: ExerciseLog[];
}

// Nutrition types
export interface Food {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  servingSize: string;
  category: FoodCategory;
  isCustom?: boolean;
}

export type FoodCategory = 
  | 'protein' 
  | 'carbs' 
  | 'vegetables' 
  | 'fruits' 
  | 'dairy' 
  | 'snacks' 
  | 'beverages'
  | 'custom';

export interface MealEntry {
  id: string;
  foodId: string;
  quantity: number;
  mealType: MealType;
  date: string;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface NutritionTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

// Navigation types
export type TabId = 'home' | 'programs' | 'start' | 'nutrition' | 'profile';

export type View = 
  | 'auth'
  | 'onboarding'
  | 'dashboard'
  | 'programs'
  | 'program-detail'
  | 'workout-editor'
  | 'exercise-selector'
  | 'active-session'
  | 'progress'
  | 'exercise-stats'
  | 'nutrition'
  | 'food-log'
  | 'meal-history'
  | 'profile'
  | 'profile-personal'
  | 'profile-goals'
  | 'profile-subscription'
  | 'ranking'
  | 'body-scan'
  | 'ai-coach'
  | 'settings'
  | 'help'
  | 'legal'
  | 'reset-password'
  | 'routines'
  | 'routine-editor'
  | 'new-active-session'
  | 'workout-summary';
