-- Add onboarding_completed field to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS onboarding_completed boolean DEFAULT false;

-- Update existing profiles to mark onboarding as completed (existing users have completed it)
UPDATE public.profiles SET onboarding_completed = true WHERE onboarding_completed IS NULL OR onboarding_completed = false;

-- Drop existing restrictive policies and create permissive ones for authenticated users

-- PROFILES: Drop and recreate policies
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Deny anonymous access to profiles" ON public.profiles;

CREATE POLICY "Users can view own profile" ON public.profiles
FOR SELECT TO authenticated
USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.profiles
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
FOR UPDATE TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- PROGRAMS: Drop and recreate policies
DROP POLICY IF EXISTS "Users can view own programs" ON public.programs;
DROP POLICY IF EXISTS "Users can manage own programs" ON public.programs;
DROP POLICY IF EXISTS "Deny anonymous access to programs" ON public.programs;

CREATE POLICY "Users can view own programs" ON public.programs
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own programs" ON public.programs
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own programs" ON public.programs
FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own programs" ON public.programs
FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- WORKOUTS: Drop and recreate policies
DROP POLICY IF EXISTS "Users can view own workouts" ON public.workouts;
DROP POLICY IF EXISTS "Users can insert own workouts" ON public.workouts;
DROP POLICY IF EXISTS "Users can update own workouts" ON public.workouts;
DROP POLICY IF EXISTS "Users can delete own workouts" ON public.workouts;
DROP POLICY IF EXISTS "Deny anonymous access to workouts" ON public.workouts;

CREATE POLICY "Users can view own workouts" ON public.workouts
FOR SELECT TO authenticated
USING (get_program_owner(program_id) = auth.uid());

CREATE POLICY "Users can insert own workouts" ON public.workouts
FOR INSERT TO authenticated
WITH CHECK (get_program_owner(program_id) = auth.uid());

CREATE POLICY "Users can update own workouts" ON public.workouts
FOR UPDATE TO authenticated
USING (get_program_owner(program_id) = auth.uid());

CREATE POLICY "Users can delete own workouts" ON public.workouts
FOR DELETE TO authenticated
USING (get_program_owner(program_id) = auth.uid());

-- WORKOUT_EXERCISES: Drop and recreate policies
DROP POLICY IF EXISTS "Users can view own workout exercises" ON public.workout_exercises;
DROP POLICY IF EXISTS "Users can insert own workout exercises" ON public.workout_exercises;
DROP POLICY IF EXISTS "Users can update own workout exercises" ON public.workout_exercises;
DROP POLICY IF EXISTS "Users can delete own workout exercises" ON public.workout_exercises;
DROP POLICY IF EXISTS "Deny anonymous access to workout_exercises" ON public.workout_exercises;

CREATE POLICY "Users can view own workout exercises" ON public.workout_exercises
FOR SELECT TO authenticated
USING (get_workout_owner(workout_id) = auth.uid());

CREATE POLICY "Users can insert own workout exercises" ON public.workout_exercises
FOR INSERT TO authenticated
WITH CHECK (get_workout_owner(workout_id) = auth.uid());

CREATE POLICY "Users can update own workout exercises" ON public.workout_exercises
FOR UPDATE TO authenticated
USING (get_workout_owner(workout_id) = auth.uid());

CREATE POLICY "Users can delete own workout exercises" ON public.workout_exercises
FOR DELETE TO authenticated
USING (get_workout_owner(workout_id) = auth.uid());

-- CUSTOM_EXERCISES: Drop and recreate policies
DROP POLICY IF EXISTS "Users can view own exercises" ON public.custom_exercises;
DROP POLICY IF EXISTS "Users can manage own exercises" ON public.custom_exercises;
DROP POLICY IF EXISTS "Deny anonymous access to custom_exercises" ON public.custom_exercises;

CREATE POLICY "Users can view own exercises" ON public.custom_exercises
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own exercises" ON public.custom_exercises
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own exercises" ON public.custom_exercises
FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own exercises" ON public.custom_exercises
FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- COMPLETED_SESSIONS: Drop and recreate policies
DROP POLICY IF EXISTS "Users can view own sessions" ON public.completed_sessions;
DROP POLICY IF EXISTS "Users can manage own sessions" ON public.completed_sessions;
DROP POLICY IF EXISTS "Deny anonymous access to completed_sessions" ON public.completed_sessions;

CREATE POLICY "Users can view own sessions" ON public.completed_sessions
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own sessions" ON public.completed_sessions
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sessions" ON public.completed_sessions
FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own sessions" ON public.completed_sessions
FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- CUSTOM_FOODS: Drop and recreate policies
DROP POLICY IF EXISTS "Users can view own foods" ON public.custom_foods;
DROP POLICY IF EXISTS "Users can manage own foods" ON public.custom_foods;
DROP POLICY IF EXISTS "Deny anonymous access to custom_foods" ON public.custom_foods;

CREATE POLICY "Users can view own foods" ON public.custom_foods
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own foods" ON public.custom_foods
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own foods" ON public.custom_foods
FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own foods" ON public.custom_foods
FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- MEAL_ENTRIES: Drop and recreate policies
DROP POLICY IF EXISTS "Users can view own meals" ON public.meal_entries;
DROP POLICY IF EXISTS "Users can manage own meals" ON public.meal_entries;
DROP POLICY IF EXISTS "Deny anonymous access to meal_entries" ON public.meal_entries;

CREATE POLICY "Users can view own meals" ON public.meal_entries
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own meals" ON public.meal_entries
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own meals" ON public.meal_entries
FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own meals" ON public.meal_entries
FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- NUTRITION_TARGETS: Already has correct policies, just ensure they target authenticated
DROP POLICY IF EXISTS "Users can view own targets" ON public.nutrition_targets;
DROP POLICY IF EXISTS "Users can insert own targets" ON public.nutrition_targets;
DROP POLICY IF EXISTS "Users can update own targets" ON public.nutrition_targets;
DROP POLICY IF EXISTS "Users can delete own targets" ON public.nutrition_targets;

CREATE POLICY "Users can view own targets" ON public.nutrition_targets
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own targets" ON public.nutrition_targets
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own targets" ON public.nutrition_targets
FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own targets" ON public.nutrition_targets
FOR DELETE TO authenticated
USING (auth.uid() = user_id);