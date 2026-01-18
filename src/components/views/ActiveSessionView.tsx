import React, { useState, useEffect, useCallback } from 'react';
import { Check, Timer, Pause, Play, X, RotateCcw, MessageSquare, ChevronDown, Trash2, Copy, RefreshCw } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { WeightInput, RepsInput } from '@/components/workout/WeightInput';
import { track } from '@/lib/tracking';
import { cn } from '@/lib/utils';

// Notes component for each exercise
const ExerciseNotes: React.FC<{ exerciseLogId: string; exerciseId: string }> = ({ exerciseLogId, exerciseId }) => {
  const [notes, setNotes] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);

  // Load notes from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(`exercise_notes_${exerciseLogId}`);
    if (saved) {
      setNotes(saved);
      setIsExpanded(true);
    }
  }, [exerciseLogId]);

  const handleSaveNotes = (value: string) => {
    setNotes(value);
    if (value.trim()) {
      localStorage.setItem(`exercise_notes_${exerciseLogId}`, value);
    } else {
      localStorage.removeItem(`exercise_notes_${exerciseLogId}`);
    }
  };

  if (!isExpanded) {
    return (
      <button
        onClick={() => setIsExpanded(true)}
        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <MessageSquare size={16} />
        Añadir notas
      </button>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <MessageSquare size={16} />
        Notas
      </div>
      <Textarea
        placeholder="Escribe notas sobre este ejercicio..."
        value={notes}
        onChange={(e) => handleSaveNotes(e.target.value)}
        className="min-h-[60px] rounded-xl text-sm resize-none"
      />
    </div>
  );
};

const REST_PRESETS = [30, 60, 90, 120, 180];

export const ActiveSessionView: React.FC = () => {
  const { activeSession, toggleSet, updateSetLog, completeSession, getExerciseById, navigate } = useApp();

  // Session timer
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Rest Timer State
  const [restTime, setRestTime] = useState(90);
  const [isResting, setIsResting] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentRest, setCurrentRest] = useState(0);
  const [showTimerSettings, setShowTimerSettings] = useState(false);
  const [customMin, setCustomMin] = useState(1);
  const [customSec, setCustomSec] = useState(30);

  // Session elapsed timer
  useEffect(() => {
    if (!activeSession) return;

    const startTime = new Date(activeSession.startedAt).getTime();
    
    const updateElapsed = () => {
      const now = Date.now();
      setElapsedSeconds(Math.floor((now - startTime) / 1000));
    };

    updateElapsed();
    const interval = setInterval(updateElapsed, 1000);

    return () => clearInterval(interval);
  }, [activeSession?.startedAt]);

  // Rest Timer Effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isResting && !isPaused && currentRest > 0) {
      interval = setInterval(() => {
        setCurrentRest(prev => {
          if (prev <= 1) {
            setIsResting(false);
            // Play sound or vibrate
            if ('vibrate' in navigator) {
              navigator.vibrate([200, 100, 200]);
            }
            track('rest_timer_finished', { seconds: restTime }, { table: 'Sessions', recordHint: activeSession?.id });
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isResting, isPaused, currentRest, restTime, activeSession?.id]);

  const startRest = (seconds: number) => {
    setRestTime(seconds);
    setCurrentRest(seconds);
    setIsResting(true);
    setIsPaused(false);
    setShowTimerSettings(false);
    track('rest_timer_started', { seconds }, { table: 'Sessions', recordHint: activeSession?.id });
  };

  const stopRest = () => {
    setIsResting(false);
    setCurrentRest(0);
  };

  const formatTime = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  const formatElapsedTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!activeSession) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">No hay sesión activa</p>
      </div>
    );
  }

  const completedSets = activeSession.exercises.flatMap(e => e.sets).filter(s => s.completed).length;
  const totalSets = activeSession.exercises.flatMap(e => e.sets).length;

  return (
    <div className="min-h-screen bg-background pb-40">
      {/* Header with session timer */}
      <Header 
        title="Sesión Activa"
        showClose
        rightAction={
          <div className="flex items-center gap-2">
            {/* Session Timer Display */}
            <div className="flex items-center gap-1 px-3 py-1.5 bg-secondary rounded-full">
              <Timer size={14} className="text-primary" />
              <span className="text-sm font-medium text-foreground">
                {formatElapsedTime(elapsedSeconds)}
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
          <span className="font-medium text-foreground">{completedSets}/{totalSets} sets</span>
        </div>
        <div className="h-2 bg-secondary rounded-full overflow-hidden">
          <div 
            className="h-full progress-gradient transition-all duration-300"
            style={{ width: `${totalSets > 0 ? (completedSets / totalSets) * 100 : 0}%` }}
          />
        </div>
      </div>

      {/* Exercises */}
      <div className="px-4 space-y-4">
        {activeSession.exercises.map((exerciseLog, i) => {
          const exercise = getExerciseById(exerciseLog.exerciseId);
          
          return (
            <FitnessCard key={exerciseLog.id} className={cn("animate-slide-up", `stagger-${i + 1}`)}>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <span className="text-primary font-semibold text-sm">{i + 1}</span>
                </div>
                <h3 className="font-semibold text-foreground flex-1">{exercise?.name}</h3>
              </div>

              {/* Sets Table */}
              <div className="space-y-2">
                <div className="grid grid-cols-12 gap-2 text-xs text-muted-foreground font-medium pb-2">
                  <span className="col-span-2 text-center">Set</span>
                  <span className="col-span-4 text-center">Peso (kg)</span>
                  <span className="col-span-4 text-center">Reps</span>
                  <span className="col-span-2 text-center">✓</span>
                </div>

                {exerciseLog.sets.map((set) => (
                  <div 
                    key={set.id} 
                    className={cn(
                      "grid grid-cols-12 gap-2 items-center p-2 rounded-xl transition-colors",
                      set.completed ? "bg-success/10" : "bg-secondary/50"
                    )}
                  >
                    <span className="col-span-2 text-center font-medium text-foreground">
                      {set.setNumber}
                    </span>
                    <div className="col-span-4">
                      <WeightInput
                        value={set.weight}
                        onChange={(value) => updateSetLog(exerciseLog.id, set.id, { weight: value })}
                        step={0.5}
                      />
                    </div>
                    <div className="col-span-4">
                      <RepsInput
                        value={set.reps}
                        onChange={(value) => updateSetLog(exerciseLog.id, set.id, { reps: value })}
                      />
                    </div>
                    <div className="col-span-2 flex justify-center">
                      <button
                        onClick={() => {
                          toggleSet(exerciseLog.id, set.id);
                          if (!set.completed) {
                            // Auto-start rest timer after completing a set
                            startRest(restTime);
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
              </div>

              {/* Notes Section */}
              <div className="mt-4 pt-3 border-t border-border">
                <ExerciseNotes exerciseLogId={exerciseLog.id} exerciseId={exerciseLog.exerciseId} />
              </div>
            </FitnessCard>
          );
        })}
      </div>

      {/* Floating Rest Timer */}
      {isResting && (
        <div className="fixed bottom-36 left-4 right-4 max-w-xl mx-auto animate-slide-in-bottom z-50">
          <FitnessCard className="bg-primary text-primary-foreground">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Timer size={24} />
                <div>
                  <p className="text-sm opacity-80">Descanso</p>
                  <p className="text-3xl font-bold">{formatTime(currentRest)}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setIsPaused(!isPaused)}
                  className="w-12 h-12 rounded-xl bg-primary-foreground/20 flex items-center justify-center"
                >
                  {isPaused ? <Play size={20} fill="currentColor" /> : <Pause size={20} />}
                </button>
                <button
                  onClick={stopRest}
                  className="w-12 h-12 rounded-xl bg-primary-foreground/20 flex items-center justify-center"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
          </FitnessCard>
        </div>
      )}

      {/* Fixed Bottom Buttons */}
      <div className="fixed bottom-0 left-0 right-0 px-4 py-4 pb-safe bg-gradient-to-t from-background via-background to-transparent pt-8">
        <div className="max-w-xl mx-auto space-y-3">
          {!isResting && (
            <div className="flex gap-2">
              {REST_PRESETS.slice(0, 4).map(seconds => (
                <button
                  key={seconds}
                  onClick={() => startRest(seconds)}
                  className="flex-1 py-2 rounded-xl bg-secondary text-foreground text-sm font-medium hover:bg-secondary/80 transition-colors"
                >
                  {formatTime(seconds)}
                </button>
              ))}
            </div>
          )}
          <Button 
            onClick={completeSession}
            className="w-full h-14 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-base btn-tap"
          >
            <Check size={20} className="mr-2" />
            Terminar Sesión
          </Button>
        </div>
      </div>

      {/* Timer Settings Dialog */}
      {showTimerSettings && (
        <div className="fixed inset-0 bg-black/50 flex items-end justify-center z-50 animate-fade-in" onClick={() => setShowTimerSettings(false)}>
          <div className="w-full max-w-xl bg-card rounded-t-3xl p-6 animate-slide-in-bottom" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-foreground mb-4">Configurar Timer</h3>
            
            <div className="grid grid-cols-5 gap-2 mb-6">
              {REST_PRESETS.map(seconds => (
                <button
                  key={seconds}
                  onClick={() => startRest(seconds)}
                  className={cn(
                    "py-3 rounded-xl font-medium transition-colors",
                    restTime === seconds ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"
                  )}
                >
                  {formatTime(seconds)}
                </button>
              ))}
            </div>

            <p className="text-sm text-muted-foreground mb-2">Tiempo personalizado</p>
            <div className="flex gap-4 mb-6">
              <div className="flex-1">
                <label className="text-xs text-muted-foreground">Minutos</label>
                <input
                  type="number"
                  value={customMin}
                  onChange={(e) => setCustomMin(parseInt(e.target.value) || 0)}
                  className="w-full h-12 text-center rounded-xl text-lg bg-secondary border-0"
                  min={0}
                  max={10}
                />
              </div>
              <div className="flex-1">
                <label className="text-xs text-muted-foreground">Segundos</label>
                <input
                  type="number"
                  value={customSec}
                  onChange={(e) => setCustomSec(parseInt(e.target.value) || 0)}
                  className="w-full h-12 text-center rounded-xl text-lg bg-secondary border-0"
                  min={0}
                  max={59}
                />
              </div>
            </div>

            <Button 
              onClick={() => startRest(customMin * 60 + customSec)}
              className="w-full h-12 rounded-2xl"
            >
              Iniciar {formatTime(customMin * 60 + customSec)}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
