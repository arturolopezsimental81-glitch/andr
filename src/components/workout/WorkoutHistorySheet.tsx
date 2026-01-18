/**
 * Workout History Sheet
 * 
 * Sheet component that shows workout history,
 * opened from the header button in ProgramsView.
 */

import React, { useMemo } from 'react';
import { Calendar, Clock, Dumbbell, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { format, differenceInMinutes, isWithinInterval, subMonths, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';

interface WorkoutHistorySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const WorkoutHistorySheet: React.FC<WorkoutHistorySheetProps> = ({
  open,
  onOpenChange,
}) => {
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

  const calculateVolume = (session: typeof recentSessions[0]) => {
    let volume = 0;
    session.exercises.forEach(ex => {
      ex.sets.forEach(set => {
        volume += set.weight * set.reps;
      });
    });
    return volume;
  };

  const dateKeys = Object.keys(sessionsByDate).sort((a, b) => b.localeCompare(a));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md p-0 overflow-hidden">
        <SheetHeader className="p-4 pb-2 border-b border-border">
          <div className="flex items-center justify-between">
            <SheetTitle className="flex items-center gap-2">
              <Calendar className="text-primary" size={20} />
              Historial de Entrenamientos
            </SheetTitle>
          </div>
          <p className="text-sm text-muted-foreground">
            {recentSessions.length} {recentSessions.length === 1 ? 'sesión' : 'sesiones'} este mes
          </p>
        </SheetHeader>

        <div className="overflow-y-auto h-[calc(100vh-100px)] p-4">
          {recentSessions.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-secondary flex items-center justify-center mb-4">
                <Dumbbell className="text-muted-foreground" size={32} />
              </div>
              <p className="text-muted-foreground">
                No hay entrenamientos registrados este mes
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {dateKeys.map(dateKey => {
                const sessions = sessionsByDate[dateKey];
                // Parse the date key in local timezone
                const displayDate = parseISO(dateKey);
                const isToday = format(new Date(), 'yyyy-MM-dd') === dateKey;
                const isYesterday = format(new Date(Date.now() - 86400000), 'yyyy-MM-dd') === dateKey;

                return (
                  <div key={dateKey}>
                    <h4 className="text-sm font-semibold text-muted-foreground mb-3 sticky top-0 bg-background py-1">
                      {isToday 
                        ? 'Hoy' 
                        : isYesterday 
                          ? 'Ayer' 
                          : format(displayDate, "EEEE d 'de' MMMM", { locale: es })}
                    </h4>
                    <div className="space-y-3">
                      {sessions.map(session => {
                        const exerciseNames = getExerciseNames(session.exercises);
                        const volume = calculateVolume(session);

                        return (
                          <div
                            key={session.id}
                            className="p-4 bg-card rounded-2xl border border-border"
                          >
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <h5 className="font-semibold text-foreground">
                                  {getWorkoutName(session.workoutId, session.programId)}
                                </h5>
                                <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                                  <span className="flex items-center gap-1">
                                    <Clock size={12} />
                                    {getSessionDuration(session.startedAt, session.completedAt)}
                                  </span>
                                  <span>{session.exercises.length} ejercicios</span>
                                  {volume > 0 && (
                                    <span>{volume.toLocaleString()}kg vol.</span>
                                  )}
                                </div>
                              </div>
                            </div>
                            {exerciseNames.length > 0 && (
                              <p className="text-xs text-muted-foreground">
                                {exerciseNames.join(', ')}
                                {session.exercises.length > 3 && ` +${session.exercises.length - 3}`}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};
