import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import { WorkoutSessionProvider, useWorkoutSessionContext } from '@/context/WorkoutSessionContext';
import { BottomNav } from '@/components/layout/BottomNav';
import { cn } from '@/lib/utils';
import { useAchievements } from '@/hooks/useAchievements';
import { useNotifications } from '@/hooks/useNotifications';
import { AchievementToast } from '@/components/achievements/AchievementToast';
import { MiniSessionPlayer } from '@/components/workout/MiniSessionPlayer';
import { Loader2 } from 'lucide-react';

// Views
import { AuthView } from '@/components/views/AuthView';
import { OnboardingView } from '@/components/views/OnboardingView';
import { DashboardView } from '@/components/views/DashboardView';
import { ProgramsView } from '@/components/views/ProgramsView';
import { ProgramDetailView } from '@/components/views/ProgramDetailView';
import { WorkoutEditorView } from '@/components/views/WorkoutEditorView';
import { ExerciseSelectorView } from '@/components/views/ExerciseSelectorView';
import { ProgressView } from '@/components/views/ProgressView';
import { ExerciseStatsView } from '@/components/views/ExerciseStatsView';
import { NutritionView } from '@/components/views/NutritionView';
import { FoodLogView } from '@/components/views/FoodLogView';
import { MealHistoryView } from '@/components/views/MealHistoryView';
import { ProfileView } from '@/components/views/ProfileView';
import { ProfilePersonalView } from '@/components/views/ProfilePersonalView';
import { ProfileGoalsView } from '@/components/views/ProfileGoalsView';
import { ProfileSubscriptionView } from '@/components/views/ProfileSubscriptionView';
import { RankingView } from '@/components/views/RankingView';
import { BodyScanView } from '@/components/views/BodyScanView';
import { AICoachView } from '@/components/views/AICoachView';
import { SettingsView } from '@/components/views/SettingsView';
import { HelpView } from '@/components/views/HelpView';
import { LegalView } from '@/components/views/LegalView';
import { ResetPasswordView } from '@/components/views/ResetPasswordView';
import { RoutineEditorView } from '@/components/views/RoutineEditorView';
import { NewActiveSessionView } from '@/components/views/NewActiveSessionView';
import { WorkoutSummaryView } from '@/components/views/WorkoutSummaryView';
import bodestatLogoFull from '@/assets/bodestat-logo-full.png';

// Views where bottom nav should be hidden
const hiddenNavViews = [
  'auth',
  'onboarding', 
  'active-session',
  'new-active-session',
  'workout-summary',
  'ranking',
  'body-scan',
  'ai-coach',
  'program-detail',
  'workout-editor',
  'routine-editor',
  'exercise-selector',
  'progress',
  'exercise-stats',
  'food-log',
  'meal-history',
  'profile-personal',
  'profile-goals',
  'profile-subscription',
  'settings',
  'help',
  'legal',
  'reset-password',
];

// Inner component that uses the session context
const IndexContent: React.FC = () => {
  const { currentView, isAuthenticated, navigate } = useApp();
  const { newlyUnlocked, clearNewlyUnlocked } = useAchievements();
  const { notifyAchievement } = useNotifications();
  
  // Get session state from the single context source
  const { 
    activeSession, 
    hasActiveSession, 
    formatElapsedTime, 
    getSessionStats, 
    resumeSession,
    cancelSession 
  } = useWorkoutSessionContext();
  
  const [currentToast, setCurrentToast] = useState<typeof newlyUnlocked[0] | null>(null);

  // Handle newly unlocked achievements
  useEffect(() => {
    if (newlyUnlocked.length > 0 && !currentToast) {
      const achievement = newlyUnlocked[0];
      setCurrentToast(achievement);
      notifyAchievement(achievement.name, achievement.icon);
    }
  }, [newlyUnlocked, currentToast, notifyAchievement]);

  const handleToastClose = () => {
    setCurrentToast(null);
    clearNewlyUnlocked();
  };

  const showBottomNav = isAuthenticated && !hiddenNavViews.includes(currentView);

  const renderView = () => {
    switch (currentView) {
      case 'auth': return <AuthView />;
      case 'onboarding': return <OnboardingView />;
      case 'dashboard': return <DashboardView />;
      case 'programs': return <ProgramsView />;
      case 'program-detail': return <ProgramDetailView />;
      case 'workout-editor': return <WorkoutEditorView />;
      case 'exercise-selector': return <ExerciseSelectorView />;
      case 'active-session': return <NewActiveSessionView />;
      case 'routines': return <ProgramsView />;
      case 'routine-editor': return <RoutineEditorView />;
      case 'new-active-session': return <NewActiveSessionView />;
      case 'workout-summary': return <WorkoutSummaryView />;
      case 'progress': return <ProgressView />;
      case 'exercise-stats': return <ExerciseStatsView />;
      case 'nutrition': return <NutritionView />;
      case 'food-log': return <FoodLogView />;
      case 'meal-history': return <MealHistoryView />;
      case 'profile': return <ProfileView />;
      case 'profile-personal': return <ProfilePersonalView />;
      case 'profile-goals': return <ProfileGoalsView />;
      case 'profile-subscription': return <ProfileSubscriptionView />;
      case 'ranking': return <RankingView />;
      case 'body-scan': return <BodyScanView />;
      case 'ai-coach': return <AICoachView />;
      case 'settings': return <SettingsView />;
      case 'help': return <HelpView />;
      case 'legal': return <LegalView />;
      case 'reset-password': return <ResetPasswordView />;
      default: return <DashboardView />;
    }
  };

  // Check if there's an active minimized session and we're not on session views
  const showMiniPlayer = hasActiveSession && 
    activeSession?.is_minimized && 
    currentView !== 'active-session' && 
    currentView !== 'new-active-session' && 
    currentView !== 'workout-summary' &&
    isAuthenticated;

  // Get session stats for mini player
  const sessionStats = showMiniPlayer && activeSession ? getSessionStats() : null;

  const handleResumeSession = () => {
    console.log('[Index] Resuming session');
    resumeSession();
    navigate('new-active-session');
  };

  const handleDiscardSession = () => {
    console.log('[Index] Discarding session from mini player');
    cancelSession();
  };

  return (
    <>
      {/* Achievement Toast */}
      <AchievementToast achievement={currentToast} onClose={handleToastClose} />
      
      <div className="max-w-xl mx-auto bg-background min-h-screen relative shadow-soft-lg flex flex-col">
        <div className={cn(
          "flex-1 overflow-auto",
          showBottomNav && "pb-20",
          showMiniPlayer && "pb-32" // Extra padding for mini player
        )}>
          {renderView()}
        </div>
        
        {/* Mini Session Player - shows when session is minimized */}
        {showMiniPlayer && sessionStats && (
          <MiniSessionPlayer
            workoutName={activeSession?.routine_name || 'Entrenamiento'}
            elapsedTime={formatElapsedTime()}
            exerciseCount={activeSession?.exercises.length || 0}
            completedSets={sessionStats.completedSets}
            totalSets={sessionStats.totalSets}
            onResume={handleResumeSession}
            onDiscard={handleDiscardSession}
          />
        )}
        
        {showBottomNav && <BottomNav />}
      </div>
    </>
  );
};

const Index: React.FC = () => {
  const { isAuthenticated, isLoading, navigate, userProfile, customExercises, addCompletedSession, getCompletedSessions } = useApp();
  const location = useLocation();

  // Check for password reset flow on mount
  useEffect(() => {
    // Check if we're on the reset-password route
    if (location.pathname === '/reset-password') {
      navigate('reset-password');
      return;
    }
    
    // Check URL hash for recovery token
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const type = hashParams.get('type');
    
    if (type === 'recovery') {
      navigate('reset-password');
    }
  }, [navigate, location.pathname]);

  // Show loading screen while checking session
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <img 
          src={bodestatLogoFull} 
          alt="Bodestat" 
          className="h-16 animate-pulse"
        />
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="text-sm">Cargando...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <WorkoutSessionProvider 
        userId={userProfile?.id || null}
        customExercises={customExercises}
        completedSessions={getCompletedSessions()}
        onSessionComplete={addCompletedSession}
      >
        <IndexContent />
      </WorkoutSessionProvider>
    </div>
  );
};

export default Index;
