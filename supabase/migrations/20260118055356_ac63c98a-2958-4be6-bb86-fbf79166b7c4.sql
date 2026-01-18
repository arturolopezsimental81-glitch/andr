-- Add language and units columns to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS language text DEFAULT 'es',
ADD COLUMN IF NOT EXISTS units text DEFAULT 'metric';

-- Add last_completed_day_index for program cycling
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS last_completed_day_index integer DEFAULT NULL;

-- Add comment for clarity
COMMENT ON COLUMN public.profiles.language IS 'User preferred language: es, en, pt';
COMMENT ON COLUMN public.profiles.units IS 'User preferred units: metric, imperial';
COMMENT ON COLUMN public.profiles.last_completed_day_index IS 'Index of last completed workout day in active program';