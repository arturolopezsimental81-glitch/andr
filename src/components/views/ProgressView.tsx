import React from 'react';
import { TrendingUp, Calendar, Dumbbell, Flame, ChevronRight, BarChart3, AlertCircle } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { cn } from '@/lib/utils';

export const ProgressView: React.FC = () => {
  const { navigate, userProfile, getUserStats, getCompletedSessions } = useApp();

  // Get real stats from user activity
  const stats = getUserStats();
  const completedSessions = getCompletedSessions();
  
  const workoutsGoal = userProfile?.trainingDays || 5;
  const weekProgress = workoutsGoal > 0 ? (stats.workoutsThisWeek / workoutsGoal) * 100 : 0;

  // Calculate weekly volume from real sessions (last 7 days)
  const getWeeklyVolumeData = () => {
    const days = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
    const today = new Date();
    const weekData = days.map((_, i) => {
      const date = new Date(today);
      date.setDate(today.getDate() - (6 - i));
      date.setHours(0, 0, 0, 0);
      const nextDate = new Date(date);
      nextDate.setDate(date.getDate() + 1);
      
      let dayVolume = 0;
      completedSessions.forEach(session => {
        const sessionDate = new Date(session.completedAt);
        if (sessionDate >= date && sessionDate < nextDate) {
          session.exercises.forEach(ex => {
            ex.sets.forEach(s => {
              dayVolume += s.weight * s.reps;
            });
          });
        }
      });
      
      return dayVolume;
    });
    
    const maxVolume = Math.max(...weekData, 1);
    return weekData.map((volume, i) => ({
      day: days[(today.getDay() - 6 + i + 7) % 7],
      volume,
      height: (volume / maxVolume) * 100,
      isToday: i === 6,
    }));
  };

  const weeklyVolumeData = getWeeklyVolumeData();
  const hasData = stats.totalWorkouts > 0;

  // Empty state component
  const EmptyState = () => (
    <div className="text-center py-8">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-secondary flex items-center justify-center mb-4">
        <AlertCircle className="text-muted-foreground" size={28} />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">
        Aún no hay datos
      </h3>
      <p className="text-muted-foreground text-sm">
        Completa tu primera sesión de entrenamiento para ver tu progreso
      </p>
    </div>
  );

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header title="Progreso" showBack />

      <div className="px-4 py-4 space-y-4">
        {/* Weekly Goal Card */}
        <FitnessCard variant="large" className="animate-slide-up">
          <div className="flex items-center gap-6">
            <ProgressRing progress={weekProgress} size={100} strokeWidth={10}>
              <div className="text-center">
                <p className="text-2xl font-bold text-foreground">{stats.workoutsThisWeek}</p>
                <p className="text-xs text-muted-foreground">de {workoutsGoal}</p>
              </div>
            </ProgressRing>
            <div>
              <h2 className="text-lg font-semibold text-foreground mb-1">Esta semana</h2>
              <p className="text-muted-foreground text-sm">
                {workoutsGoal - stats.workoutsThisWeek > 0 
                  ? `Te faltan ${workoutsGoal - stats.workoutsThisWeek} entrenamientos`
                  : stats.workoutsThisWeek > 0 ? '¡Objetivo completado! 🎉' : 'Comienza a entrenar'}
              </p>
            </div>
          </div>
        </FitnessCard>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <FitnessCard className="animate-slide-up stagger-1">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Flame className="text-primary" size={20} />
              </div>
            </div>
            <p className="text-2xl font-bold text-foreground">{stats.streakDays}</p>
            <p className="text-sm text-muted-foreground">Días de racha</p>
          </FitnessCard>

          <FitnessCard className="animate-slide-up stagger-2">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                <Dumbbell className="text-accent" size={20} />
              </div>
            </div>
            <p className="text-2xl font-bold text-foreground">{stats.totalWorkouts}</p>
            <p className="text-sm text-muted-foreground">Entrenamientos totales</p>
          </FitnessCard>

          <FitnessCard className="animate-slide-up stagger-3">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center">
                <TrendingUp className="text-success" size={20} />
              </div>
            </div>
            <p className="text-2xl font-bold text-foreground">
              {stats.totalVolume >= 1000 ? `${(stats.totalVolume / 1000).toFixed(1)}k` : stats.totalVolume}
            </p>
            <p className="text-sm text-muted-foreground">Volumen total (kg)</p>
          </FitnessCard>

          <FitnessCard className="animate-slide-up stagger-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center">
                <Calendar className="text-foreground" size={20} />
              </div>
            </div>
            <p className="text-2xl font-bold text-foreground">{stats.avgSessionTime}</p>
            <p className="text-sm text-muted-foreground">Minutos promedio</p>
          </FitnessCard>
        </div>

        {/* Weekly Volume Chart */}
        <FitnessCard variant="large" className="animate-slide-up stagger-5">
          <h3 className="font-semibold text-foreground mb-4">Volumen semanal</h3>
          {hasData ? (
            <div className="h-40 flex items-end justify-around gap-2">
              {weeklyVolumeData.map((data, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-2">
                  <div 
                    className={cn(
                      "w-full rounded-t-lg transition-all duration-500",
                      data.isToday ? "bg-primary" : "bg-secondary"
                    )}
                    style={{ 
                      height: `${Math.max(data.height, 4)}%`, 
                      animationDelay: `${i * 0.1}s` 
                    }}
                  />
                  <span className="text-xs text-muted-foreground">
                    {data.day}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState />
          )}
        </FitnessCard>

        {/* Exercise Stats Link */}
        <FitnessCard 
          variant="interactive" 
          onClick={() => navigate('exercise-stats')}
          className="animate-slide-up stagger-5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                <BarChart3 className="text-primary" size={24} />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Estadísticas por ejercicio</h3>
                <p className="text-sm text-muted-foreground">Ver progreso detallado</p>
              </div>
            </div>
            <ChevronRight className="text-muted-foreground" size={20} />
          </div>
        </FitnessCard>
      </div>
    </div>
  );
};
