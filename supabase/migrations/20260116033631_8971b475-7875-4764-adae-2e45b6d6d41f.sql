-- Fix profiles table RLS policies
-- Drop existing policies
DROP POLICY IF EXISTS "Deny anonymous access to profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;

-- Create correct PERMISSIVE policies (RLS denies by default, so we only need to allow authenticated users)
CREATE POLICY "Users can view own profile" 
ON public.profiles 
FOR SELECT 
TO authenticated
USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" 
ON public.profiles 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile" 
ON public.profiles 
FOR UPDATE 
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Fix nutrition_targets table RLS policies
DROP POLICY IF EXISTS "Deny anonymous access to nutrition_targets" ON public.nutrition_targets;
DROP POLICY IF EXISTS "Users can insert own targets" ON public.nutrition_targets;
DROP POLICY IF EXISTS "Users can update own targets" ON public.nutrition_targets;
DROP POLICY IF EXISTS "Users can view own targets" ON public.nutrition_targets;

-- Create correct PERMISSIVE policies
CREATE POLICY "Users can view own targets" 
ON public.nutrition_targets 
FOR SELECT 
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own targets" 
ON public.nutrition_targets 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own targets" 
ON public.nutrition_targets 
FOR UPDATE 
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own targets" 
ON public.nutrition_targets 
FOR DELETE 
TO authenticated
USING (auth.uid() = user_id);