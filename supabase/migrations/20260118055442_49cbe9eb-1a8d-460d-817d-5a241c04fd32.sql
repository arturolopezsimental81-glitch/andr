-- Add new goal values to the fitness_goal enum
ALTER TYPE fitness_goal ADD VALUE IF NOT EXISTS 'build_strength';
ALTER TYPE fitness_goal ADD VALUE IF NOT EXISTS 'improve_endurance';