-- Issue 3: achievements table – restrict to authenticated users only
DROP POLICY IF EXISTS "Anyone can view achievements" ON public.achievements;

CREATE POLICY "Authenticated users can view achievements"
ON public.achievements
FOR SELECT
TO authenticated
USING (true);

-- Issue 1 & 2: profiles table – ensure email and subscription fields are protected
-- Drop existing SELECT policy and recreate with explicit authenticated requirement
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;

CREATE POLICY "Users can view own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = id);