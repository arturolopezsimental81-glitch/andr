-- Add premium persistence fields to profiles table
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS premium_active boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS premium_started_at timestamptz,
ADD COLUMN IF NOT EXISTS premium_expires_at timestamptz;

-- Create index for premium expiry checks
CREATE INDEX IF NOT EXISTS idx_profiles_premium_expires_at ON public.profiles(premium_expires_at) WHERE premium_active = true;

-- Comment for documentation
COMMENT ON COLUMN public.profiles.premium_active IS 'Whether premium is currently active';
COMMENT ON COLUMN public.profiles.premium_started_at IS 'When premium was activated';
COMMENT ON COLUMN public.profiles.premium_expires_at IS 'When premium expires (30 days from activation)';