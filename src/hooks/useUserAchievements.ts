/**
 * User Achievements Hook
 * 
 * Fetches and manages user achievements from Supabase
 */

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { 
  AchievementDefinition, 
  UserAchievement, 
  ExercisePR, 
  UserStats 
} from '@/types/routines';

export const useUserAchievements = (userId: string | null) => {
  const [achievements, setAchievements] = useState<AchievementDefinition[]>([]);
  const [userAchievements, setUserAchievements] = useState<UserAchievement[]>([]);
  const [exercisePRs, setExercisePRs] = useState<ExercisePR[]>([]);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [newlyUnlocked, setNewlyUnlocked] = useState<UserAchievement[]>([]);

  // Load all achievement data
  const loadAchievementData = useCallback(async () => {
    setLoading(true);

    try {
      // Load achievement definitions
      const { data: achievementsData } = await supabase
        .from('achievements')
        .select('*')
        .eq('active', true)
        .order('points', { ascending: true });

      setAchievements((achievementsData || []) as AchievementDefinition[]);

      if (!userId) {
        setUserAchievements([]);
        setExercisePRs([]);
        setUserStats(null);
        setLoading(false);
        return;
      }

      // Load user achievements, PRs, and stats in parallel
      const [userAchievementsRes, prsRes, statsRes] = await Promise.all([
        supabase
          .from('user_achievements')
          .select('*')
          .eq('user_id', userId),
        supabase
          .from('exercise_prs')
          .select('*')
          .eq('user_id', userId)
          .order('best_weight', { ascending: false }),
        supabase
          .from('user_stats')
          .select('*')
          .eq('user_id', userId)
          .single(),
      ]);

      setUserAchievements((userAchievementsRes.data || []) as UserAchievement[]);
      setExercisePRs((prsRes.data || []) as ExercisePR[]);
      setUserStats(statsRes.data as UserStats | null);
    } catch (error) {
      console.error('Error loading achievements:', error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadAchievementData();
  }, [loadAchievementData]);

  // Check for newly unlocked achievements
  useEffect(() => {
    const newUnlocked = userAchievements.filter(ua => {
      if (!ua.unlocked || !ua.unlocked_at) return false;
      
      const unlockedTime = new Date(ua.unlocked_at).getTime();
      const now = Date.now();
      const fiveMinutesAgo = now - 5 * 60 * 1000;
      
      return unlockedTime > fiveMinutesAgo;
    });

    if (newUnlocked.length > 0) {
      // Enrich with achievement details
      const enriched = newUnlocked.map(ua => ({
        ...ua,
        achievement: achievements.find(a => a.id === ua.achievement_id),
      }));
      setNewlyUnlocked(enriched);
    }
  }, [userAchievements, achievements]);

  // Clear newly unlocked
  const clearNewlyUnlocked = useCallback(() => {
    setNewlyUnlocked([]);
  }, []);

  // Get achievement with progress
  const getAchievementWithProgress = useCallback((achievementId: string) => {
    const achievement = achievements.find(a => a.id === achievementId);
    const userAchievement = userAchievements.find(ua => ua.achievement_id === achievementId);
    
    if (!achievement) return null;

    return {
      ...achievement,
      progress: userAchievement?.progress || 0,
      unlocked: userAchievement?.unlocked || false,
      unlocked_at: userAchievement?.unlocked_at,
      progressPercent: Math.min(
        100,
        ((userAchievement?.progress || 0) / achievement.requirement_value) * 100
      ),
    };
  }, [achievements, userAchievements]);

  // Get achievements by category with progress
  const getAchievementsByCategory = useCallback((category: string) => {
    return achievements
      .filter(a => a.category === category)
      .map(a => getAchievementWithProgress(a.id))
      .filter(Boolean);
  }, [achievements, getAchievementWithProgress]);

  // Get all unlocked achievements
  const getUnlockedAchievements = useCallback(() => {
    return userAchievements
      .filter(ua => ua.unlocked)
      .map(ua => ({
        ...ua,
        achievement: achievements.find(a => a.id === ua.achievement_id),
      }))
      .filter(ua => ua.achievement);
  }, [userAchievements, achievements]);

  // Get total points
  const getTotalPoints = useCallback(() => {
    return userAchievements
      .filter(ua => ua.unlocked)
      .reduce((sum, ua) => {
        const achievement = achievements.find(a => a.id === ua.achievement_id);
        return sum + (achievement?.points || 0);
      }, 0);
  }, [userAchievements, achievements]);

  // Get achievement categories
  const categories = [...new Set(achievements.map(a => a.category))];

  return {
    achievements,
    userAchievements,
    exercisePRs,
    userStats,
    loading,
    newlyUnlocked,
    categories,
    
    // Methods
    loadAchievementData,
    clearNewlyUnlocked,
    getAchievementWithProgress,
    getAchievementsByCategory,
    getUnlockedAchievements,
    getTotalPoints,
  };
};
