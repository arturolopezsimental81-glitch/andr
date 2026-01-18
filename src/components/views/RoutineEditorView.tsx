/**
 * Routine Editor View
 * 
 * Edit routine details, add/remove/reorder exercises, and start workout.
 * Uses the unified WorkoutSessionContext for session management.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Play, GripVertical, Trash2, Settings2, ChevronDown, Save } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useRoutines } from '@/hooks/useRoutines';
import { useWorkoutSessionContext } from '@/context/WorkoutSessionContext';
import { useApp } from '@/context/AppContext';
import { cn } from '@/lib/utils';
import { Routine, RoutineExercise } from '@/types/routines';
import { ExercisePickerModal } from '@/components/workout/ExercisePickerModal';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';

export const RoutineEditorView: React.FC = () => {
  const { userProfile, navigate, getAllExercises, goBack } = useApp();
  const allExercises = getAllExercises();
  const { routines, updateRoutine, addExerciseToRoutine, removeExerciseFromRoutine, reorderExercises, loadRoutines } = useRoutines(userProfile?.id || null);
  
  // Use the unified session context
  const { startSessionFromRoutine, startQuickSession } = useWorkoutSessionContext();
  
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [editedName, setEditedName] = useState('');
  const [editedNotes, setEditedNotes] = useState('');
  const [editedTargetMode, setEditedTargetMode] = useState<'latest' | 'routine' | 'custom'>('latest');
  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  // Load routine from sessionStorage
  useEffect(() => {
    const routineId = sessionStorage.getItem('bodestat_selected_routine_id');
    if (routineId && routines.length > 0) {
      const found = routines.find(r => r.id === routineId);
      if (found) {
        setRoutine(found);
        setEditedName(found.name);
        setEditedNotes(found.notes || '');
        setEditedTargetMode(found.target_mode);
      }
    }
  }, [routines]);

  // Check for quick session flag
  useEffect(() => {
    const isQuick = sessionStorage.getItem('bodestat_quick_session');
    if (isQuick === 'true') {
      sessionStorage.removeItem('bodestat_quick_session');
      // Start quick session and navigate
      startQuickSession('Entrenamiento Rápido');
      // Give a tick for localStorage to be written before navigation
      setTimeout(() => navigate('new-active-session'), 10);
    }
  }, [startQuickSession, navigate]);

  const handleSaveChanges = useCallback(async () => {
    if (!routine) return;
    
    const updates: Partial<Pick<Routine, 'name' | 'notes' | 'target_mode'>> = {};
    if (editedName !== routine.name) updates.name = editedName;
    if (editedNotes !== (routine.notes || '')) updates.notes = editedNotes;
    if (editedTargetMode !== routine.target_mode) updates.target_mode = editedTargetMode;
    
    if (Object.keys(updates).length > 0) {
      await updateRoutine(routine.id, updates);
      setHasChanges(false);
    }
  }, [routine, editedName, editedNotes, editedTargetMode, updateRoutine]);

  const handleAddExercise = async (exerciseId: string, exerciseName: string) => {
    if (!routine) return;
    await addExerciseToRoutine(routine.id, exerciseId, exerciseName);
    setShowExercisePicker(false);
  };

  const handleRemoveExercise = async (exerciseRowId: string) => {
    if (!routine) return;
    await removeExerciseFromRoutine(routine.id, exerciseRowId);
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex || !routine?.exercises) return;

    const newOrder = [...routine.exercises];
    const [dragged] = newOrder.splice(draggedIndex, 1);
    newOrder.splice(targetIndex, 0, dragged);

    setRoutine(prev => prev ? { ...prev, exercises: newOrder } : prev);
    setDraggedIndex(targetIndex);
  };

  const handleDragEnd = async () => {
    if (draggedIndex !== null && routine?.exercises) {
      const exerciseIds = routine.exercises.map(e => e.id);
      await reorderExercises(routine.id, exerciseIds);
    }
    setDraggedIndex(null);
  };

  const handleStartWorkout = async () => {
    if (!routine || isStarting) return;
    
    setIsStarting(true);
    
    try {
      // Save any pending changes first
      if (hasChanges) {
        await handleSaveChanges();
      }
      
      // Reload routines to get latest exercises from DB - now returns the fresh data
      const freshRoutines = await loadRoutines();
      
      // Get the fresh routine with exercises from the returned data
      const freshRoutine = freshRoutines.find(r => r.id === routine.id);
      
      if (!freshRoutine) {
        console.error('[RoutineEditorView] Could not find routine after reload');
        return;
      }
      
      console.log('[RoutineEditorView] Starting workout with routine:', freshRoutine.name, 'exercises:', freshRoutine.exercises?.length);
      
      if (!freshRoutine.exercises || freshRoutine.exercises.length === 0) {
        console.error('[RoutineEditorView] Routine has no exercises');
        return;
      }
      
      // Start session from this routine using the context
      const session = await startSessionFromRoutine(freshRoutine);
      if (session) {
        console.log('[RoutineEditorView] Session created with', session.exercises.length, 'exercises');
        // Session created successfully, navigate
        navigate('new-active-session');
      }
    } finally {
      setIsStarting(false);
    }
  };

  const handleBack = () => {
    if (hasChanges) {
      handleSaveChanges();
    }
    sessionStorage.removeItem('bodestat_selected_routine_id');
    goBack();
  };

  const getExerciseInfo = (exerciseId: string) => {
    return allExercises.find(e => e.id === exerciseId);
  };

  if (!routine) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Cargando rutina...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-32">
      <Header 
        title="Editar Rutina"
        showBack
        onBack={handleBack}
        rightAction={
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={cn(
              "p-2 rounded-xl transition-colors",
              showSettings ? "bg-secondary" : "hover:bg-secondary"
            )}
          >
            <Settings2 size={20} className="text-foreground" />
          </button>
        }
      />

      <div className="px-4 space-y-4">
        {/* Routine Name */}
        <Input
          value={editedName}
          onChange={(e) => {
            setEditedName(e.target.value);
            setHasChanges(true);
          }}
          placeholder="Nombre de la rutina"
          className="text-xl font-semibold rounded-xl border-0 bg-transparent px-0 focus-visible:ring-0"
        />

        {/* Settings Collapsible */}
        <Collapsible open={showSettings} onOpenChange={setShowSettings}>
          <CollapsibleContent>
            <FitnessCard className="space-y-4">
              <div>
                <label className="text-sm text-muted-foreground mb-2 block">Notas</label>
                <Textarea
                  value={editedNotes}
                  onChange={(e) => {
                    setEditedNotes(e.target.value);
                    setHasChanges(true);
                  }}
                  placeholder="Notas opcionales sobre la rutina..."
                  className="rounded-xl resize-none"
                />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-2 block">Modo de objetivos</label>
                <Select
                  value={editedTargetMode}
                  onValueChange={(v) => {
                    setEditedTargetMode(v as 'latest' | 'routine' | 'custom');
                    setHasChanges(true);
                  }}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="latest">Últimos valores</SelectItem>
                    <SelectItem value="routine">Valores de rutina</SelectItem>
                    <SelectItem value="custom">Personalizado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </FitnessCard>
          </CollapsibleContent>
        </Collapsible>

        {/* Exercises List */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-medium text-muted-foreground">
              Ejercicios ({routine.exercises?.length || 0})
            </h2>
          </div>

          {(!routine.exercises || routine.exercises.length === 0) ? (
            <FitnessCard className="text-center py-8 border-dashed">
              <p className="text-muted-foreground mb-4">Añade ejercicios a tu rutina</p>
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
            <div className="space-y-2">
              {routine.exercises.sort((a, b) => a.position - b.position).map((exercise, index) => {
                const exerciseInfo = getExerciseInfo(exercise.exercise_id);
                
                return (
                  <div
                    key={exercise.id}
                    draggable
                    onDragStart={() => handleDragStart(index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDragEnd={handleDragEnd}
                    className={cn(
                      "animate-slide-up",
                      draggedIndex === index && "opacity-50"
                    )}
                  >
                    <FitnessCard className="flex items-center gap-3 py-3">
                      <button className="cursor-grab active:cursor-grabbing touch-none">
                        <GripVertical size={20} className="text-muted-foreground" />
                      </button>
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <span className="text-primary font-semibold text-sm">{index + 1}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground truncate">
                          {exerciseInfo?.name || exercise.exercise_name || 'Ejercicio'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {exercise.default_sets} x {exercise.default_reps}
                          {exercise.default_weight > 0 && ` • ${exercise.default_weight} kg`}
                        </p>
                      </div>
                      <button
                        onClick={() => handleRemoveExercise(exercise.id)}
                        className="p-2 hover:bg-destructive/10 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} className="text-destructive" />
                      </button>
                    </FitnessCard>
                  </div>
                );
              })}
            </div>
          )}

          {/* Add Exercise Button */}
          <Button
            variant="outline"
            onClick={() => setShowExercisePicker(true)}
            className="w-full mt-3 rounded-xl border-dashed"
          >
            <Plus size={16} className="mr-2" />
            Añadir ejercicio
          </Button>
        </section>
      </div>

      {/* Fixed Bottom Actions */}
      <div className="fixed bottom-0 left-0 right-0 px-4 py-4 pb-safe bg-gradient-to-t from-background via-background to-transparent pt-8">
        <div className="max-w-xl mx-auto space-y-3">
          {hasChanges && (
            <Button
              variant="outline"
              onClick={handleSaveChanges}
              className="w-full rounded-2xl"
            >
              <Save size={18} className="mr-2" />
              Guardar cambios
            </Button>
          )}
          <Button
            onClick={handleStartWorkout}
            disabled={!routine.exercises?.length || isStarting}
            className="w-full h-14 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-base"
          >
            {isStarting ? (
              <>Cargando...</>
            ) : (
              <>
                <Play size={20} className="mr-2" fill="currentColor" />
                Iniciar Entrenamiento
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Exercise Picker Modal */}
      <ExercisePickerModal
        open={showExercisePicker}
        onClose={() => setShowExercisePicker(false)}
        onSelect={handleAddExercise}
        exercises={allExercises}
      />
    </div>
  );
};
