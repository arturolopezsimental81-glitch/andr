import React, { useState } from 'react';
import { Play, TrendingUp, ChevronRight, Dumbbell, Flame, Trophy, Camera, Brain, Sparkles, Loader2, CheckCircle, RotateCcw } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useWorkoutSessionContext } from '@/context/WorkoutSessionContext';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { BodestatLogo } from '@/components/ui/BodestatLogo';
import { toast } from 'sonner';
import { getAuthToken } from '@/hooks/useAuthSession';
import { newId } from '@/lib/uuid';

export const DashboardView: React.FC = () => {
  const { 
    userProfile, 
    getTodaysWorkout, 
    getTodaysNutrition, 
    nutritionTargets,
    navigate,
    getExerciseById,
    createProgram,
    setActiveProgram,
    getCompletedSessions,
  } = useApp();

  // Use the unified session context for starting workouts
  const { startSessionFromWorkout } = useWorkoutSessionContext();

  const [isGenerating, setIsGenerating] = useState(false);
  const [isStartingWorkout, setIsStartingWorkout] = useState(false);

  const todaysWorkout = getTodaysWorkout();
  const nutrition = getTodaysNutrition();
  const calorieProgress = Math.min(100, (nutrition.calories / nutritionTargets.calories) * 100);
  const proteinProgress = Math.min(100, (nutrition.protein / nutritionTargets.protein) * 100);

  // Check if today's workout is already completed - use the flag from getTodaysWorkout
  const isWorkoutCompletedToday = todaysWorkout?.isCompletedToday || false;

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Buenos días';
    if (hour < 18) return 'Buenas tardes';
    return 'Buenas noches';
  };

  const handleCreateWithAI = async () => {
    setIsGenerating(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        throw new Error('Debes iniciar sesión para generar un programa');
      }

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-program`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ userProfile }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Error al generar el programa');
      }

      const data = await response.json();
      
      if (data.program) {
        // Generate unique UUIDs for workouts and exercises
        const programWithIds = {
          name: data.program.name,
          description: data.program.description,
          workouts: data.program.workouts.map((workout: any) => ({
            id: newId(),
            name: workout.name,
            exercises: workout.exercises.map((exercise: any) => ({
              id: newId(),
              exerciseId: exercise.exerciseId,
              sets: exercise.sets,
              reps: exercise.reps,
              weight: exercise.weight || 0,
              notes: exercise.notes || '',
            })),
          })),
        };

        createProgram(programWithIds);
        toast.success('¡Programa creado con IA!', {
          description: `${data.program.name} ha sido añadido a tus programas`,
        });
        navigate('programs');
      }
    } catch (error) {
      console.error('Error generating program:', error);
      toast.error('Error al generar programa', {
        description: error instanceof Error ? error.message : 'Intenta de nuevo más tarde',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header with Logo */}
      <div className="px-4 pt-safe py-4">
        <div className="flex items-center justify-between mb-4">
          <BodestatLogo size="sm" showText />
        </div>
        <p className="text-muted-foreground text-sm">{greeting()}</p>
        <h1 className="text-2xl font-bold text-foreground">{userProfile?.name || 'Usuario'}</h1>
      </div>

      <div className="px-4 space-y-4">
        {/* Completed Today Card - only show if workout was completed today */}
        {isWorkoutCompletedToday && todaysWorkout?.completedTodayWorkout && (
          <FitnessCard variant="large" className="animate-slide-up border-progress/30">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-progress/10">
                  <CheckCircle className="text-progress" size={24} />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Completado hoy</p>
                  <h2 className="text-lg font-semibold text-foreground">
                    {todaysWorkout.completedTodayWorkout.name}
                  </h2>
                </div>
              </div>
              <span className="text-xs font-medium px-2 py-1 rounded-full bg-progress/10 text-progress">
                ✓ Hecho
              </span>
            </div>
            <Button 
              onClick={async () => {
                if (isStartingWorkout) return;
                setIsStartingWorkout(true);
                try {
                  const session = await startSessionFromWorkout({
                    workoutId: todaysWorkout.completedTodayWorkout.id,
                    workoutName: todaysWorkout.completedTodayWorkout.name,
                    exercises: todaysWorkout.completedTodayWorkout.exercises,
                    programId: todaysWorkout.program.id,
                  });
                  if (session) {
                    navigate('new-active-session');
                  }
                } finally {
                  setIsStartingWorkout(false);
                }
              }}
              variant="outline"
              className="w-full h-10 rounded-xl font-medium btn-tap"
              size="sm"
              disabled={isStartingWorkout}
            >
              <RotateCcw size={16} className="mr-2" />
              {isStartingWorkout ? 'Iniciando...' : 'Repetir'}
            </Button>
          </FitnessCard>
        )}

        {/* Today's/Next Workout Card */}
        <FitnessCard variant="large" className="animate-slide-up">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-primary/10">
                <Dumbbell className="text-primary" size={24} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  {isWorkoutCompletedToday ? 'Próxima sesión' : 'Hoy'}
                </p>
                <h2 className="text-lg font-semibold text-foreground">
                  {todaysWorkout ? todaysWorkout.workout.name : 'Sin rutina asignada'}
                </h2>
              </div>
            </div>
            {todaysWorkout && (
              <span className="text-xs font-medium px-2 py-1 rounded-full bg-primary/10 text-primary">
                {todaysWorkout.workout.exercises.length} ejercicios
              </span>
            )}
          </div>

          {todaysWorkout && (
            <div className="space-y-2 mb-4">
              {todaysWorkout.workout.exercises.slice(0, 3).map((ex, i) => {
                const exercise = getExerciseById(ex.exerciseId);
                return (
                  <div key={ex.id} className="flex items-center gap-3 text-sm opacity-0 animate-fade-in" style={{ animationDelay: `${i * 0.1}s`, animationFillMode: 'forwards' }}>
                    <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium bg-secondary text-muted-foreground">
                      {i + 1}
                    </div>
                    <span className="text-foreground">{exercise?.name}</span>
                    <span className="text-muted-foreground ml-auto">{ex.sets}x{ex.reps}</span>
                  </div>
                );
              })}
              {todaysWorkout.workout.exercises.length > 3 && (
                <p className="text-xs text-muted-foreground pl-9">
                  +{todaysWorkout.workout.exercises.length - 3} más
                </p>
              )}
            </div>
          )}

          <Button 
            onClick={async () => {
              if (!todaysWorkout || isStartingWorkout) return;
              setIsStartingWorkout(true);
              try {
                const session = await startSessionFromWorkout({
                  workoutId: todaysWorkout.workout.id,
                  workoutName: todaysWorkout.workout.name,
                  exercises: todaysWorkout.workout.exercises,
                  programId: todaysWorkout.program.id,
                });
                if (session) {
                  navigate('new-active-session');
                }
              } finally {
                setIsStartingWorkout(false);
              }
            }}
            className="w-full h-12 rounded-2xl bg-action hover:bg-action/90 text-action-foreground font-semibold btn-tap"
            disabled={!todaysWorkout || isStartingWorkout}
          >
            <Play size={18} className="mr-2" fill="currentColor" />
            {isStartingWorkout ? 'Iniciando...' : (todaysWorkout ? (isWorkoutCompletedToday ? 'Empezar ahora' : 'Iniciar Rutina') : 'Sin rutina para hoy')}
          </Button>
        </FitnessCard>

        {/* Nutrition Card */}
        <FitnessCard variant="large" className="animate-slide-up stagger-1" onClick={() => navigate('nutrition')}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center">
                <Flame className="text-accent" size={24} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Nutrición</p>
                <h2 className="text-lg font-semibold text-foreground">Hoy</h2>
              </div>
            </div>
            <ChevronRight className="text-muted-foreground" size={20} />
          </div>

          <div className="flex items-center gap-6">
            <ProgressRing progress={calorieProgress} size={80} strokeWidth={8}>
              <div className="text-center">
                <p className="text-lg font-bold text-foreground">{Math.round(nutrition.calories)}</p>
                <p className="text-[10px] text-muted-foreground">kcal</p>
              </div>
            </ProgressRing>

            <div className="flex-1 space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">Proteína</span>
                  <span className="font-medium text-foreground">{Math.round(nutrition.protein)}g / {nutritionTargets.protein}g</span>
                </div>
                <Progress value={proteinProgress} className="h-2" />
              </div>
              <div className="flex gap-4 text-xs text-muted-foreground">
                <span>Carbs: {Math.round(nutrition.carbs)}g</span>
                <span>Grasa: {Math.round(nutrition.fat)}g</span>
              </div>
            </div>
          </div>
        </FitnessCard>

        {/* New Features Row */}
        <div className="grid grid-cols-3 gap-3">
          <FitnessCard variant="interactive" onClick={() => navigate('ranking')} className="animate-slide-up stagger-2">
            <div className="flex flex-col items-center text-center py-2">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-2">
                <Trophy className="text-primary" size={20} />
              </div>
              <p className="font-medium text-foreground text-xs">Ranking</p>
            </div>
          </FitnessCard>

          <FitnessCard variant="interactive" onClick={() => navigate('body-scan')} className="animate-slide-up stagger-3">
            <div className="flex flex-col items-center text-center py-2">
              <div className="w-10 h-10 rounded-xl bg-progress/10 flex items-center justify-center mb-2">
                <Camera className="text-progress" size={20} />
              </div>
              <p className="font-medium text-foreground text-xs">Body Scan</p>
            </div>
          </FitnessCard>

          <FitnessCard variant="interactive" onClick={() => navigate('ai-coach')} className="animate-slide-up stagger-4">
            <div className="flex flex-col items-center text-center py-2">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center mb-2">
                <Brain className="text-accent" size={20} />
              </div>
              <p className="font-medium text-foreground text-xs">AI Coach</p>
            </div>
          </FitnessCard>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-4">
          <FitnessCard 
            variant="interactive" 
            onClick={isGenerating ? undefined : handleCreateWithAI} 
            className="animate-slide-up stagger-5"
          >
            <div className="flex flex-col items-center text-center py-2">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-progress flex items-center justify-center mb-3">
                {isGenerating ? (
                  <Loader2 className="text-white animate-spin" size={24} />
                ) : (
                  <Sparkles className="text-white" size={24} />
                )}
              </div>
              <p className="font-medium text-foreground text-sm">
                {isGenerating ? 'Generando...' : 'Crear con IA'}
              </p>
            </div>
          </FitnessCard>

          <FitnessCard variant="interactive" onClick={() => navigate('progress')} className="animate-slide-up stagger-5">
            <div className="flex flex-col items-center text-center py-2">
              <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center mb-3">
                <TrendingUp className="text-foreground" size={24} />
              </div>
              <p className="font-medium text-foreground text-sm">Progreso</p>
            </div>
          </FitnessCard>
        </div>
      </div>
    </div>
  );
};
