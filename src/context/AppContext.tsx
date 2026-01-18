import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  UserProfile, 
  Program, 
  Exercise, 
  Food, 
  MealEntry, 
  MealType,
  NutritionTargets, 
  WorkoutSession,
  View,
  TabId 
} from '@/types/fitness';
import { 
  exerciseLibrary, 
  foodDatabase, 
  defaultNutritionTargets,
} from '@/data/seedData';
import { 
  track, 
  regenerateSessionId, 
  initTracking, 
  setCurrentView,
  getUserId 
} from '@/lib/tracking';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { newId } from '@/lib/uuid';
import {
  loadProgramsFromSupabase,
  loadCustomExercisesFromSupabase,
  loadMealEntriesFromSupabase,
  loadNutritionTargetsFromSupabase,
  loadCustomFoodsFromSupabase,
  loadCompletedSessionsFromSupabase,
  syncCreateProgram,
  syncUpdateProgram,
  syncDeleteProgram,
  syncSetActiveProgram,
  syncCreateWorkout,
  syncUpdateWorkout,
  syncDeleteWorkout,
  syncAddExerciseToWorkout,
  syncUpdateWorkoutExercise,
  syncRemoveExerciseFromWorkout,
  syncAddCustomExercise,
  syncCreateMealEntry,
  syncDeleteMealEntry,
  syncUpsertNutritionTargets,
  syncCreateCustomFood,
  syncCreateCompletedSession,
} from '@/hooks/useSupabaseSync';

interface CompletedSession {
  id: string;
  workoutId: string;
  programId?: string;
  startedAt: string;
  completedAt: string;
  exercises: {
    exerciseId: string;
    sets: {
      setNumber: number;
      weight: number;
      reps: number;
      completed: boolean;
    }[];
  }[];
}

// Auth result type for better error handling
interface AuthResult {
  ok: boolean;
  error?: string;
}

interface AppState {
  // Auth & User
  isAuthenticated: boolean;
  isLoading: boolean;
  userProfile: UserProfile | null;
  
  // Navigation
  currentView: View;
  currentTab: TabId;
  viewHistory: View[];
  
  // Programs & Workouts
  programs: Program[];
  customExercises: Exercise[];
  
  // Active Session
  activeSession: WorkoutSession | null;
  
  // Completed Sessions (for real stats)
  completedSessions: CompletedSession[];
  
  // Nutrition
  nutritionTargets: NutritionTargets;
  mealEntries: MealEntry[];
  customFoods: Food[];
  pendingMealType: MealType | null; // For passing meal type from NutritionView to FoodLogView
  
  // UI State
  selectedProgramId: string | null;
  selectedWorkoutId: string | null;
}

interface AppContextType extends AppState {
  // Auth actions - now return AuthResult for better error handling
  login: (email: string, password: string) => Promise<AuthResult>;
  signup: (email: string, password: string, name: string) => Promise<AuthResult>;
  logout: () => void;
  completeOnboarding: (profile: Partial<UserProfile>) => void;
  
  // Navigation
  navigate: (view: View) => void;
  goBack: () => void;
  setTab: (tab: TabId) => void;
  setView: (view: View) => void; // Helper to sync view + tab
  
  // Program actions
  createProgram: (program: Omit<Program, 'id' | 'createdAt' | 'isActive'>) => void;
  updateProgram: (id: string, updates: Partial<Program>) => void;
  deleteProgram: (id: string) => void;
  setActiveProgram: (id: string) => void;
  duplicateProgram: (id: string) => void;
  
  // Workout actions
  addWorkout: (programId: string, workout: { name: string }) => void;
  updateWorkout: (programId: string, workoutId: string, updates: any) => void;
  deleteWorkout: (programId: string, workoutId: string) => void;
  
  // Exercise actions
  addExerciseToWorkout: (programId: string, workoutId: string, exercise: any) => void;
  removeExerciseFromWorkout: (programId: string, workoutId: string, exerciseId: string) => void;
  addCustomExercise: (exercise: Omit<Exercise, 'id' | 'isCustom'>) => void;
  
  // Session actions
  startWorkout: (workoutId: string, programId?: string) => void;
  startFreeSession: () => void;
  toggleSet: (exerciseLogId: string, setId: string) => void;
  updateSetLog: (exerciseLogId: string, setId: string, updates: { weight?: number; reps?: number }) => void;
  completeSession: () => void;
  
  // Nutrition actions
  logMeal: (entry: Omit<MealEntry, 'id'>) => void;
  deleteMeal: (id: string) => void;
  updateNutritionTargets: (targets: NutritionTargets) => void;
  addCustomFood: (food: Omit<Food, 'id' | 'isCustom'>) => void;
  setPendingMealType: (mealType: MealType) => void;
  clearPendingMealType: () => void;
  
  // Profile actions
  updateProfile: (updates: Partial<UserProfile>) => void;
  
  // Session validation
  validateSession: () => Promise<boolean>;
  
  // Helpers
  getExerciseById: (id: string) => Exercise | undefined;
  getFoodById: (id: string) => Food | undefined;
  getAllExercises: () => Exercise[];
  getAllFoods: () => Food[];
  getTodaysMeals: () => MealEntry[];
  getTodaysNutrition: () => { calories: number; protein: number; carbs: number; fat: number };
  getActiveProgram: () => Program | undefined;
  getTodaysWorkout: () => { workout: any; program: Program; isCompletedToday?: boolean; completedTodayWorkout?: any } | null;
  
  // Stats helpers (real data)
  getCompletedSessions: () => CompletedSession[];
  addCompletedSession: (session: CompletedSession) => Promise<void>; // For new workout session flow
  getExerciseHistory: (exerciseId: string) => { date: string; weight: number; reps: number; sets: number }[];
  getExerciseStats: (exerciseId: string) => { maxWeight: number; maxReps: number; totalVolume: number; sessions: number };
  getUserStats: () => { 
    totalWorkouts: number; 
    streakDays: number; 
    workoutsThisWeek: number; 
    totalVolume: number;
    avgSessionTime: number;
  };
  
  // Selection
  selectProgram: (id: string | null) => void;
  selectWorkout: (id: string | null) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Helper to calculate streak days
const calculateStreak = (sessions: CompletedSession[]): number => {
  if (sessions.length === 0) return 0;
  
  const sortedSessions = [...sessions].sort((a, b) => 
    new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
  );
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  let streak = 0;
  let currentDate = new Date(today);
  
  // Check if there's a session today or yesterday to start the streak
  const lastSessionDate = new Date(sortedSessions[0].completedAt);
  lastSessionDate.setHours(0, 0, 0, 0);
  
  const diffDays = Math.floor((today.getTime() - lastSessionDate.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays > 1) return 0; // Streak broken
  
  const sessionDates = new Set(
    sortedSessions.map(s => {
      const d = new Date(s.completedAt);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    })
  );
  
  // Count consecutive days going backwards
  for (let i = 0; i <= sortedSessions.length + 30; i++) {
    if (sessionDates.has(currentDate.getTime())) {
      streak++;
      currentDate.setDate(currentDate.getDate() - 1);
    } else if (i === 0) {
      // Allow first day to be yesterday
      currentDate.setDate(currentDate.getDate() - 1);
      if (sessionDates.has(currentDate.getTime())) {
        streak++;
        currentDate.setDate(currentDate.getDate() - 1);
      } else {
        break;
      }
    } else {
      break;
    }
  }
  
  return streak;
};

// Import safe storage utilities
import { safeParseStorage, safeSaveStorage, safeRemoveItem } from '@/lib/safeStorage';

// Get user-specific localStorage key
const getUserStorageKey = (userId: string, baseKey: string): string => {
  return `fitapp_${userId}_${baseKey}`;
};

// Load user-specific data from safe storage (cache only - Supabase is source of truth)
const loadUserData = (userId: string) => {
  return {
    programs: safeParseStorage<Program[]>(getUserStorageKey(userId, 'programs'), []),
    mealEntries: safeParseStorage<MealEntry[]>(getUserStorageKey(userId, 'meals'), []),
    nutritionTargets: safeParseStorage<NutritionTargets>(getUserStorageKey(userId, 'nutrition_targets'), defaultNutritionTargets),
    customExercises: safeParseStorage<Exercise[]>(getUserStorageKey(userId, 'custom_exercises'), []),
    customFoods: safeParseStorage<Food[]>(getUserStorageKey(userId, 'custom_foods'), []),
    completedSessions: safeParseStorage<CompletedSession[]>(getUserStorageKey(userId, 'completed_sessions'), []),
  };
};

// Save user-specific data to safe storage (cache only)
const saveUserData = (userId: string, data: {
  programs: Program[];
  mealEntries: MealEntry[];
  nutritionTargets: NutritionTargets;
  customExercises: Exercise[];
  customFoods: Food[];
  completedSessions: CompletedSession[];
}) => {
  safeSaveStorage(getUserStorageKey(userId, 'programs'), data.programs);
  safeSaveStorage(getUserStorageKey(userId, 'meals'), data.mealEntries);
  safeSaveStorage(getUserStorageKey(userId, 'nutrition_targets'), data.nutritionTargets);
  safeSaveStorage(getUserStorageKey(userId, 'custom_exercises'), data.customExercises);
  safeSaveStorage(getUserStorageKey(userId, 'custom_foods'), data.customFoods);
  safeSaveStorage(getUserStorageKey(userId, 'completed_sessions'), data.completedSessions);
};

// Helper to get tab from view - must be defined before component
const getTabFromView = (view: View, currentTab: TabId): TabId => {
  if (view === 'dashboard') return 'home';
  if (view === 'programs' || view === 'program-detail' || view === 'workout-editor' || view === 'exercise-selector' || view === 'active-session' || view === 'exercise-stats') return 'programs';
  if (view === 'nutrition' || view === 'food-log' || view === 'meal-history') return 'nutrition';
  if (view === 'profile' || view.startsWith('profile-') || view === 'settings' || view === 'help' || view === 'legal') return 'profile';
  // For standalone views like body-scan, ai-coach, ranking, progress - keep current tab or default to home
  if (view === 'body-scan' || view === 'ai-coach' || view === 'ranking' || view === 'progress') return 'home';
  return currentTab;
};

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => {
    // Load user profile from safe storage - data will be loaded per user after auth
    const userProfile = safeParseStorage<UserProfile | null>('fitapp_current_user', null);
    
    // If we have a user profile, load their specific data
    let userData = {
      programs: [] as Program[],
      mealEntries: [] as MealEntry[],
      nutritionTargets: defaultNutritionTargets,
      customExercises: [] as Exercise[],
      customFoods: [] as Food[],
      completedSessions: [] as CompletedSession[],
    };
    
    if (userProfile?.id) {
      userData = loadUserData(userProfile.id);
    }
    
    return {
      isAuthenticated: !!userProfile,
      isLoading: true, // Start with loading state
      userProfile,
      currentView: userProfile ? 'dashboard' : 'auth',
      currentTab: 'home',
      viewHistory: [],
      programs: userData.programs,
      customExercises: userData.customExercises,
      activeSession: null,
      completedSessions: userData.completedSessions,
      nutritionTargets: userData.nutritionTargets,
      mealEntries: userData.mealEntries,
      customFoods: userData.customFoods,
      pendingMealType: null,
      selectedProgramId: null,
      selectedWorkoutId: null,
    };
  });

  // Listen to Supabase auth state changes to sync session with local state
  // Function to load profile from Supabase and determine if onboarding is needed
  const loadProfileFromSupabase = async (userId: string, email: string, name: string, createdAt: string) => {
    try {
      // Fetch profile from Supabase database
      const { data: dbProfile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      
      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching profile:', error);
      }
      
      if (dbProfile) {
        // Profile exists in database - check if onboarding is completed
        const onboardingCompleted = dbProfile.onboarding_completed === true;
        
        const profile: UserProfile = {
          id: dbProfile.id,
          email: dbProfile.email,
          name: dbProfile.name,
          age: dbProfile.age || 0,
          weight: dbProfile.weight || 0,
          height: dbProfile.height || 0,
          experience: dbProfile.experience || 'beginner',
          goal: dbProfile.goal || 'maintain',
          subscription: dbProfile.subscription || 'free',
          trainingDays: dbProfile.training_days,
          focusAreas: dbProfile.focus_areas,
          avatarUrl: dbProfile.avatar_url,
          createdAt: dbProfile.created_at,
        };
        
        // Save to safe storage for quick access (cache only)
        safeSaveStorage(`fitapp_profile_${userId}`, profile);
        safeSaveStorage('fitapp_current_user', profile);
        
        // Load ALL user data from Supabase (Supabase is source of truth)
        const [
          programs,
          customExercises,
          mealEntries,
          customFoods,
          nutritionTargets,
          completedSessions,
        ] = await Promise.all([
          loadProgramsFromSupabase(userId),
          loadCustomExercisesFromSupabase(userId),
          loadMealEntriesFromSupabase(userId),
          loadCustomFoodsFromSupabase(userId),
          loadNutritionTargetsFromSupabase(userId),
          loadCompletedSessionsFromSupabase(userId),
        ]);
        
        // Use defaults for nutrition targets if not set in DB
        const finalNutritionTargets = nutritionTargets || defaultNutritionTargets;
        
        setState(s => {
          // If onboarding not completed, show onboarding
          // Otherwise, preserve current navigation if user is already in app
          const isInApp = s.currentView !== 'auth' && s.currentView !== 'onboarding' && !s.isLoading;
          
          let targetView = s.currentView;
          let targetTab = s.currentTab;
          
          if (!onboardingCompleted) {
            // Must complete onboarding
            targetView = 'onboarding';
          } else if (!isInApp) {
            // User just logged in or app just loaded - go to dashboard
            targetView = 'dashboard';
            targetTab = 'home';
          }
          // Otherwise preserve current navigation (user is already browsing)
          
          return {
            ...s,
            isAuthenticated: true,
            isLoading: false,
            userProfile: profile,
            currentView: targetView,
            currentTab: targetTab,
            programs: programs,
            customExercises: customExercises,
            completedSessions: completedSessions,
            mealEntries: mealEntries,
            customFoods: customFoods,
            nutritionTargets: finalNutritionTargets,
          };
        });
      } else {
        // No profile in database - this is a new user, show onboarding
        const profile: UserProfile = {
          id: userId,
          email: email,
          name: name,
          age: 0,
          weight: 0,
          height: 0,
          experience: 'beginner',
          goal: 'maintain',
          subscription: 'free',
          createdAt: createdAt,
        };
        
        safeSaveStorage(`fitapp_profile_${userId}`, profile);
        safeSaveStorage('fitapp_current_user', profile);
        
        setState(s => ({
          ...s,
          isAuthenticated: true,
          isLoading: false,
          userProfile: profile,
          currentView: 'onboarding',
          programs: [],
          customExercises: [],
          completedSessions: [],
          mealEntries: [],
          customFoods: [],
          nutritionTargets: defaultNutritionTargets,
        }));
      }
    } catch (err) {
      console.error('Error in loadProfileFromSupabase:', err);
      setState(s => ({ ...s, isLoading: false }));
    }
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('Auth state change:', event, session?.user?.email);
      
      if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.user) {
        const userId = session.user.id;
        
        // Set authenticated immediately for UI responsiveness
        setState(s => {
          if (s.userProfile?.id === userId && s.isAuthenticated) {
            return s;
          }
          return { ...s, isAuthenticated: true };
        });
        
        // Defer Supabase call to avoid deadlock
        setTimeout(() => {
          loadProfileFromSupabase(
            userId,
            session.user.email || '',
            session.user.user_metadata?.name || session.user.email?.split('@')[0] || '',
            session.user.created_at || new Date().toISOString()
          );
        }, 0);
      } else if (event === 'SIGNED_OUT') {
        // User signed out - clear current user but keep their data in localStorage
        setState(s => ({
          ...s,
          isAuthenticated: false,
          isLoading: false,
          userProfile: null,
          currentView: 'auth',
          viewHistory: [],
          programs: [],
          customExercises: [],
          completedSessions: [],
          mealEntries: [],
          customFoods: [],
          nutritionTargets: defaultNutritionTargets,
        }));
        safeRemoveItem('fitapp_current_user');
      } else if (event === 'TOKEN_REFRESHED' && session?.user) {
        // Token refreshed - ensure we're still authenticated
        setState(s => {
          if (!s.isAuthenticated) {
            return { ...s, isAuthenticated: true };
          }
          return s;
        });
      }
    });

    // Check initial session on app load
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const userId = session.user.id;
        
        setState(s => {
          // If already authenticated with same user, don't reload
          if (s.isAuthenticated && s.userProfile?.id === userId) {
            return { ...s, isLoading: false };
          }
          return { ...s, isAuthenticated: true };
        });
        
        // Load profile from Supabase
        loadProfileFromSupabase(
          userId,
          session.user.email || '',
          session.user.user_metadata?.name || session.user.email?.split('@')[0] || '',
          session.user.created_at || new Date().toISOString()
        );
      } else {
        // No session - user is not logged in, stop loading
        setState(s => ({ ...s, isLoading: false }));
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Initialize tracking
  useEffect(() => {
    initTracking();
  }, []);

  // Update tracking view
  useEffect(() => {
    setCurrentView(state.currentView);
  }, [state.currentView]);

  // Clean up sessions older than 1 month and persist to localStorage
  useEffect(() => {
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    
    const filteredSessions = state.completedSessions.filter(session => {
      const sessionDate = new Date(session.completedAt);
      return sessionDate >= oneMonthAgo;
    });

    // Only update if sessions were actually filtered out
    if (filteredSessions.length !== state.completedSessions.length) {
      setState(s => ({ ...s, completedSessions: filteredSessions }));
    }
  }, []);

  // Clean up meal entries: keep only today's and last 30 days for history
  useEffect(() => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    const oneMonthAgoStr = oneMonthAgo.toISOString().split('T')[0];

    const filteredMeals = state.mealEntries.filter(meal => {
      // Keep meals from today and within the last 30 days
      return meal.date >= oneMonthAgoStr;
    });

    // Only update if meals were actually filtered out
    if (filteredMeals.length !== state.mealEntries.length) {
      setState(s => ({ ...s, mealEntries: filteredMeals }));
    }
  }, []);

  // Persist to safe storage - user-specific data (cache only)
  useEffect(() => {
    if (state.userProfile?.id) {
      const userId = state.userProfile.id;
      
      // Save user profile to user-specific key
      safeSaveStorage(`fitapp_profile_${userId}`, state.userProfile);
      safeSaveStorage('fitapp_current_user', state.userProfile);
      
      // Save user-specific data
      saveUserData(userId, {
        programs: state.programs,
        mealEntries: state.mealEntries,
        nutritionTargets: state.nutritionTargets,
        customExercises: state.customExercises,
        customFoods: state.customFoods,
        completedSessions: state.completedSessions,
      });
    }
  }, [state.userProfile, state.programs, state.mealEntries, state.nutritionTargets, state.customExercises, state.customFoods, state.completedSessions]);

  // Validate session - check if we have a real Supabase session
  const validateSession = async (): Promise<boolean> => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        // No session - redirect to auth
        toast.error('Tu sesión expiró. Por favor, inicia sesión de nuevo.');
        setState(s => ({
          ...s,
          isAuthenticated: false,
          userProfile: null,
          currentView: 'auth',
          currentTab: 'home',
        }));
        return false;
      }
      return true;
    } catch (err) {
      console.error('Error validating session:', err);
      return false;
    }
  };

  // Auth actions - now return AuthResult for better error handling
  const login = async (email: string, password: string): Promise<AuthResult> => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error('Login error:', error.message);
        
        // Return specific error messages
        if (error.message.includes('Invalid login credentials')) {
          return { ok: false, error: 'Correo o contraseña incorrectos' };
        }
        if (error.message.includes('Email not confirmed')) {
          return { ok: false, error: 'Tu correo no está confirmado. Revisa tu bandeja de entrada o solicita un nuevo correo de confirmación.' };
        }
        if (error.message.includes('Too many requests') || error.message.includes('rate limit')) {
          return { ok: false, error: 'Demasiados intentos. Por favor, espera unos minutos antes de intentar de nuevo.' };
        }
        return { ok: false, error: error.message };
      }

      if (data.user && data.session) {
        const userId = data.user.id;
        regenerateSessionId();
        
        // For login, ALWAYS go to dashboard - never show onboarding
        // Onboarding is only for new signups
        // Load user data and profile will be handled by onAuthStateChange
        track('login', { email }, { table: 'Users', recordHint: email });
        return { ok: true };
      }
      return { ok: false, error: 'No se pudo iniciar sesión' };
    } catch (err: any) {
      console.error('Login exception:', err);
      return { ok: false, error: err.message || 'Error al iniciar sesión' };
    }
  };

  const signup = async (email: string, password: string, name: string): Promise<AuthResult> => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            name: name,
          },
        },
      });

      if (error) {
        console.error('Signup error:', error.message);
        // Check if user already exists
        if (error.message.includes('already registered') || error.message.includes('already exists')) {
          return { ok: false, error: 'Este correo ya está registrado. Inicia sesión en su lugar.' };
        }
        // Check for weak password
        if (error.message.includes('weak') || error.message.includes('easy to guess')) {
          return { ok: false, error: 'La contraseña es muy débil. Usa al menos 8 caracteres con: mayúsculas (A-Z), minúsculas (a-z), números (0-9) y símbolos (!@#$%^&*).' };
        }
        return { ok: false, error: error.message };
      }

      // IMPORTANT: Check if this is a repeated signup (email already exists)
      // Supabase returns a user object but with identities array empty ONLY for repeated signups
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        return { ok: false, error: 'Este correo ya está registrado. Inicia sesión en su lugar.' };
      }

      // Check if we have a session - if not, try to sign in automatically
      if (data.user && !data.session) {
        console.log('No session after signup, attempting auto-login...');
        const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        
        if (loginError) {
          if (loginError.message.includes('Email not confirmed')) {
            return { ok: false, error: 'Tu cuenta fue creada pero necesitas confirmar tu correo. Revisa tu bandeja de entrada o pide al administrador que desactive la confirmación de email.' };
          }
          return { ok: false, error: 'Cuenta creada pero no se pudo iniciar sesión automáticamente. Por favor, inicia sesión manualmente.' };
        }
        
        if (loginData.user && loginData.session) {
          // Successfully logged in after signup
          const userId = loginData.user.id;
          regenerateSessionId();
          
          const profile: UserProfile = {
            id: userId,
            email,
            name,
            age: 0,
            weight: 0,
            height: 0,
            experience: 'beginner',
            goal: 'maintain',
            subscription: 'free',
            createdAt: new Date().toISOString(),
          };
          
          localStorage.setItem(`fitapp_profile_${userId}`, JSON.stringify(profile));
          localStorage.setItem('fitapp_current_user', JSON.stringify(profile));
          
          setState(s => ({ 
            ...s, 
            isAuthenticated: true, 
            userProfile: profile, 
            currentView: 'onboarding',
            programs: [],
            customExercises: [],
            completedSessions: [],
            mealEntries: [],
            customFoods: [],
            nutritionTargets: defaultNutritionTargets,
          }));
          
          track('signup', { email, name }, { table: 'Users', recordHint: email });
          return { ok: true };
        }
      }

      // For new signups with session (auto-confirm enabled)
      if (data.user && data.session) {
        const userId = data.user.id;
        regenerateSessionId();
        
        const profile: UserProfile = {
          id: userId,
          email,
          name,
          age: 0,
          weight: 0,
          height: 0,
          experience: 'beginner',
          goal: 'maintain',
          subscription: 'free',
          createdAt: new Date().toISOString(),
        };
        
        // Save profile to user-specific storage
        localStorage.setItem(`fitapp_profile_${userId}`, JSON.stringify(profile));
        localStorage.setItem('fitapp_current_user', JSON.stringify(profile));
        
        // If we have a session, user is authenticated
        setState(s => ({ 
          ...s, 
          isAuthenticated: true, 
          userProfile: profile, 
          currentView: 'onboarding',
          programs: [],
          customExercises: [],
          completedSessions: [],
          mealEntries: [],
          customFoods: [],
          nutritionTargets: defaultNutritionTargets,
        }));
        
        track('signup', { email, name }, { table: 'Users', recordHint: email });
        return { ok: true };
      }
      
      return { ok: false, error: 'No se pudo completar el registro' };
    } catch (err: any) {
      console.error('Signup exception:', err);
      return { ok: false, error: err.message || 'Error al registrarse' };
    }
  };

  const logout = async () => {
    const email = state.userProfile?.email || getUserId();
    track('logout', {}, { table: 'Users', recordHint: email });
    
    await supabase.auth.signOut();
    
    regenerateSessionId();
    
    // Only clear the current user reference - keep user-specific data in localStorage
    // This allows each user to maintain their own data when they log back in
    localStorage.removeItem('fitapp_current_user');
    
    // Also clean up old format keys if they exist
    localStorage.removeItem('fitapp_user_profile');
    localStorage.removeItem('fitapp_programs');
    localStorage.removeItem('fitapp_meals');
    localStorage.removeItem('fitapp_nutrition_targets');
    localStorage.removeItem('fitapp_custom_exercises');
    localStorage.removeItem('fitapp_custom_foods');
    localStorage.removeItem('fitapp_completed_sessions');
    
    // Reset to initial state
    setState({
      isAuthenticated: false,
      isLoading: false,
      userProfile: null,
      currentView: 'auth',
      currentTab: 'home',
      viewHistory: [],
      programs: [],
      customExercises: [],
      activeSession: null,
      completedSessions: [],
      nutritionTargets: defaultNutritionTargets,
      mealEntries: [],
      customFoods: [],
      pendingMealType: null,
      selectedProgramId: null,
      selectedWorkoutId: null,
    });
  };

  const completeOnboarding = async (profileData: Partial<UserProfile>) => {
    const updatedProfile = { ...state.userProfile!, ...profileData };
    const userId = updatedProfile.id;
    
    // Update local state immediately - show dashboard
    setState(s => ({ 
      ...s, 
      userProfile: updatedProfile, 
      currentView: 'dashboard',
      currentTab: 'home',
    }));
    
    // Save to localStorage
    localStorage.setItem(`fitapp_profile_${userId}`, JSON.stringify(updatedProfile));
    localStorage.setItem('fitapp_current_user', JSON.stringify(updatedProfile));
    
    // Create or update the profile in Supabase with onboarding_completed = true
    try {
      const { error: upsertError } = await supabase
        .from('profiles')
        .upsert({
          id: userId,
          email: updatedProfile.email,
          name: updatedProfile.name,
          age: profileData.age,
          weight: profileData.weight,
          height: profileData.height,
          experience: profileData.experience,
          goal: profileData.goal,
          training_days: profileData.trainingDays,
          focus_areas: profileData.focusAreas,
          lifestyle: profileData.lifestyle,
          onboarding_completed: true, // Mark onboarding as completed
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'id',
        });
      
      if (upsertError) {
        console.error('Error saving profile:', upsertError);
        toast.error('Error al guardar el perfil. Tus datos se guardaron localmente.');
      }
    } catch (err) {
      console.error('Error in completeOnboarding profile save:', err);
    }
    
    // Generate personalized workout program based on user answers
    let programGenerated = false;
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData?.session?.access_token) {
        console.log('Generating program for user:', updatedProfile.name);
        
        const response = await supabase.functions.invoke('generate-program', {
          body: {
            userProfile: {
              name: updatedProfile.name,
              age: profileData.age,
              weight: profileData.weight,
              height: profileData.height,
              experience: profileData.experience,
              goal: profileData.goal,
              trainingDays: profileData.trainingDays,
              focusAreas: profileData.focusAreas,
            },
          },
        });
        
        console.log('Generate program response:', response);
        
        if (response.error) {
          console.error('Error from generate-program:', response.error);
          toast.error('No se pudo generar la rutina con IA. Se creará una rutina básica.');
        } else if (response.data?.program) {
          const program = response.data.program;
          const newProgram: Program = {
            id: newId(),
            name: program.name || 'Mi Rutina Personalizada',
            description: program.description || 'Programa generado según tus objetivos',
            createdAt: new Date().toISOString(),
            isActive: true,
            workouts: (program.workouts || []).map((w: any, idx: number) => ({
              id: newId(),
              name: w.name || `Día ${idx + 1}`,
              exercises: (w.exercises || []).map((e: any) => ({
                id: newId(),
                exerciseId: e.exerciseId,
                sets: e.sets || 3,
                reps: e.reps || '10-12',
                weight: e.weight || 0,
                notes: e.notes || '',
              })),
            })),
          };
          
          // Add program to state and sync
          setState(s => ({ ...s, programs: [newProgram] }));
          await syncCreateProgram(newProgram, userId);
          
          // Set as active program
          await syncSetActiveProgram(newProgram.id, userId);
          
          console.log('Generated program successfully:', newProgram.name);
          toast.success('¡Tu rutina personalizada ha sido creada!');
          programGenerated = true;
        } else {
          console.error('No program in response:', response.data);
        }
      } else {
        console.error('No session for program generation');
      }
    } catch (err) {
      console.error('Error generating program:', err);
    }
    
    // If program generation failed, create a fallback basic program
    if (!programGenerated) {
      try {
        const trainingDays = profileData.trainingDays || 3;
        const fallbackProgram: Program = {
          id: newId(),
          name: 'Mi Rutina Inicial',
          description: 'Programa básico para comenzar tu entrenamiento',
          createdAt: new Date().toISOString(),
          isActive: true,
          workouts: Array.from({ length: trainingDays }, (_, idx) => ({
            id: newId(),
            name: `Día ${idx + 1}`,
            exercises: [],
          })),
        };
        
        setState(s => ({ ...s, programs: [fallbackProgram] }));
        await syncCreateProgram(fallbackProgram, userId);
        await syncSetActiveProgram(fallbackProgram.id, userId);
        
        toast.info('Se creó una rutina básica. Puedes personalizarla agregando ejercicios.');
      } catch (err) {
        console.error('Error creating fallback program:', err);
      }
    }
    
    track('onboarding_complete', { 
      ...profileData,
      email: updatedProfile.email,
      name: updatedProfile.name,
    }, { table: 'Users', recordHint: updatedProfile.email });
  };

  // Navigation - helper to sync view + tab
  const setView = (view: View) => {
    const newTab = getTabFromView(view, state.currentTab);
    setState(s => ({ 
      ...s, 
      currentView: view,
      currentTab: newTab,
    }));
  };

  // Navigation
  const navigate = (view: View) => {
    const newTab = getTabFromView(view, state.currentTab);
    setState(s => ({ 
      ...s, 
      currentView: view,
      currentTab: newTab,
      viewHistory: [...s.viewHistory, s.currentView] 
    }));
  };

  const goBack = () => {
    setState(s => {
      const history = [...s.viewHistory];
      const previousView = history.pop() || 'dashboard';
      const previousTab = getTabFromView(previousView, s.currentTab);
      return { 
        ...s, 
        currentView: previousView, 
        currentTab: previousTab,
        viewHistory: history 
      };
    });
  };

  const setTab = (tab: TabId) => {
    const viewMap: Record<TabId, View> = {
      home: 'dashboard',
      programs: 'programs',
      start: 'dashboard',
      nutrition: 'nutrition',
      profile: 'profile',
    };
    setState(s => ({ 
      ...s, 
      currentTab: tab, 
      currentView: viewMap[tab],
      viewHistory: [] 
    }));
  };


  // Program actions
  const createProgram = async (program: Omit<Program, 'id' | 'createdAt' | 'isActive'>) => {
    const newProgram: Program = {
      ...program,
      id: newId(),
      createdAt: new Date().toISOString(),
      isActive: false,
      // Ensure workouts and exercises have valid UUIDs
      workouts: program.workouts.map(w => ({
        ...w,
        id: w.id && w.id.includes('-') && w.id.length === 36 ? w.id : newId(),
        exercises: w.exercises.map(e => ({
          ...e,
          id: e.id && e.id.includes('-') && e.id.length === 36 ? e.id : newId(),
        })),
      })),
    };
    setState(s => ({ ...s, programs: [...s.programs, newProgram] }));
    
    // Sync to Supabase
    if (state.userProfile?.id) {
      syncCreateProgram(newProgram, state.userProfile.id);
    }
    
    track('program_created', { 
      programId: newProgram.id, 
      name: newProgram.name,
      description: newProgram.description,
    }, { table: 'Programs', recordHint: newProgram.id });
  };

  const updateProgram = (id: string, updates: Partial<Program>) => {
    setState(s => ({
      ...s,
      programs: s.programs.map(p => p.id === id ? { ...p, ...updates } : p),
    }));
    
    // Sync to Supabase
    syncUpdateProgram(id, updates);
    
    // Track each field update
    Object.entries(updates).forEach(([field, value]) => {
      track('program_updated', { programId: id, field, value }, { table: 'Programs', recordHint: id });
    });
  };

  const deleteProgram = (id: string) => {
    setState(s => ({ ...s, programs: s.programs.filter(p => p.id !== id) }));
    
    // Sync to Supabase
    syncDeleteProgram(id);
  };

  const setActiveProgram = (id: string) => {
    setState(s => ({
      ...s,
      programs: s.programs.map(p => ({ ...p, isActive: p.id === id })),
    }));
    
    // Sync to Supabase
    if (state.userProfile?.id) {
      syncSetActiveProgram(id, state.userProfile.id);
    }
    
    track('program_set_active', { programId: id }, { table: 'Programs', recordHint: id });
  };

  const duplicateProgram = (id: string) => {
    const program = state.programs.find(p => p.id === id);
    if (program) {
      createProgram({
        name: `${program.name} (copia)`,
        description: program.description,
        workouts: program.workouts.map(w => ({
          ...w,
          id: newId(),
          exercises: w.exercises.map(e => ({ ...e, id: newId() })),
        })),
      });
    }
  };

  // Workout actions
  const addWorkout = (programId: string, workout: { name: string }) => {
    const program = state.programs.find(p => p.id === programId);
    const sortOrder = program ? program.workouts.length : 0;
    const newWorkout = { id: newId(), name: workout.name, exercises: [] };
    
    setState(s => ({
      ...s,
      programs: s.programs.map(p => 
        p.id === programId 
          ? { ...p, workouts: [...p.workouts, newWorkout] }
          : p
      ),
    }));
    
    // Sync to Supabase
    syncCreateWorkout(programId, newWorkout, sortOrder);
    
    track('workout_created', { 
      programId, 
      workoutId: newWorkout.id, 
      name: workout.name,
      day: sortOrder + 1,
    }, { table: 'Workouts', recordHint: newWorkout.id });
  };

  const updateWorkout = (programId: string, workoutId: string, updates: any) => {
    setState(s => ({
      ...s,
      programs: s.programs.map(p => 
        p.id === programId 
          ? { ...p, workouts: p.workouts.map(w => w.id === workoutId ? { ...w, ...updates } : w) }
          : p
      ),
    }));
    
    // Sync to Supabase (only name updates, not exercise array)
    if (updates.name) {
      syncUpdateWorkout(workoutId, updates);
    }
    
    // Track name/day changes, not exercise array updates
    if (updates.name || updates.day) {
      Object.entries(updates).forEach(([field, value]) => {
        if (field !== 'exercises') {
          track('workout_updated', { programId, workoutId, field, value }, { table: 'Workouts', recordHint: workoutId });
        }
      });
    }
  };

  const deleteWorkout = (programId: string, workoutId: string) => {
    setState(s => ({
      ...s,
      programs: s.programs.map(p => 
        p.id === programId 
          ? { ...p, workouts: p.workouts.filter(w => w.id !== workoutId) }
          : p
      ),
    }));
    
    // Sync to Supabase
    syncDeleteWorkout(workoutId);
  };

  // Exercise actions
  const addExerciseToWorkout = (programId: string, workoutId: string, exercise: any) => {
    const newExercise = { ...exercise, id: newId() };
    const exerciseData = [...exerciseLibrary, ...state.customExercises].find(e => e.id === exercise.exerciseId);
    
    // Get sort order
    const program = state.programs.find(p => p.id === programId);
    const workout = program?.workouts.find(w => w.id === workoutId);
    const sortOrder = workout?.exercises.length || 0;
    
    setState(s => ({
      ...s,
      programs: s.programs.map(p => 
        p.id === programId 
          ? { 
              ...p, 
              workouts: p.workouts.map(w => 
                w.id === workoutId 
                  ? { ...w, exercises: [...w.exercises, newExercise] }
                  : w
              ) 
            }
          : p
      ),
    }));
    
    // Sync to Supabase
    syncAddExerciseToWorkout(workoutId, newExercise, sortOrder);
    
    track('exercise_added_to_workout', { 
      programId, 
      workoutId, 
      exerciseId: exercise.exerciseId,
      exerciseName: exerciseData?.name || '',
      muscle: exerciseData?.muscleGroup || '',
    }, { table: 'Workouts', recordHint: workoutId });
  };

  const removeExerciseFromWorkout = (programId: string, workoutId: string, exerciseId: string) => {
    setState(s => ({
      ...s,
      programs: s.programs.map(p => 
        p.id === programId 
          ? { 
              ...p, 
              workouts: p.workouts.map(w => 
                w.id === workoutId 
                  ? { ...w, exercises: w.exercises.filter(e => e.id !== exerciseId) }
                  : w
              ) 
            }
          : p
      ),
    }));
    
    // Sync to Supabase
    syncRemoveExerciseFromWorkout(exerciseId);
    
    track('exercise_removed_from_workout', { programId, workoutId, exerciseId }, { table: 'Workouts', recordHint: workoutId });
  };

  const addCustomExercise = (exercise: Omit<Exercise, 'id' | 'isCustom'>) => {
    const newExercise: Exercise = { ...exercise, id: newId(), isCustom: true };
    setState(s => ({ ...s, customExercises: [...s.customExercises, newExercise] }));
    
    // Sync to Supabase
    if (state.userProfile?.id) {
      syncAddCustomExercise(newExercise, state.userProfile.id);
    }
  };

  // Session actions
  const startWorkout = (workoutId: string, programId?: string) => {
    const program = state.programs.find(p => p.id === programId || p.workouts.some(w => w.id === workoutId));
    const workout = program?.workouts.find(w => w.id === workoutId);
    
    if (!workout) return;

    // CRITICAL: Clear any existing active session before starting a new one
    // This prevents old sessions from being reused when starting a different workout
    safeRemoveItem('bodestat_active_session');

    // Find the last completed session for this workout to pre-fill weights
    // IMPORTANT: Also check sessions by exercise to get best available data
    console.log('[startWorkout] Looking for previous session data, completedSessions count:', state.completedSessions.length);
    
    const lastSessionForWorkout = state.completedSessions
      .filter(s => s.workoutId === workoutId)
      .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())[0];
    
    console.log('[startWorkout] Last session for this workout:', lastSessionForWorkout?.id || 'none');

    // Helper to get last weight/reps for an exercise from ANY previous session (not just this workout)
    const getLastWeightAndReps = (exerciseId: string): { weight: number; reps: number } | null => {
      // First try from the last session of this specific workout
      if (lastSessionForWorkout) {
        const exerciseData = lastSessionForWorkout.exercises.find(e => e.exerciseId === exerciseId);
        if (exerciseData && exerciseData.sets.length > 0) {
          const completedSets = exerciseData.sets.filter(s => s.completed && s.weight > 0);
          if (completedSets.length > 0) {
            const lastSet = completedSets[completedSets.length - 1];
            console.log(`[startWorkout] Found weight for ${exerciseId} in workout session:`, lastSet.weight);
            return { weight: lastSet.weight, reps: lastSet.reps };
          }
        }
      }
      
      // If not found, search in ALL completed sessions for this exercise
      const sessionsWithExercise = state.completedSessions
        .filter(s => s.exercises.some(e => e.exerciseId === exerciseId))
        .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
      
      for (const session of sessionsWithExercise) {
        const exerciseData = session.exercises.find(e => e.exerciseId === exerciseId);
        if (exerciseData && exerciseData.sets.length > 0) {
          const completedSets = exerciseData.sets.filter(s => s.completed && s.weight > 0);
          if (completedSets.length > 0) {
            const lastSet = completedSets[completedSets.length - 1];
            console.log(`[startWorkout] Found weight for ${exerciseId} in other session:`, lastSet.weight);
            return { weight: lastSet.weight, reps: lastSet.reps };
          }
        }
      }
      
      console.log(`[startWorkout] No previous weight found for ${exerciseId}`);
      return null;
    };

    // Build routine-like object for useWorkoutSession to consume
    // Include program_id for proper tracking after completion
    const routineData = {
      id: workoutId,
      name: workout.name,
      user_id: state.userProfile?.id || '',
      program_id: program?.id, // Important: Track which program this workout belongs to
      target_mode: 'routine' as const,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      exercises: workout.exercises.map((ex, index) => {
        const exerciseInfo = getAllExercises().find(e => e.id === ex.exerciseId);
        const lastData = getLastWeightAndReps(ex.exerciseId);
        return {
          id: newId(),
          routine_id: workoutId,
          user_id: state.userProfile?.id || '',
          exercise_id: ex.exerciseId,
          exercise_name: exerciseInfo?.name || 'Ejercicio',
          muscle_group: exerciseInfo?.muscleGroup,
          equipment: exerciseInfo?.equipment,
          position: index,
          default_sets: ex.sets || 3,
          default_reps: ex.reps || '10',
          default_weight: lastData?.weight || ex.weight || 0,
          // Store last performance for display in UI
          last_performance: lastData ? { weight: lastData.weight, reps: lastData.reps } : null,
          created_at: new Date().toISOString(),
        };
      }),
    };

    // Store routine data in localStorage for useWorkoutSession to pick up
    safeSaveStorage('bodestat_pending_routine', routineData);

    // Navigate to new session view
    setState(s => ({ ...s, currentView: 'new-active-session' }));
    
    track('workout_start', { 
      workoutId, 
      programId: program?.id, 
      workoutName: workout.name,
      usedPreviousWeights: !!lastSessionForWorkout,
    }, { table: 'Sessions', recordHint: workoutId });
  };

  const startFreeSession = () => {
    const session: WorkoutSession = {
      id: newId(),
      workoutId: 'free',
      startedAt: new Date().toISOString(),
      exercises: [],
    };
    setState(s => ({ ...s, activeSession: session, currentView: 'active-session' }));
    track('workout_start', { 
      workoutId: 'free', 
      workoutName: 'Sesión libre',
      sessionId: session.id,
    }, { table: 'Sessions', recordHint: session.id });
  };

  const toggleSet = (exerciseLogId: string, setId: string) => {
    if (!state.activeSession) return;
    
    // Find the set to get its current state
    const exerciseLog = state.activeSession.exercises.find(ex => ex.id === exerciseLogId);
    const set = exerciseLog?.sets.find(s => s.id === setId);
    
    setState(s => ({
      ...s,
      activeSession: {
        ...s.activeSession!,
        exercises: s.activeSession!.exercises.map(ex =>
          ex.id === exerciseLogId
            ? {
                ...ex,
                sets: ex.sets.map(s =>
                  s.id === setId ? { ...s, completed: !s.completed } : s
                ),
              }
            : ex
        ),
      },
    }));
    
    track('set_toggled', { 
      workoutId: state.activeSession.workoutId,
      exerciseId: exerciseLog?.exerciseId,
      setIndex: set?.setNumber,
      completed: !set?.completed,
      weight: set?.weight,
      reps: set?.reps,
    }, { table: 'Sessions', recordHint: state.activeSession.id });
  };

  const updateSetLog = (exerciseLogId: string, setId: string, updates: { weight?: number; reps?: number }) => {
    if (!state.activeSession) return;
    
    setState(s => ({
      ...s,
      activeSession: {
        ...s.activeSession!,
        exercises: s.activeSession!.exercises.map(ex =>
          ex.id === exerciseLogId
            ? {
                ...ex,
                sets: ex.sets.map(set =>
                  set.id === setId ? { ...set, ...updates } : set
                ),
              }
            : ex
        ),
      },
    }));
  };

  const completeSession = () => {
    if (!state.activeSession) return;
    
    const totalExercises = state.activeSession.exercises.length;
    const totalSetsCompleted = state.activeSession.exercises.flatMap(e => e.sets).filter(s => s.completed).length;
    
    // Save completed session for stats
    const completedSession: CompletedSession = {
      id: state.activeSession.id,
      workoutId: state.activeSession.workoutId,
      programId: state.activeSession.programId,
      startedAt: state.activeSession.startedAt,
      completedAt: new Date().toISOString(),
      exercises: state.activeSession.exercises.map(ex => ({
        exerciseId: ex.exerciseId,
        sets: ex.sets.filter(s => s.completed).map(s => ({
          setNumber: s.setNumber,
          weight: s.weight,
          reps: s.reps,
          completed: s.completed,
        })),
      })),
    };
    
    track('session_completed', { 
      workoutId: state.activeSession.workoutId,
      totalExercises,
      totalSetsCompleted,
    }, { table: 'Sessions', recordHint: state.activeSession.id });
    
    // Check if session already exists to prevent duplicates
    const sessionExists = state.completedSessions.some(s => s.id === completedSession.id);
    
    // Sync to Supabase (uses upsert to prevent duplicates)
    if (state.userProfile?.id) {
      syncCreateCompletedSession(completedSession, state.userProfile.id);
    }
    
    setState(s => ({ 
      ...s, 
      activeSession: null, 
      currentView: 'dashboard',
      currentTab: 'home',
      viewHistory: [],
      completedSessions: sessionExists 
        ? s.completedSessions 
        : [...s.completedSessions, completedSession],
    }));
  };

  // Nutrition actions
  const logMeal = (entry: Omit<MealEntry, 'id'>) => {
    const newEntry = { ...entry, id: newId() };
    const food = [...foodDatabase, ...state.customFoods].find(f => f.id === entry.foodId);
    
    // Optimistic update
    setState(s => ({ ...s, mealEntries: [...s.mealEntries, newEntry] }));
    
    // Sync to Supabase
    if (state.userProfile?.id) {
      syncCreateMealEntry(newEntry, state.userProfile.id);
    }
    
    track('meal_logged', { 
      mealId: newEntry.id, 
      name: food?.name || '',
      calories: food ? food.calories * entry.quantity : 0,
      protein: food ? food.protein * entry.quantity : 0,
      carbs: food ? food.carbs * entry.quantity : 0,
      fat: food ? food.fat * entry.quantity : 0,
      foodsCount: 1,
    }, { table: 'Meals', recordHint: newEntry.id });
  };

  const deleteMeal = (id: string) => {
    // Optimistic update
    setState(s => ({ ...s, mealEntries: s.mealEntries.filter(m => m.id !== id) }));
    
    // Sync to Supabase
    if (state.userProfile?.id) {
      syncDeleteMealEntry(id, state.userProfile.id);
    }
    
    track('meal_deleted', { mealId: id }, { table: 'Meals', recordHint: id });
  };

  const updateNutritionTargets = (targets: NutritionTargets) => {
    // Optimistic update
    setState(s => ({ ...s, nutritionTargets: targets }));
    
    // Sync to Supabase
    if (state.userProfile?.id) {
      syncUpsertNutritionTargets(targets, state.userProfile.id);
    }
    
    const recordHint = state.userProfile?.email || getUserId();
    track('nutrition_target_updated', { 
      calories: targets.calories,
      protein: targets.protein,
      carbs: targets.carbs,
      fat: targets.fat,
    }, { table: 'Meals', recordHint });
  };

  const addCustomFood = (food: Omit<Food, 'id' | 'isCustom'>) => {
    const newFood: Food = { ...food, id: newId(), isCustom: true };
    
    // Optimistic update
    setState(s => ({ ...s, customFoods: [...s.customFoods, newFood] }));
    
    // Sync to Supabase
    if (state.userProfile?.id) {
      syncCreateCustomFood(newFood, state.userProfile.id);
    }
  };

  // Profile actions
  const updateProfile = (updates: Partial<UserProfile>) => {
    setState(s => ({
      ...s,
      userProfile: s.userProfile ? { ...s.userProfile, ...updates } : null,
    }));
  };

  // Helpers
  const getExerciseById = (id: string) => {
    return exerciseLibrary.find(e => e.id === id) || state.customExercises.find(e => e.id === id);
  };

  const getFoodById = (id: string) => {
    return foodDatabase.find(f => f.id === id) || state.customFoods.find(f => f.id === id);
  };

  const getAllExercises = () => [...exerciseLibrary, ...state.customExercises];
  
  const getAllFoods = () => [...foodDatabase, ...state.customFoods];

  const getTodaysMeals = () => {
    const today = new Date().toISOString().split('T')[0];
    return state.mealEntries.filter(m => m.date === today);
  };

  const getTodaysNutrition = () => {
    const meals = getTodaysMeals();
    return meals.reduce((acc, meal) => {
      const food = getFoodById(meal.foodId);
      if (food) {
        acc.calories += food.calories * meal.quantity;
        acc.protein += food.protein * meal.quantity;
        acc.carbs += food.carbs * meal.quantity;
        acc.fat += food.fat * meal.quantity;
      }
      return acc;
    }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
  };

  const getActiveProgram = () => state.programs.find(p => p.isActive);

  const getTodaysWorkout = () => {
    const activeProgram = getActiveProgram();
    if (!activeProgram || activeProgram.workouts.length === 0) return null;
    
    // Get today's date in local timezone
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    
    console.log('[getTodaysWorkout] Active program:', activeProgram.id, activeProgram.name);
    console.log('[getTodaysWorkout] Total completed sessions:', state.completedSessions.length);
    
    // Get all sessions for this program sorted by date (most recent first)
    const programSessions = state.completedSessions
      .filter(s => s.programId === activeProgram.id)
      .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
    
    console.log('[getTodaysWorkout] Sessions for this program:', programSessions.length);
    
    // If no sessions yet, start with the first workout
    if (programSessions.length === 0) {
      console.log('[getTodaysWorkout] No sessions yet, showing first workout');
      return { 
        workout: activeProgram.workouts[0], 
        program: activeProgram,
        isCompletedToday: false,
        completedTodayWorkout: null
      };
    }
    
    // Find sessions completed today
    const todaysSessions = programSessions.filter(s => {
      const sessionDate = new Date(s.completedAt);
      const sessionDateStr = `${sessionDate.getFullYear()}-${String(sessionDate.getMonth() + 1).padStart(2, '0')}-${String(sessionDate.getDate()).padStart(2, '0')}`;
      return sessionDateStr === todayStr;
    });
    
    // If user completed a workout today, show the NEXT workout (marked as today's completion done)
    if (todaysSessions.length > 0) {
      // Get the most recent today's session
      const lastTodaySession = todaysSessions[0];
      console.log('[getTodaysWorkout] Last today session workoutId:', lastTodaySession.workoutId);
      console.log('[getTodaysWorkout] Program workout IDs:', activeProgram.workouts.map(w => w.id));
      
      const lastCompletedIndex = activeProgram.workouts.findIndex(w => w.id === lastTodaySession.workoutId);
      console.log('[getTodaysWorkout] Last completed index:', lastCompletedIndex);
      
      // Handle case where workout is not found (shouldn't happen but safety check)
      if (lastCompletedIndex === -1) {
        console.warn('[getTodaysWorkout] Workout not found in program, defaulting to first');
        return { 
          workout: activeProgram.workouts[0], 
          program: activeProgram,
          isCompletedToday: true,
          completedTodayWorkout: null
        };
      }
      
      const completedWorkout = activeProgram.workouts[lastCompletedIndex];
      
      // Calculate next workout index (cycling through)
      const nextIndex = (lastCompletedIndex + 1) % activeProgram.workouts.length;
      const nextWorkout = activeProgram.workouts[nextIndex];
      
      console.log('[getTodaysWorkout] Completed:', completedWorkout.name, '-> Next:', nextWorkout.name);
      
      return { 
        workout: nextWorkout, 
        program: activeProgram,
        isCompletedToday: true,
        completedTodayWorkout: completedWorkout
      };
    }
    
    // No workout completed today - find the next workout based on the last completed
    const lastSession = programSessions[0];
    const lastCompletedIndex = activeProgram.workouts.findIndex(w => w.id === lastSession.workoutId);
    
    // Show the next workout after the last completed one
    const nextIndex = (lastCompletedIndex + 1) % activeProgram.workouts.length;
    const nextWorkout = activeProgram.workouts[nextIndex];
    
    return { 
      workout: nextWorkout, 
      program: activeProgram,
      isCompletedToday: false,
      completedTodayWorkout: null
    };
  };

  // Stats helpers - using real data from completed sessions
  const getCompletedSessions = () => state.completedSessions;
  
  // Add completed session (for new workout session flow)
  // CRITICAL: Sync to DB and update local state atomically
  const addCompletedSession = async (session: CompletedSession) => {
    console.log('[AppContext] addCompletedSession called with:', {
      id: session.id,
      workoutId: session.workoutId,
      programId: session.programId,
      completedAt: session.completedAt,
    });
    
    const userId = state.userProfile?.id;
    if (!userId) {
      console.error('[AppContext] No user ID available, cannot save completed session');
      return;
    }
    
    // Sync to Supabase FIRST
    console.log('[AppContext] Syncing session to Supabase...');
    try {
      const savedId = await syncCreateCompletedSession(session, userId);
      console.log('[AppContext] Supabase sync result:', savedId);
      
      if (!savedId) {
        console.warn('[AppContext] Failed to sync to Supabase, continuing with local state');
      }
    } catch (error) {
      console.error('[AppContext] Error syncing to Supabase:', error);
    }
    
    // Update local state - use callback to get fresh state and avoid duplicates
    setState(prevState => {
      // Check for duplicates using the fresh state from callback
      const sessionExistsById = prevState.completedSessions.some(cs => cs.id === session.id);
      if (sessionExistsById) {
        console.log('[AppContext] Session already exists in state, skipping:', session.id);
        return prevState;
      }
      
      console.log('[AppContext] Adding session to local state, new total:', prevState.completedSessions.length + 1);
      
      return {
        ...prevState,
        completedSessions: [...prevState.completedSessions, session],
      };
    });
  };

  const getExerciseHistory = (exerciseId: string) => {
    const history: { date: string; weight: number; reps: number; sets: number }[] = [];
    
    state.completedSessions.forEach(session => {
      const exerciseData = session.exercises.find(e => e.exerciseId === exerciseId);
      if (exerciseData && exerciseData.sets.length > 0) {
        const maxWeight = Math.max(...exerciseData.sets.map(s => s.weight));
        const maxReps = Math.max(...exerciseData.sets.map(s => s.reps));
        history.push({
          date: session.completedAt.split('T')[0],
          weight: maxWeight,
          reps: maxReps,
          sets: exerciseData.sets.length,
        });
      }
    });
    
    return history.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const getExerciseStats = (exerciseId: string) => {
    const history = getExerciseHistory(exerciseId);
    
    if (history.length === 0) {
      return { maxWeight: 0, maxReps: 0, totalVolume: 0, sessions: 0 };
    }
    
    let totalVolume = 0;
    state.completedSessions.forEach(session => {
      const exerciseData = session.exercises.find(e => e.exerciseId === exerciseId);
      if (exerciseData) {
        exerciseData.sets.forEach(s => {
          totalVolume += s.weight * s.reps;
        });
      }
    });
    
    return {
      maxWeight: Math.max(...history.map(h => h.weight)),
      maxReps: Math.max(...history.map(h => h.reps)),
      totalVolume,
      sessions: history.length,
    };
  };

  const getUserStats = () => {
    const sessions = state.completedSessions;
    
    // Count workouts this week
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    
    const workoutsThisWeek = sessions.filter(s => 
      new Date(s.completedAt) >= startOfWeek
    ).length;
    
    // Calculate total volume
    let totalVolume = 0;
    sessions.forEach(session => {
      session.exercises.forEach(ex => {
        ex.sets.forEach(s => {
          totalVolume += s.weight * s.reps;
        });
      });
    });
    
    // Calculate average session time
    let totalSessionTime = 0;
    sessions.forEach(session => {
      const start = new Date(session.startedAt).getTime();
      const end = new Date(session.completedAt).getTime();
      totalSessionTime += (end - start) / (1000 * 60); // in minutes
    });
    const avgSessionTime = sessions.length > 0 ? Math.round(totalSessionTime / sessions.length) : 0;
    
    return {
      totalWorkouts: sessions.length,
      streakDays: calculateStreak(sessions),
      workoutsThisWeek,
      totalVolume,
      avgSessionTime,
    };
  };

  const selectProgram = (id: string | null) => {
    setState(s => ({ ...s, selectedProgramId: id }));
  };

  const selectWorkout = (id: string | null) => {
    setState(s => ({ ...s, selectedWorkoutId: id }));
  };

  // Meal type for passing from NutritionView to FoodLogView
  const setPendingMealType = (mealType: MealType) => {
    setState(s => ({ ...s, pendingMealType: mealType }));
  };

  const clearPendingMealType = () => {
    setState(s => ({ ...s, pendingMealType: null }));
  };

  const value: AppContextType = {
    ...state,
    login,
    signup,
    logout,
    completeOnboarding,
    navigate,
    goBack,
    setTab,
    setView,
    createProgram,
    updateProgram,
    deleteProgram,
    setActiveProgram,
    duplicateProgram,
    addWorkout,
    updateWorkout,
    deleteWorkout,
    addExerciseToWorkout,
    removeExerciseFromWorkout,
    addCustomExercise,
    startWorkout,
    startFreeSession,
    toggleSet,
    updateSetLog,
    completeSession,
    logMeal,
    deleteMeal,
    updateNutritionTargets,
    addCustomFood,
    setPendingMealType,
    clearPendingMealType,
    updateProfile,
    validateSession,
    getExerciseById,
    getFoodById,
    getAllExercises,
    getAllFoods,
    getTodaysMeals,
    getTodaysNutrition,
    getActiveProgram,
    getTodaysWorkout,
    getCompletedSessions,
    addCompletedSession,
    getExerciseHistory,
    getExerciseStats,
    getUserStats,
    selectProgram,
    selectWorkout,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = (): AppContextType => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};
