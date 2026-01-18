import React, { useMemo } from 'react';
import { Calendar, Clock, Dumbbell, ChevronDown, ChevronUp } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { format, differenceInMinutes, isWithinInterval, subMonths, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';

interface WorkoutHistoryProps {
  expanded?: boolean;
  onToggle?: () => void;
}

export const WorkoutHistory: React.FC<WorkoutHistoryProps> = ({ expanded = false, onToggle }) => {
  const { completedSessions, getExerciseById, programs } = useApp();

  // Filter sessions from the last month only
  const recentSessions = useMemo(() => {
    const oneMonthAgo = subMonths(new Date(), 1);
    const now = new Date();

    return completedSessions
      .filter(session => {
        const sessionDate = new Date(session.completedAt);
        return isWithinInterval(sessionDate, { start: oneMonthAgo, end: now });
      })
      .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
  }, [completedSessions]);

  // Group sessions by date using local timezone
  const sessionsByDate = useMemo(() => {
    const grouped: Record<string, typeof recentSessions> = {};
    
    recentSessions.forEach(session => {
      // Parse as ISO and format in local timezone
      const sessionDate = parseISO(session.completedAt);
      const dateKey = format(sessionDate, 'yyyy-MM-dd');
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(session);
    });

    return grouped;
  }, [recentSessions]);

  const getWorkoutName = (workoutId: string, programId?: string) => {
    if (!programId) return 'Sesión libre';
    const program = programs.find(p => p.id === programId);
    if (!program) return 'Entrenamiento';
    const workout = program.workouts.find(w => w.id === workoutId);
    return workout?.name || 'Entrenamiento';
  };

  const getSessionDuration = (startedAt: string, completedAt: string) => {
    const minutes = differenceInMinutes(new Date(completedAt), new Date(startedAt));
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  const getExerciseNames = (exercises: typeof recentSessions[0]['exercises']) => {
    return exercises
      .map(ex => getExerciseById(ex.exerciseId)?.name || 'Ejercicio')
      .slice(0, 3);
  };

  const dateKeys = Object.keys(sessionsByDate).sort((a, b) => b.localeCompare(a));

  if (recentSessions.length === 0) {
    return (
      <FitnessCard className="animate-fade-in">
        <div className="flex items-center justify-between" onClick={onToggle}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center">
              <Calendar className="text-muted-foreground" size={20} />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Historial</h3>
              <p className="text-sm text-muted-foreground">Último mes</p>
            </div>
          </div>
        </div>
        <div className="mt-4 text-center py-6">
          <p className="text-muted-foreground text-sm">No hay entrenamientos registrados este mes</p>
        </div>
      </FitnessCard>
    );
  }

  return (
    <FitnessCard className="animate-fade-in">
      <button 
        className="flex items-center justify-between w-full text-left"
        onClick={onToggle}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Calendar className="text-primary" size={20} />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Historial</h3>
            <p className="text-sm text-muted-foreground">
              {recentSessions.length} {recentSessions.length === 1 ? 'sesión' : 'sesiones'} este mes
            </p>
          </div>
        </div>
        {expanded ? (
          <ChevronUp size={20} className="text-muted-foreground" />
        ) : (
          <ChevronDown size={20} className="text-muted-foreground" />
        )}
      </button>

      {expanded && (
        <div className="mt-4 space-y-4 animate-fade-in">
          {dateKeys.map((dateKey) => {
            const sessions = sessionsByDate[dateKey];
            // Parse date as local time to avoid timezone issues
            const [year, month, day] = dateKey.split('-').map(Number);
            const localDate = new Date(year, month - 1, day);
            const displayDate = format(localDate, "EEEE d 'de' MMMM", { locale: es });

            return (
              <div key={dateKey} className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  {displayDate}
                </p>
                {sessions.map((session, idx) => {
                  const exerciseNames = getExerciseNames(session.exercises);
                  const duration = getSessionDuration(session.startedAt, session.completedAt);
                  const workoutName = getWorkoutName(session.workoutId, session.programId);
                  const totalSets = session.exercises.reduce((acc, ex) => 
                    acc + ex.sets.filter(s => s.completed).length, 0
                  );

                  return (
                    <div 
                      key={session.id}
                      className={cn(
                        "p-3 rounded-xl bg-secondary/50 space-y-2",
                        idx === 0 && "border-l-2 border-primary"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-foreground text-sm">{workoutName}</span>
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Clock size={14} />
                          <span className="text-xs">{duration}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Dumbbell size={12} />
                        <span>{session.exercises.length} ejercicios</span>
                        <span>•</span>
                        <span>{totalSets} series</span>
                      </div>
                      {exerciseNames.length > 0 && (
                        <p className="text-xs text-muted-foreground">
                          {exerciseNames.join(', ')}
                          {session.exercises.length > 3 && ` +${session.exercises.length - 3} más`}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </FitnessCard>
  );
};
