-- =============================================
-- A) ROUTINES FLOW - Tables
-- =============================================

-- Routines table (user's workout templates)
CREATE TABLE public.routines (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  notes TEXT,
  target_mode TEXT DEFAULT 'latest',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.routines ENABLE ROW LEVEL SECURITY;

-- RLS Policies for routines
CREATE POLICY "Users can view own routines" ON public.routines
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own routines" ON public.routines
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own routines" ON public.routines
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own routines" ON public.routines
  FOR DELETE USING (auth.uid() = user_id);

-- Trigger for updated_at
CREATE TRIGGER update_routines_updated_at
  BEFORE UPDATE ON public.routines
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Routine exercises (exercises within a routine template)
CREATE TABLE public.routine_exercises (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  routine_id UUID NOT NULL REFERENCES public.routines(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  exercise_id TEXT NOT NULL,
  position INT NOT NULL DEFAULT 0,
  default_sets INT DEFAULT 3,
  default_reps TEXT DEFAULT '10-12',
  default_weight NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.routine_exercises ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own routine exercises" ON public.routine_exercises
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own routine exercises" ON public.routine_exercises
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own routine exercises" ON public.routine_exercises
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own routine exercises" ON public.routine_exercises
  FOR DELETE USING (auth.uid() = user_id);

-- Index for faster lookups
CREATE INDEX idx_routine_exercises_routine ON public.routine_exercises(routine_id);

-- =============================================
-- WORKOUT SESSIONS (completed workouts)
-- =============================================

CREATE TABLE public.workout_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  routine_id UUID REFERENCES public.routines(id) ON DELETE SET NULL,
  routine_name TEXT,
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ,
  duration_seconds INT,
  total_volume_kg NUMERIC DEFAULT 0,
  total_sets INT DEFAULT 0,
  total_reps INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.workout_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own workout sessions" ON public.workout_sessions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own workout sessions" ON public.workout_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own workout sessions" ON public.workout_sessions
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own workout sessions" ON public.workout_sessions
  FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX idx_workout_sessions_user_date ON public.workout_sessions(user_id, started_at);

-- Session exercises
CREATE TABLE public.workout_session_exercises (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES public.workout_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  exercise_id TEXT NOT NULL,
  exercise_name TEXT NOT NULL,
  position INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.workout_session_exercises ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own session exercises" ON public.workout_session_exercises
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own session exercises" ON public.workout_session_exercises
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own session exercises" ON public.workout_session_exercises
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own session exercises" ON public.workout_session_exercises
  FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX idx_session_exercises_session ON public.workout_session_exercises(session_id);

-- Session sets
CREATE TABLE public.workout_session_sets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_exercise_id UUID NOT NULL REFERENCES public.workout_session_exercises(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  set_index INT NOT NULL DEFAULT 0,
  weight NUMERIC NOT NULL DEFAULT 0,
  reps INT NOT NULL DEFAULT 0,
  completed BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.workout_session_sets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own session sets" ON public.workout_session_sets
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own session sets" ON public.workout_session_sets
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own session sets" ON public.workout_session_sets
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own session sets" ON public.workout_session_sets
  FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX idx_session_sets_exercise ON public.workout_session_sets(session_exercise_id);

-- =============================================
-- B) ACHIEVEMENTS SYSTEM
-- =============================================

-- Achievement definitions
CREATE TABLE public.achievements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  icon TEXT,
  points INT DEFAULT 10,
  requirement_type TEXT NOT NULL,
  requirement_value NUMERIC NOT NULL,
  requirement_unit TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed initial achievements
INSERT INTO public.achievements (key, title, description, category, icon, points, requirement_type, requirement_value, requirement_unit) VALUES
-- Workout achievements
('first_workout', 'First Steps', 'Complete your first workout', 'workouts', '🎯', 10, 'total_workouts', 1, 'workouts'),
('workouts_10', 'Getting Started', 'Complete 10 workouts', 'workouts', '💪', 25, 'total_workouts', 10, 'workouts'),
('workouts_50', 'Dedicated', 'Complete 50 workouts', 'workouts', '🔥', 50, 'total_workouts', 50, 'workouts'),
('workouts_100', 'Century Club', 'Complete 100 workouts', 'workouts', '🏆', 100, 'total_workouts', 100, 'workouts'),
-- Volume achievements
('volume_1000', 'Mover', 'Lift 1,000 kg total volume', 'volume', '🏋️', 15, 'total_volume', 1000, 'kg'),
('volume_10000', 'Powerhouse', 'Lift 10,000 kg total volume', 'volume', '💥', 50, 'total_volume', 10000, 'kg'),
('volume_100000', 'Iron Legend', 'Lift 100,000 kg total volume', 'volume', '⚡', 150, 'total_volume', 100000, 'kg'),
('weekly_volume_5000', 'Weekly Warrior', 'Lift 5,000 kg in one week', 'volume', '📈', 30, 'weekly_volume', 5000, 'kg'),
('weekly_volume_10000', 'Beast Mode', 'Lift 10,000 kg in one week', 'volume', '🦁', 75, 'weekly_volume', 10000, 'kg'),
-- Streak achievements
('streak_3', 'Consistency', '3 day workout streak', 'streak', '🔥', 15, 'streak_days', 3, 'days'),
('streak_7', 'Week Warrior', '7 day workout streak', 'streak', '🌟', 35, 'streak_days', 7, 'days'),
('streak_14', 'Unstoppable', '14 day workout streak', 'streak', '💎', 75, 'streak_days', 14, 'days'),
('streak_30', 'Iron Will', '30 day workout streak', 'streak', '👑', 150, 'streak_days', 30, 'days'),
-- Strength achievements (PRs)
('pr_squat_100', 'Squat Master', 'Squat 100 kg', 'strength', '🦵', 50, 'exercise_pr', 100, 'kg'),
('pr_bench_80', 'Bench Boss', 'Bench press 80 kg', 'strength', '💪', 50, 'exercise_pr', 80, 'kg'),
('pr_deadlift_120', 'Deadlift King', 'Deadlift 120 kg', 'strength', '🏋️', 50, 'exercise_pr', 120, 'kg'),
('pr_count_5', 'PR Hunter', 'Set PRs in 5 different exercises', 'strength', '🎯', 40, 'pr_count', 5, 'exercises'),
('pr_count_10', 'Record Breaker', 'Set PRs in 10 different exercises', 'strength', '🏅', 80, 'pr_count', 10, 'exercises'),
-- Nutrition achievements
('protein_7days', 'Protein Champion', 'Hit protein goal 7 days in a row', 'nutrition', '🥩', 50, 'nutrition_streak', 7, 'days'),
('calories_7days', 'Calorie Control', 'Stay within calorie goal 7 days', 'nutrition', '🍽️', 50, 'nutrition_streak', 7, 'days'),
-- Consistency achievements
('monthly_12', 'Monthly Regular', '12 workouts in 30 days', 'consistency', '📅', 60, 'monthly_workouts', 12, 'workouts'),
('monthly_20', 'Gym Rat', '20 workouts in 30 days', 'consistency', '🐀', 100, 'monthly_workouts', 20, 'workouts');

-- User achievements progress
CREATE TABLE public.user_achievements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  achievement_id UUID NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  progress NUMERIC DEFAULT 0,
  unlocked BOOLEAN DEFAULT false,
  unlocked_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, achievement_id)
);

ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own achievements" ON public.user_achievements
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own achievements" ON public.user_achievements
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own achievements" ON public.user_achievements
  FOR UPDATE USING (auth.uid() = user_id);

CREATE INDEX idx_user_achievements_user ON public.user_achievements(user_id);

-- Exercise PRs tracking
CREATE TABLE public.exercise_prs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  exercise_id TEXT NOT NULL,
  exercise_name TEXT NOT NULL,
  best_weight NUMERIC DEFAULT 0,
  best_reps INT DEFAULT 0,
  best_volume NUMERIC DEFAULT 0,
  achieved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, exercise_id)
);

ALTER TABLE public.exercise_prs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own PRs" ON public.exercise_prs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own PRs" ON public.exercise_prs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own PRs" ON public.exercise_prs
  FOR UPDATE USING (auth.uid() = user_id);

CREATE INDEX idx_exercise_prs_user ON public.exercise_prs(user_id);

-- User stats cache (for efficient achievement calculations)
CREATE TABLE public.user_stats (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  total_workouts INT DEFAULT 0,
  total_volume_kg NUMERIC DEFAULT 0,
  total_sets INT DEFAULT 0,
  total_reps INT DEFAULT 0,
  current_streak INT DEFAULT 0,
  longest_streak INT DEFAULT 0,
  last_workout_date DATE,
  weekly_volume_kg NUMERIC DEFAULT 0,
  weekly_workouts INT DEFAULT 0,
  monthly_workouts INT DEFAULT 0,
  pr_count INT DEFAULT 0,
  nutrition_streak INT DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own stats" ON public.user_stats
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own stats" ON public.user_stats
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own stats" ON public.user_stats
  FOR UPDATE USING (auth.uid() = user_id);

-- Trigger for user_stats updated_at
CREATE TRIGGER update_user_stats_updated_at
  BEFORE UPDATE ON public.user_stats
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Allow public read of achievement definitions
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view achievements" ON public.achievements
  FOR SELECT USING (true);