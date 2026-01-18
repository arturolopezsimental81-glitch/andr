import { useState, useEffect, useCallback, useRef } from 'react';
import { useApp } from '@/context/AppContext';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'workouts' | 'streak' | 'volume' | 'nutrition' | 'special' | 'strength' | 'consistency';
  requirement: number;
  unlocked: boolean;
  unlockedAt?: string;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  progress?: number; // Current progress towards the achievement
}

const ACHIEVEMENTS_KEY = 'fitapp_achievements_unlocked';

// Helper to get max weight lifted for a specific exercise from completed sessions
const getExerciseMaxWeight = (sessions: any[], exerciseId: string): number => {
  let maxWeight = 0;
  sessions.forEach(session => {
    const exerciseData = session.exercises.find((e: any) => e.exerciseId === exerciseId);
    if (exerciseData) {
      exerciseData.sets.forEach((set: any) => {
        if (set.weight > maxWeight && set.completed) {
          maxWeight = set.weight;
        }
      });
    }
  });
  return maxWeight;
};

// Helper to get max reps at a specific weight for an exercise
const getExerciseMaxRepsAtWeight = (sessions: any[], exerciseId: string, minWeight: number): number => {
  let maxReps = 0;
  sessions.forEach(session => {
    const exerciseData = session.exercises.find((e: any) => e.exerciseId === exerciseId);
    if (exerciseData) {
      exerciseData.sets.forEach((set: any) => {
        if (set.weight >= minWeight && set.reps > maxReps && set.completed) {
          maxReps = set.reps;
        }
      });
    }
  });
  return maxReps;
};

// Helper to count workouts in last N days
const getWorkoutsInPeriod = (sessions: any[], days: number): number => {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return sessions.filter(s => new Date(s.completedAt) >= cutoff).length;
};

// Helper to count unique workout days in last N days
const getUniqueDaysWithWorkouts = (sessions: any[], days: number): number => {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const uniqueDays = new Set<string>();
  sessions.forEach(s => {
    const sessionDate = new Date(s.completedAt);
    if (sessionDate >= cutoff) {
      uniqueDays.add(sessionDate.toISOString().split('T')[0]);
    }
  });
  return uniqueDays.size;
};

// Helper to get weekly volume
const getWeeklyVolume = (sessions: any[]): number => {
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  
  let volume = 0;
  sessions.forEach(session => {
    if (new Date(session.completedAt) >= oneWeekAgo) {
      session.exercises.forEach((ex: any) => {
        ex.sets.forEach((set: any) => {
          if (set.completed) {
            volume += set.weight * set.reps;
          }
        });
      });
    }
  });
  return volume;
};

// Get count of different exercises with PRs
const getExercisesWithPRs = (sessions: any[]): number => {
  const exercisePRs = new Map<string, number>();
  
  sessions.forEach(session => {
    session.exercises.forEach((ex: any) => {
      const currentMax = exercisePRs.get(ex.exerciseId) || 0;
      ex.sets.forEach((set: any) => {
        if (set.completed && set.weight > currentMax) {
          exercisePRs.set(ex.exerciseId, set.weight);
        }
      });
    });
  });
  
  // Count exercises where we have a meaningful PR (at least some weight)
  let prCount = 0;
  exercisePRs.forEach((weight) => {
    if (weight > 0) prCount++;
  });
  
  return prCount;
};

// All available achievements - with realistic progression
export const getAchievements = (stats: {
  totalWorkouts: number;
  streakDays: number;
  totalVolume: number;
  mealsLogged?: number;
  completedSessions: any[];
  proteinDaysStreak?: number;
}): Achievement[] => {
  const sessions = stats.completedSessions || [];
  
  // Get specific exercise stats (using common exercise IDs)
  // These are example exercise IDs - adjust based on your seedData
  const squatMax = getExerciseMaxWeight(sessions, 'squat');
  const benchMax = getExerciseMaxWeight(sessions, 'bench-press');
  const deadliftMax = getExerciseMaxWeight(sessions, 'deadlift');
  
  const squatRepsAt100 = getExerciseMaxRepsAtWeight(sessions, 'squat', 100);
  const benchRepsAt80 = getExerciseMaxRepsAtWeight(sessions, 'bench-press', 80);
  
  const weeklyVolume = getWeeklyVolume(sessions);
  const workoutsLast30Days = getWorkoutsInPeriod(sessions, 30);
  const uniqueDaysLast30 = getUniqueDaysWithWorkouts(sessions, 30);
  const exercisesWithPRs = getExercisesWithPRs(sessions);
  
  return [
    // ====== WORKOUT ACHIEVEMENTS ======
    { 
      id: 'first-workout', 
      name: 'Primer Paso', 
      description: 'Completa tu primer entrenamiento', 
      icon: '🎯', 
      category: 'workouts',
      requirement: 1,
      unlocked: stats.totalWorkouts >= 1,
      progress: Math.min(stats.totalWorkouts, 1),
      tier: 'bronze'
    },
    { 
      id: 'five-workouts', 
      name: 'En Camino', 
      description: 'Completa 5 entrenamientos', 
      icon: '🚶', 
      category: 'workouts',
      requirement: 5,
      unlocked: stats.totalWorkouts >= 5,
      progress: Math.min(stats.totalWorkouts, 5),
      tier: 'bronze'
    },
    { 
      id: 'ten-workouts', 
      name: 'Constante', 
      description: 'Completa 10 entrenamientos', 
      icon: '🔟', 
      category: 'workouts',
      requirement: 10,
      unlocked: stats.totalWorkouts >= 10,
      progress: Math.min(stats.totalWorkouts, 10),
      tier: 'silver'
    },
    { 
      id: 'twentyfive-workouts', 
      name: 'Dedicado', 
      description: 'Completa 25 entrenamientos', 
      icon: '💎', 
      category: 'workouts',
      requirement: 25,
      unlocked: stats.totalWorkouts >= 25,
      progress: Math.min(stats.totalWorkouts, 25),
      tier: 'silver'
    },
    { 
      id: 'fifty-workouts', 
      name: 'Veterano', 
      description: 'Completa 50 entrenamientos', 
      icon: '⭐', 
      category: 'workouts',
      requirement: 50,
      unlocked: stats.totalWorkouts >= 50,
      progress: Math.min(stats.totalWorkouts, 50),
      tier: 'gold'
    },
    { 
      id: 'hundred-workouts', 
      name: 'Leyenda', 
      description: 'Completa 100 entrenamientos', 
      icon: '👑', 
      category: 'workouts',
      requirement: 100,
      unlocked: stats.totalWorkouts >= 100,
      progress: Math.min(stats.totalWorkouts, 100),
      tier: 'platinum'
    },
    
    // ====== STREAK ACHIEVEMENTS ======
    { 
      id: 'three-day-streak', 
      name: 'Arrancando', 
      description: '3 días seguidos entrenando', 
      icon: '🔥', 
      category: 'streak',
      requirement: 3,
      unlocked: stats.streakDays >= 3,
      progress: Math.min(stats.streakDays, 3),
      tier: 'bronze'
    },
    { 
      id: 'week-streak', 
      name: 'Semana Perfecta', 
      description: '7 días seguidos entrenando', 
      icon: '📅', 
      category: 'streak',
      requirement: 7,
      unlocked: stats.streakDays >= 7,
      progress: Math.min(stats.streakDays, 7),
      tier: 'silver'
    },
    { 
      id: 'two-week-streak', 
      name: 'Imparable', 
      description: '14 días seguidos entrenando', 
      icon: '⚡', 
      category: 'streak',
      requirement: 14,
      unlocked: stats.streakDays >= 14,
      progress: Math.min(stats.streakDays, 14),
      tier: 'gold'
    },
    { 
      id: 'month-streak', 
      name: 'Mes Completo', 
      description: '30 días seguidos entrenando', 
      icon: '🗓️', 
      category: 'streak',
      requirement: 30,
      unlocked: stats.streakDays >= 30,
      progress: Math.min(stats.streakDays, 30),
      tier: 'platinum'
    },
    
    // ====== VOLUME ACHIEVEMENTS ======
    { 
      id: 'volume-1000', 
      name: 'Calentamiento', 
      description: 'Levanta 1,000kg en total', 
      icon: '🏋️', 
      category: 'volume',
      requirement: 1000,
      unlocked: stats.totalVolume >= 1000,
      progress: Math.min(stats.totalVolume, 1000),
      tier: 'bronze'
    },
    { 
      id: 'volume-5000', 
      name: 'Levantador', 
      description: 'Levanta 5,000kg en total', 
      icon: '💪', 
      category: 'volume',
      requirement: 5000,
      unlocked: stats.totalVolume >= 5000,
      progress: Math.min(stats.totalVolume, 5000),
      tier: 'bronze'
    },
    { 
      id: 'volume-25000', 
      name: 'Poderoso', 
      description: 'Levanta 25,000kg en total', 
      icon: '🦾', 
      category: 'volume',
      requirement: 25000,
      unlocked: stats.totalVolume >= 25000,
      progress: Math.min(stats.totalVolume, 25000),
      tier: 'silver'
    },
    { 
      id: 'volume-100000', 
      name: 'Volumen Master', 
      description: 'Levanta 100,000kg en total', 
      icon: '🔱', 
      category: 'volume',
      requirement: 100000,
      unlocked: stats.totalVolume >= 100000,
      progress: Math.min(stats.totalVolume, 100000),
      tier: 'gold'
    },
    { 
      id: 'volume-500000', 
      name: 'Titán', 
      description: 'Levanta 500,000kg en total', 
      icon: '🏆', 
      category: 'volume',
      requirement: 500000,
      unlocked: stats.totalVolume >= 500000,
      progress: Math.min(stats.totalVolume, 500000),
      tier: 'platinum'
    },
    
    // ====== WEEKLY VOLUME ACHIEVEMENTS ======
    { 
      id: 'weekly-volume-5000', 
      name: 'Semana Activa', 
      description: 'Levanta 5,000kg en una semana', 
      icon: '📈', 
      category: 'volume',
      requirement: 5000,
      unlocked: weeklyVolume >= 5000,
      progress: Math.min(weeklyVolume, 5000),
      tier: 'bronze'
    },
    { 
      id: 'weekly-volume-10000', 
      name: 'Semana Intensa', 
      description: 'Levanta 10,000kg en una semana', 
      icon: '🚀', 
      category: 'volume',
      requirement: 10000,
      unlocked: weeklyVolume >= 10000,
      progress: Math.min(weeklyVolume, 10000),
      tier: 'silver'
    },
    { 
      id: 'weekly-volume-20000', 
      name: 'Semana Bestial', 
      description: 'Levanta 20,000kg en una semana', 
      icon: '🦍', 
      category: 'volume',
      requirement: 20000,
      unlocked: weeklyVolume >= 20000,
      progress: Math.min(weeklyVolume, 20000),
      tier: 'gold'
    },
    
    // ====== STRENGTH ACHIEVEMENTS ======
    { 
      id: 'squat-100kg', 
      name: 'Sentadilla 100kg', 
      description: 'Haz sentadilla con 100kg', 
      icon: '🦵', 
      category: 'strength',
      requirement: 100,
      unlocked: squatMax >= 100,
      progress: Math.min(squatMax, 100),
      tier: 'silver'
    },
    { 
      id: 'squat-100kg-5reps', 
      name: 'Sentadilla 100kg x5', 
      description: '5 reps de sentadilla con 100kg', 
      icon: '🦵', 
      category: 'strength',
      requirement: 5,
      unlocked: squatRepsAt100 >= 5,
      progress: Math.min(squatRepsAt100, 5),
      tier: 'gold'
    },
    { 
      id: 'bench-80kg', 
      name: 'Press Banca 80kg', 
      description: 'Haz press banca con 80kg', 
      icon: '🏋️‍♂️', 
      category: 'strength',
      requirement: 80,
      unlocked: benchMax >= 80,
      progress: Math.min(benchMax, 80),
      tier: 'silver'
    },
    { 
      id: 'bench-80kg-8reps', 
      name: 'Press Banca 80kg x8', 
      description: '8 reps de press banca con 80kg', 
      icon: '🏋️‍♂️', 
      category: 'strength',
      requirement: 8,
      unlocked: benchRepsAt80 >= 8,
      progress: Math.min(benchRepsAt80, 8),
      tier: 'gold'
    },
    { 
      id: 'deadlift-140kg', 
      name: 'Peso Muerto 140kg', 
      description: 'Haz peso muerto con 140kg', 
      icon: '💪', 
      category: 'strength',
      requirement: 140,
      unlocked: deadliftMax >= 140,
      progress: Math.min(deadliftMax, 140),
      tier: 'gold'
    },
    
    // ====== CONSISTENCY ACHIEVEMENTS ======
    { 
      id: 'five-workouts-streak', 
      name: '5 Entrenos Seguidos', 
      description: 'Completa 5 entrenamientos seguidos', 
      icon: '🔥', 
      category: 'consistency',
      requirement: 5,
      unlocked: stats.streakDays >= 5,
      progress: Math.min(stats.streakDays, 5),
      tier: 'bronze'
    },
    { 
      id: 'twelve-workouts-month', 
      name: 'Consistencia Mensual', 
      description: '12 entrenamientos en 30 días', 
      icon: '📊', 
      category: 'consistency',
      requirement: 12,
      unlocked: workoutsLast30Days >= 12,
      progress: Math.min(workoutsLast30Days, 12),
      tier: 'silver'
    },
    { 
      id: 'fifteen-unique-days-month', 
      name: 'Medio Mes Activo', 
      description: 'Entrena 15 días distintos en un mes', 
      icon: '🗓️', 
      category: 'consistency',
      requirement: 15,
      unlocked: uniqueDaysLast30 >= 15,
      progress: Math.min(uniqueDaysLast30, 15),
      tier: 'gold'
    },
    
    // ====== SPECIAL ACHIEVEMENTS ======
    { 
      id: 'pr-three-exercises', 
      name: 'Triple PR', 
      description: 'Establece PR en 3 ejercicios diferentes', 
      icon: '🏅', 
      category: 'special',
      requirement: 3,
      unlocked: exercisesWithPRs >= 3,
      progress: Math.min(exercisesWithPRs, 3),
      tier: 'silver'
    },
    { 
      id: 'pr-five-exercises', 
      name: 'Máquina de PRs', 
      description: 'Establece PR en 5 ejercicios diferentes', 
      icon: '🎖️', 
      category: 'special',
      requirement: 5,
      unlocked: exercisesWithPRs >= 5,
      progress: Math.min(exercisesWithPRs, 5),
      tier: 'gold'
    },
    
    // ====== NUTRITION ACHIEVEMENTS ======
    { 
      id: 'protein-week', 
      name: 'Proteína Perfecta', 
      description: 'Cumple tu meta de proteína 7 días', 
      icon: '🥩', 
      category: 'nutrition',
      requirement: 7,
      unlocked: (stats.proteinDaysStreak || 0) >= 7,
      progress: Math.min(stats.proteinDaysStreak || 0, 7),
      tier: 'silver'
    },
  ];
};

// Safe JSON parser for localStorage
const parseLocalStorageArray = (key: string): string[] => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    console.warn(`Failed to parse localStorage key "${key}", using fallback`);
    localStorage.removeItem(key);
    return [];
  }
};

export const useAchievements = () => {
  const { getUserStats, getTodaysMeals, getCompletedSessions } = useApp();
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(() => {
    return new Set(parseLocalStorageArray(ACHIEVEMENTS_KEY));
  });
  const [newlyUnlocked, setNewlyUnlocked] = useState<Achievement[]>([]);
  const prevStatsRef = useRef<{ totalWorkouts: number; streakDays: number; totalVolume: number } | null>(null);

  const stats = getUserStats();
  const mealsLogged = getTodaysMeals().length;
  const completedSessions = getCompletedSessions();
  
  const achievements = getAchievements({ 
    ...stats, 
    mealsLogged,
    completedSessions,
  });

  // Check for newly unlocked achievements
  useEffect(() => {
    const currentUnlocked = achievements.filter(a => a.unlocked);
    const newUnlocks: Achievement[] = [];

    currentUnlocked.forEach(achievement => {
      if (!unlockedIds.has(achievement.id)) {
        newUnlocks.push({
          ...achievement,
          unlockedAt: new Date().toISOString(),
        });
      }
    });

    if (newUnlocks.length > 0) {
      const newIds = new Set([...unlockedIds, ...newUnlocks.map(a => a.id)]);
      setUnlockedIds(newIds);
      localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify([...newIds]));
      setNewlyUnlocked(newUnlocks);
    }

    prevStatsRef.current = stats;
  }, [stats.totalWorkouts, stats.streakDays, stats.totalVolume, completedSessions.length]);

  const clearNewlyUnlocked = useCallback(() => {
    setNewlyUnlocked([]);
  }, []);

  const getUnlockedAchievements = useCallback(() => {
    return achievements.filter(a => a.unlocked);
  }, [achievements]);

  const getLockedAchievements = useCallback(() => {
    return achievements.filter(a => !a.unlocked);
  }, [achievements]);

  const getProgressToNext = useCallback((category: Achievement['category']) => {
    const categoryAchievements = achievements.filter(a => a.category === category);
    const nextLocked = categoryAchievements.find(a => !a.unlocked);
    
    if (!nextLocked) return null;

    const progress = nextLocked.progress || 0;

    return {
      achievement: nextLocked,
      current: progress,
      required: nextLocked.requirement,
      progress: Math.min(100, (progress / nextLocked.requirement) * 100),
    };
  }, [achievements]);

  const getAchievementsByCategory = useCallback((category: Achievement['category']) => {
    return achievements.filter(a => a.category === category);
  }, [achievements]);

  return {
    achievements,
    unlockedCount: achievements.filter(a => a.unlocked).length,
    totalCount: achievements.length,
    newlyUnlocked,
    clearNewlyUnlocked,
    getUnlockedAchievements,
    getLockedAchievements,
    getProgressToNext,
    getAchievementsByCategory,
  };
};
