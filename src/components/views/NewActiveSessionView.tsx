/**
 * New Active Session View
 * 
 * Full-featured workout session with drag/drop, rest timer, notifications.
 * Uses the unified WorkoutSessionContext for state.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Check, Timer, Pause, Play, X, MessageSquare, 
  GripVertical, Trash2, Plus, Copy, RotateCcw, 
  Minimize2, RefreshCw, History
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useWorkoutSessionContext } from '@/context/WorkoutSessionContext';
import { useCapacitorNotifications } from '@/hooks/useCapacitorNotifications';
import { useUserSettings } from '@/hooks/useUserSettings';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { WeightInput, RepsInput } from '@/components/workout/WeightInput';
import { ExercisePickerModal } from '@/components/workout/ExercisePickerModal';
import { saveWorkoutSummary } from '@/components/views/WorkoutSummaryView';
import { track } from '@/lib/tracking';
import { cn } from '@/lib/utils';

const REST_PRESETS = [30, 60, 90, 120, 180];

export const NewActiveSessionView: React.FC = () => {
  const { navigate, getAllExercises, addCompletedSession, userProfile } = useApp();
  const allExercises = getAllExercises();
  const { showPastPerformance, setShowPastPerformance } = useUserSettings(userProfile?.id || null);
  // Use the unified session context (single source of truth)
  const {
    activeSession,
    isSaving,
    hasActiveSession,
    formatElapsedTime,
    getSessionStats,
    // Session lifecycle
    cancelSession,
    completeSession,
    minimizeSession,
    // Exercise management
    addExerciseToSession,
    removeExerciseFromSession,
    replaceExerciseInSession,
    reorderSessionExercises,
    // Set management
    updateSet,
    addSet,
    removeSet,
    duplicateSet,
    // Rest timer
    startRestTimer,
    stopRestTimer,
  } = useWorkoutSessionContext();

  const { notifyTimerComplete, notifySessionIncomplete, cancelSessionNotification } = useCapacitorNotifications();

  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [showTimerSettings, setShowTimerSettings] = useState(false);
  const [expandedExercises, setExpandedExercises] = useState<Set<string>>(new Set());
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [replaceExerciseId, setReplaceExerciseId] = useState<string | null>(null);
  const [setNotes, setSetNotes] = useState<Record<string, string>>({});
  const [customMin, setCustomMin] = useState(1);
  const [customSec, setCustomSec] = useState(30);
  
  // Store initial prefilled values from last_performance (captured once when session loads)
  const [initialPrefilledValues, setInitialPrefilledValues] = useState<Record<string, { weight: number; reps: number }>>({});
  
  // Capture initial prefilled values when session first loads
  useEffect(() => {
    if (activeSession && Object.keys(initialPrefilledValues).length === 0) {
      const values: Record<string, { weight: number; reps: number }> = {};
      activeSession.exercises.forEach(exercise => {
        if (exercise.last_performance && exercise.last_performance.weight > 0) {
          values[exercise.id] = {
            weight: exercise.last_performance.weight,
            reps: exercise.last_performance.reps
          };
        }
      });
      if (Object.keys(values).length > 0) {
        setInitialPrefilledValues(values);
      }
    }
  }, [activeSession, initialPrefilledValues]);
  // Show loading while waiting for session (max 600ms to match polling time)
  const [isLoading, setIsLoading] = useState(true);
  
  // Wait for session to appear (from polling in useWorkoutSession)
  useEffect(() => {
    if (activeSession) {
      setIsLoading(false);
      return;
    }
    
    // Give the session hook time to poll and find the pending routine (up to 600ms)
    const timeout = setTimeout(() => setIsLoading(false), 600);
    return () => clearTimeout(timeout);
  }, [activeSession]);

  // Notify when rest timer finishes
  useEffect(() => {
    if (activeSession?.rest_timer?.remaining === 0 && activeSession.rest_timer.duration > 0) {
      notifyTimerComplete();
      // Vibrate if available
      if ('vibrate' in navigator) {
        navigator.vibrate([200, 100, 200]);
      }
    }
  }, [activeSession?.rest_timer?.remaining, activeSession?.rest_timer?.duration, notifyTimerComplete]);

  // Send reminder when app is backgrounded with active session
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && hasActiveSession) {
        notifySessionIncomplete(activeSession?.routine_name || 'Entrenamiento');
      } else if (document.visibilityState === 'visible') {
        cancelSessionNotification();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [hasActiveSession, activeSession?.routine_name, notifySessionIncomplete, cancelSessionNotification]);

  const toggleExerciseExpanded = (id: string) => {
    setExpandedExercises(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex || !activeSession?.exercises) return;

    const exerciseIds = [...activeSession.exercises.map(e => e.id)];
    const [dragged] = exerciseIds.splice(draggedIndex, 1);
    exerciseIds.splice(targetIndex, 0, dragged);
    
    reorderSessionExercises(exerciseIds);
    setDraggedIndex(targetIndex);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const handleAddExercise = (exerciseId: string, exerciseName: string) => {
    if (replaceExerciseId) {
      replaceExerciseInSession(replaceExerciseId, exerciseId, exerciseName);
      setReplaceExerciseId(null);
    } else {
      addExerciseToSession(exerciseId, exerciseName);
    }
    setShowExercisePicker(false);
  };

  const handleStartRest = (seconds: number) => {
    startRestTimer(seconds);
    setShowTimerSettings(false);
  };

  const handleCompleteSession = async () => {
    if (!activeSession) return;
    
    // Save summary data before completing
    const stats = getSessionStats();
    const totalReps = activeSession.exercises.reduce((sum, ex) => 
      sum + ex.sets.filter(s => s.completed).reduce((rSum, s) => rSum + s.reps, 0), 0
    ) || 0;
    
    saveWorkoutSummary({
      routineName: activeSession.routine_name || 'Entrenamiento',
      durationSeconds: activeSession.elapsed_seconds || 0,
      totalSets: stats.completedSets,
      totalReps: totalReps,
      totalVolume: stats.volume,
      exerciseCount: activeSession.exercises.length || 0,
    });
    
    // completeSession() now handles BOTH:
    // 1. Saving to workout_sessions table
    // 2. Syncing to completed_sessions table (for cycling)
    // 3. Updating local state via callback
    const success = await completeSession();
    if (success) {
      if (cancelSessionNotification) {
        cancelSessionNotification();
      }
      navigate('workout-summary');
    }
  };

  const handleMinimize = () => {
    console.log('[NewActiveSessionView] Minimizing session - NOT canceling');
    // Only minimize, do NOT cancel
    minimizeSession();
    // Navigate to dashboard so mini player shows
    navigate('dashboard');
  };

  const handleCancel = () => {
    const confirmed = window.confirm('¿Deseas cancelar el entrenamiento? Se perderá el progreso.');
    if (confirmed) {
      cancelSession();
      if (cancelSessionNotification) {
        cancelSessionNotification();
      }
      navigate('programs');
    }
  };

  const formatTime = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  if (!activeSession) {
    // Show loading only briefly
    if (isLoading) {
      return (
        <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <p className="text-muted-foreground">Cargando sesión...</p>
        </div>
      );
    }
    
    // If no session after timeout, redirect
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">No hay sesión activa</p>
        <Button variant="outline" onClick={() => navigate('programs')}>
          Volver a programas
        </Button>
      </div>
    );
  }

  const { completedSets, totalSets, volume } = getSessionStats();
  const isResting = activeSession.rest_timer?.is_active;
  const restRemaining = activeSession.rest_timer?.remaining || 0;

  return (
    <div className="min-h-screen bg-background pb-48">
      {/* Header */}
      <Header 
        title="Sesión Activa"
        showClose
        onBack={handleCancel}
        rightAction={
          <div className="flex items-center gap-2">
            {/* Minimize button */}
            <button
              onClick={handleMinimize}
              className="p-2 hover:bg-secondary rounded-xl transition-colors"
              title="Minimizar sesión"
            >
              <Minimize2 size={20} className="text-foreground" />
            </button>
            {/* Session Timer */}
            <div className="flex items-center gap-1 px-3 py-1.5 bg-secondary rounded-full">
              <Timer size={14} className="text-primary" />
              <span className="text-sm font-medium text-foreground">
                {formatElapsedTime()}
              </span>
            </div>
            <button
              onClick={() => setShowTimerSettings(true)}
              className="p-2 hover:bg-secondary rounded-xl transition-colors"
            >
              <Timer size={20} className="text-foreground" />
            </button>
          </div>
        }
      />

      {/* Progress Bar */}
      <div className="px-4 pb-4">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-muted-foreground">Progreso</span>
          <span className="font-medium text-foreground">{completedSets}/{totalSets} sets • {Math.round(volume)} kg</span>
        </div>
        <div className="h-2 bg-secondary rounded-full overflow-hidden">
          <div 
            className="h-full progress-gradient transition-all duration-300"
            style={{ width: `${totalSets > 0 ? (completedSets / totalSets) * 100 : 0}%` }}
          />
        </div>
      </div>

      {/* Past Performance Toggle */}
      <div className="px-4 pb-3">
        <div className="flex items-center justify-between py-2 px-3 bg-secondary/30 rounded-xl">
          <div className="flex items-center gap-2">
            <History size={16} className="text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Mostrar marcas anteriores</span>
          </div>
          <Switch
            checked={showPastPerformance}
            onCheckedChange={(checked) => {
              setShowPastPerformance(checked);
              if (!activeSession) return;
              
              activeSession.exercises.forEach(exercise => {
                const savedValues = initialPrefilledValues[exercise.id];
                exercise.sets.forEach(set => {
                  if (!set.completed) {
                    if (checked && savedValues) {
                      // Turning ON: restore saved initial values
                      updateSet(exercise.id, set.id, { 
                        weight: savedValues.weight, 
                        reps: savedValues.reps 
                      });
                    } else if (!checked) {
                      // Turning OFF: reset to 0
                      updateSet(exercise.id, set.id, { weight: 0, reps: 0 });
                    }
                  }
                });
              });
            }}
          />
        </div>
      </div>

      {/* Exercises */}
      <div className="px-4 space-y-3">
        {activeSession.exercises.length === 0 ? (
          <FitnessCard className="text-center py-8 border-dashed">
            <p className="text-muted-foreground mb-4">Añade ejercicios a tu sesión</p>
            <Button
              variant="outline"
              onClick={() => setShowExercisePicker(true)}
              className="rounded-xl"
            >
              <Plus size={16} className="mr-2" />
              Añadir ejercicio
            </Button>
          </FitnessCard>
        ) : (
          activeSession.exercises.map((exercise, i) => {
            const isExpanded = expandedExercises.has(exercise.id);
            const exerciseCompletedSets = exercise.sets.filter(s => s.completed).length;

            return (
              <div
                key={exercise.id}
                draggable
                onDragStart={() => handleDragStart(i)}
                onDragOver={(e) => handleDragOver(e, i)}
                onDragEnd={handleDragEnd}
                className={cn(
                  "animate-slide-up",
                  draggedIndex === i && "opacity-50"
                )}
              >
                <FitnessCard>
                  {/* Exercise Header */}
                  <div className="flex items-center gap-2 mb-3">
                    <button className="cursor-grab active:cursor-grabbing touch-none p-1">
                      <GripVertical size={18} className="text-muted-foreground" />
                    </button>
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="text-primary font-semibold text-sm">{i + 1}</span>
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <p className="font-semibold text-foreground truncate">{exercise.exercise_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {exerciseCompletedSets}/{exercise.sets.length} sets
                        {exercise.muscle_group && ` • ${exercise.muscle_group}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setReplaceExerciseId(exercise.id);
                          setShowExercisePicker(true);
                        }}
                        className="p-2 hover:bg-secondary rounded-lg transition-colors"
                        title="Reemplazar"
                      >
                        <RefreshCw size={16} className="text-muted-foreground" />
                      </button>
                      <button
                        onClick={() => removeExerciseFromSession(exercise.id)}
                        className="p-2 hover:bg-destructive/10 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} className="text-destructive" />
                      </button>
                    </div>
                  </div>

                  {/* Previous Performance Badge - only show if setting enabled */}
                  {showPastPerformance && exercise.last_performance && exercise.last_performance.weight > 0 && (
                    <div className="mb-3 px-3 py-2 bg-secondary/50 rounded-xl flex items-center gap-2">
                      <RotateCcw size={14} className="text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">
                        Última vez: <span className="font-medium text-foreground">{exercise.last_performance.weight}kg × {exercise.last_performance.reps} reps</span>
                      </span>
                    </div>
                  )}

                  {/* Sets Table - Always visible header */}
                  <div className="space-y-2">
                    <div className="grid grid-cols-12 gap-2 text-xs text-muted-foreground font-medium pb-1">
                      <span className="col-span-2 text-center">Set</span>
                      <span className="col-span-4 text-center">Peso (kg)</span>
                      <span className="col-span-4 text-center">Reps</span>
                      <span className="col-span-2 text-center">✓</span>
                    </div>

                    {exercise.sets.map((set) => (
                      <div 
                        key={set.id}
                        className={cn(
                          "grid grid-cols-12 gap-2 items-center p-2 rounded-xl transition-colors",
                          set.completed ? "bg-success/10" : "bg-secondary/50"
                        )}
                      >
                        <div className="col-span-2 flex items-center justify-center gap-1">
                          <span className="font-medium text-foreground text-sm">
                            {set.set_index + 1}
                          </span>
                          <button
                            onClick={() => {
                              if (set.weight > 0 || set.reps > 0) {
                                if (window.confirm('¿Eliminar este set?')) {
                                  removeSet(exercise.id, set.id);
                                }
                              } else {
                                removeSet(exercise.id, set.id);
                              }
                            }}
                            className="p-0.5 hover:bg-destructive/10 rounded opacity-50 hover:opacity-100"
                          >
                            <X size={12} className="text-destructive" />
                          </button>
                        </div>
                        <div className="col-span-4">
                          <WeightInput
                            value={set.weight}
                            onChange={(value) => updateSet(exercise.id, set.id, { weight: value })}
                            step={0.5}
                            isPrefilled={!set.completed && exercise.last_performance !== null}
                          />
                        </div>
                        <div className="col-span-4">
                          <RepsInput
                            value={set.reps}
                            onChange={(value) => updateSet(exercise.id, set.id, { reps: value })}
                            isPrefilled={!set.completed && exercise.last_performance !== null}
                          />
                        </div>
                        <div className="col-span-2 flex justify-center">
                          <button
                            onClick={() => {
                              updateSet(exercise.id, set.id, { completed: !set.completed });
                              if (!set.completed) {
                                handleStartRest(90);
                              }
                            }}
                            className={cn(
                              "w-8 h-8 rounded-lg flex items-center justify-center transition-colors",
                              set.completed 
                                ? "bg-success text-success-foreground" 
                                : "bg-secondary hover:bg-secondary/80"
                            )}
                          >
                            <Check size={16} />
                          </button>
                        </div>
                      </div>
                    ))}

                    {/* Add/Duplicate Set buttons - Always visible */}
                    <div className="flex gap-2 pt-2 border-t border-border/50 mt-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => addSet(exercise.id)}
                        className="flex-1 rounded-xl text-primary"
                      >
                        <Plus size={14} className="mr-1" />
                        + Set
                      </Button>
                      {exercise.sets.length > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => duplicateSet(exercise.id, exercise.sets[exercise.sets.length - 1].id)}
                          className="flex-1 rounded-xl"
                        >
                          <Copy size={14} className="mr-1" />
                          Duplicar
                        </Button>
                      )}
                    </div>
                  </div>
                </FitnessCard>
              </div>
            );
          })
        )}

        {/* Add Exercise Button - only show if there are already exercises */}
        {activeSession.exercises.length > 0 && (
          <Button
            variant="outline"
            onClick={() => {
              setReplaceExerciseId(null);
              setShowExercisePicker(true);
            }}
            className="w-full rounded-xl border-dashed"
          >
            <Plus size={16} className="mr-2" />
            Añadir ejercicio
          </Button>
        )}
      </div>

      {/* Floating Rest Timer */}
      {isResting && (
        <div className="fixed bottom-40 left-4 right-4 max-w-xl mx-auto animate-slide-in-bottom z-50">
          <FitnessCard className="bg-primary text-primary-foreground">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Timer size={24} />
                <div>
                  <p className="text-sm opacity-80">Descanso</p>
                  <p className="text-2xl font-bold">{formatTime(restRemaining)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleStartRest(restRemaining + 30)}
                  className="text-primary-foreground hover:bg-primary-foreground/20"
                >
                  +30s
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={stopRestTimer}
                  className="text-primary-foreground hover:bg-primary-foreground/20"
                >
                  <X size={20} />
                </Button>
              </div>
            </div>
          </FitnessCard>
        </div>
      )}

      {/* Timer Settings Sheet */}
      {showTimerSettings && (
        <div className="fixed inset-0 bg-black/50 z-50" onClick={() => setShowTimerSettings(false)}>
          <div 
            className="absolute bottom-0 left-0 right-0 bg-background rounded-t-3xl p-6 animate-slide-in-bottom"
            onClick={e => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-foreground mb-4">Temporizador de descanso</h3>
            
            <div className="grid grid-cols-5 gap-2 mb-4">
              {REST_PRESETS.map(seconds => (
                <Button
                  key={seconds}
                  variant="outline"
                  onClick={() => handleStartRest(seconds)}
                  className="rounded-xl"
                >
                  {seconds < 60 ? `${seconds}s` : `${seconds / 60}m`}
                </Button>
              ))}
            </div>

            <div className="flex items-center gap-3 mb-4">
              <div className="flex-1">
                <label className="text-xs text-muted-foreground mb-1 block">Min</label>
                <input
                  type="number"
                  value={customMin}
                  onChange={e => setCustomMin(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full h-12 rounded-xl bg-secondary text-center text-lg font-medium"
                  min={0}
                />
              </div>
              <span className="text-2xl text-muted-foreground pt-4">:</span>
              <div className="flex-1">
                <label className="text-xs text-muted-foreground mb-1 block">Seg</label>
                <input
                  type="number"
                  value={customSec}
                  onChange={e => setCustomSec(Math.max(0, Math.min(59, parseInt(e.target.value) || 0)))}
                  className="w-full h-12 rounded-xl bg-secondary text-center text-lg font-medium"
                  min={0}
                  max={59}
                />
              </div>
            </div>

            <Button
              onClick={() => handleStartRest(customMin * 60 + customSec)}
              className="w-full h-12 rounded-2xl"
            >
              Iniciar temporizador
            </Button>
          </div>
        </div>
      )}

      {/* Fixed Bottom Complete Button */}
      <div className="fixed bottom-0 left-0 right-0 px-4 py-4 pb-safe bg-gradient-to-t from-background via-background to-transparent pt-8">
        <div className="max-w-xl mx-auto">
          <Button
            onClick={handleCompleteSession}
            disabled={isSaving || completedSets === 0}
            className="w-full h-14 rounded-2xl bg-success hover:bg-success/90 text-success-foreground font-semibold text-base disabled:opacity-50"
          >
            {isSaving ? (
              <>Guardando...</>
            ) : (
              <>
                <Check size={20} className="mr-2" />
                Finalizar Entrenamiento
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Exercise Picker Modal */}
      <ExercisePickerModal
        open={showExercisePicker}
        onClose={() => {
          setShowExercisePicker(false);
          setReplaceExerciseId(null);
        }}
        onSelect={handleAddExercise}
        exercises={allExercises}
      />
    </div>
  );
};
