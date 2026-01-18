-- Deny public/anonymous access to meal_entries
CREATE POLICY "Deny anonymous access to meal_entries"
ON public.meal_entries
FOR SELECT
TO anon
USING (false);

-- Also add deny policies for other sensitive tables to prevent anonymous access

-- Deny anonymous access to profiles
CREATE POLICY "Deny anonymous access to profiles"
ON public.profiles
FOR SELECT
TO anon
USING (false);

-- Deny anonymous access to nutrition_targets
CREATE POLICY "Deny anonymous access to nutrition_targets"
ON public.nutrition_targets
FOR SELECT
TO anon
USING (false);

-- Deny anonymous access to completed_sessions
CREATE POLICY "Deny anonymous access to completed_sessions"
ON public.completed_sessions
FOR SELECT
TO anon
USING (false);

-- Deny anonymous access to custom_foods
CREATE POLICY "Deny anonymous access to custom_foods"
ON public.custom_foods
FOR SELECT
TO anon
USING (false);

-- Deny anonymous access to custom_exercises
CREATE POLICY "Deny anonymous access to custom_exercises"
ON public.custom_exercises
FOR SELECT
TO anon
USING (false);

-- Deny anonymous access to programs
CREATE POLICY "Deny anonymous access to programs"
ON public.programs
FOR SELECT
TO anon
USING (false);

-- Deny anonymous access to workouts
CREATE POLICY "Deny anonymous access to workouts"
ON public.workouts
FOR SELECT
TO anon
USING (false);

-- Deny anonymous access to workout_exercises
CREATE POLICY "Deny anonymous access to workout_exercises"
ON public.workout_exercises
FOR SELECT
TO anon
USING (false);