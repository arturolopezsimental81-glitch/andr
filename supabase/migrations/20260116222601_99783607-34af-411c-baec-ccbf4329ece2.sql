-- ============================================================
-- FitFlow RLS Policies - Complete Setup
-- ============================================================

-- Enable RLS on all tables (idempotent)
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nutrition_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_foods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.completed_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- Drop existing policies to recreate as PERMISSIVE
-- ============================================================

-- Programs policies
DROP POLICY IF EXISTS "Users can view own programs" ON public.programs;
DROP POLICY IF EXISTS "Users can insert own programs" ON public.programs;
DROP POLICY IF EXISTS "Users can update own programs" ON public.programs;
DROP POLICY IF EXISTS "Users can delete own programs" ON public.programs;

-- Workouts policies
DROP POLICY IF EXISTS "Users can view own workouts" ON public.workouts;
DROP POLICY IF EXISTS "Users can insert own workouts" ON public.workouts;
DROP POLICY IF EXISTS "Users can update own workouts" ON public.workouts;
DROP POLICY IF EXISTS "Users can delete own workouts" ON public.workouts;

-- Workout exercises policies
DROP POLICY IF EXISTS "Users can view own workout exercises" ON public.workout_exercises;
DROP POLICY IF EXISTS "Users can insert own workout exercises" ON public.workout_exercises;
DROP POLICY IF EXISTS "Users can update own workout exercises" ON public.workout_exercises;
DROP POLICY IF EXISTS "Users can delete own workout exercises" ON public.workout_exercises;

-- Meal entries policies
DROP POLICY IF EXISTS "Users can view own meals" ON public.meal_entries;
DROP POLICY IF EXISTS "Users can insert own meals" ON public.meal_entries;
DROP POLICY IF EXISTS "Users can update own meals" ON public.meal_entries;
DROP POLICY IF EXISTS "Users can delete own meals" ON public.meal_entries;

-- Nutrition targets policies
DROP POLICY IF EXISTS "Users can view own targets" ON public.nutrition_targets;
DROP POLICY IF EXISTS "Users can insert own targets" ON public.nutrition_targets;
DROP POLICY IF EXISTS "Users can update own targets" ON public.nutrition_targets;
DROP POLICY IF EXISTS "Users can delete own targets" ON public.nutrition_targets;

-- Custom foods policies
DROP POLICY IF EXISTS "Users can view own foods" ON public.custom_foods;
DROP POLICY IF EXISTS "Users can insert own foods" ON public.custom_foods;
DROP POLICY IF EXISTS "Users can update own foods" ON public.custom_foods;
DROP POLICY IF EXISTS "Users can delete own foods" ON public.custom_foods;

-- Custom exercises policies
DROP POLICY IF EXISTS "Users can view own exercises" ON public.custom_exercises;
DROP POLICY IF EXISTS "Users can insert own exercises" ON public.custom_exercises;
DROP POLICY IF EXISTS "Users can update own exercises" ON public.custom_exercises;
DROP POLICY IF EXISTS "Users can delete own exercises" ON public.custom_exercises;

-- Completed sessions policies
DROP POLICY IF EXISTS "Users can view own sessions" ON public.completed_sessions;
DROP POLICY IF EXISTS "Users can insert own sessions" ON public.completed_sessions;
DROP POLICY IF EXISTS "Users can update own sessions" ON public.completed_sessions;
DROP POLICY IF EXISTS "Users can delete own sessions" ON public.completed_sessions;

-- Profiles policies
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

-- ============================================================
-- Create PERMISSIVE policies for tables with user_id
-- ============================================================

-- PROGRAMS (has user_id)
CREATE POLICY "Users can view own programs"
ON public.programs FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own programs"
ON public.programs FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own programs"
ON public.programs FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own programs"
ON public.programs FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- MEAL ENTRIES (has user_id)
CREATE POLICY "Users can view own meals"
ON public.meal_entries FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own meals"
ON public.meal_entries FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own meals"
ON public.meal_entries FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own meals"
ON public.meal_entries FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- NUTRITION TARGETS (has user_id)
CREATE POLICY "Users can view own targets"
ON public.nutrition_targets FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own targets"
ON public.nutrition_targets FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own targets"
ON public.nutrition_targets FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own targets"
ON public.nutrition_targets FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- CUSTOM FOODS (has user_id)
CREATE POLICY "Users can view own foods"
ON public.custom_foods FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own foods"
ON public.custom_foods FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own foods"
ON public.custom_foods FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own foods"
ON public.custom_foods FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- CUSTOM EXERCISES (has user_id)
CREATE POLICY "Users can view own exercises"
ON public.custom_exercises FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own exercises"
ON public.custom_exercises FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own exercises"
ON public.custom_exercises FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own exercises"
ON public.custom_exercises FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- COMPLETED SESSIONS (has user_id)
CREATE POLICY "Users can view own sessions"
ON public.completed_sessions FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own sessions"
ON public.completed_sessions FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sessions"
ON public.completed_sessions FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own sessions"
ON public.completed_sessions FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- PROFILES (id is the user_id from auth.users)
CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT TO authenticated
USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
ON public.profiles FOR INSERT TO authenticated
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- ============================================================
-- WORKOUTS and WORKOUT_EXERCISES - use security definer functions
-- ============================================================

-- WORKOUTS (references program_id, uses get_program_owner function)
CREATE POLICY "Users can view own workouts"
ON public.workouts FOR SELECT TO authenticated
USING (public.get_program_owner(program_id) = auth.uid());

CREATE POLICY "Users can insert own workouts"
ON public.workouts FOR INSERT TO authenticated
WITH CHECK (public.get_program_owner(program_id) = auth.uid());

CREATE POLICY "Users can update own workouts"
ON public.workouts FOR UPDATE TO authenticated
USING (public.get_program_owner(program_id) = auth.uid());

CREATE POLICY "Users can delete own workouts"
ON public.workouts FOR DELETE TO authenticated
USING (public.get_program_owner(program_id) = auth.uid());

-- WORKOUT EXERCISES (references workout_id, uses get_workout_owner function)
CREATE POLICY "Users can view own workout exercises"
ON public.workout_exercises FOR SELECT TO authenticated
USING (public.get_workout_owner(workout_id) = auth.uid());

CREATE POLICY "Users can insert own workout exercises"
ON public.workout_exercises FOR INSERT TO authenticated
WITH CHECK (public.get_workout_owner(workout_id) = auth.uid());

CREATE POLICY "Users can update own workout exercises"
ON public.workout_exercises FOR UPDATE TO authenticated
USING (public.get_workout_owner(workout_id) = auth.uid());

CREATE POLICY "Users can delete own workout exercises"
ON public.workout_exercises FOR DELETE TO authenticated
USING (public.get_workout_owner(workout_id) = auth.uid());