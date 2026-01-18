import React, { useState } from 'react';
import { Plus, Play, Trash2, Edit, ChevronDown, ChevronUp } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useWorkoutSessionContext } from '@/context/WorkoutSessionContext';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';

export const WorkoutEditorView: React.FC = () => {
  const { 
    programs, 
    selectedProgramId, 
    selectedWorkoutId,
    removeExerciseFromWorkout,
    updateWorkout,
    navigate,
    getExerciseById
  } = useApp();

  // Use the unified session context
  const { startSessionFromWorkout } = useWorkoutSessionContext();

  const program = programs.find(p => p.id === selectedProgramId);
  const workout = program?.workouts.find(w => w.id === selectedWorkoutId);
  
  const [showEditName, setShowEditName] = useState(false);
  const [editName, setEditName] = useState(workout?.name || '');
  const [expandedExercise, setExpandedExercise] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  if (!program || !workout) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Entrenamiento no encontrado</p>
      </div>
    );
  }

  const handleUpdateName = () => {
    updateWorkout(program.id, workout.id, { name: editName });
    setShowEditName(false);
  };

  const handleUpdateExercise = (exerciseId: string, updates: any) => {
    const updatedExercises = workout.exercises.map(ex =>
      ex.id === exerciseId ? { ...ex, ...updates } : ex
    );
    updateWorkout(program.id, workout.id, { exercises: updatedExercises });
  };

  const handleStartWorkout = async () => {
    if (isStarting) return;
    
    setIsStarting(true);
    
    try {
      console.log('[WorkoutEditorView] Starting workout:', workout.name, 'with', workout.exercises.length, 'exercises');
      
      // Start session directly from workout exercises using the context
      const session = await startSessionFromWorkout({
        workoutId: workout.id,
        workoutName: workout.name,
        exercises: workout.exercises,
        programId: program.id,
      });
      
      if (session) {
        console.log('[WorkoutEditorView] Session created with', session.exercises.length, 'exercises');
        navigate('new-active-session');
      }
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-32">
      <Header 
        title={workout.name} 
        showBack
        rightAction={
          <button 
            onClick={() => {
              setEditName(workout.name);
              setShowEditName(true);
            }}
            className="p-2 hover:bg-secondary rounded-xl transition-colors"
          >
            <Edit size={20} className="text-foreground" />
          </button>
        }
      />

      <div className="px-4 py-4 space-y-4">
        {workout.exercises.length === 0 ? (
          <FitnessCard className="text-center py-12 animate-fade-in">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-secondary flex items-center justify-center mb-4">
              <Plus className="text-muted-foreground" size={32} />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Sin ejercicios</h3>
            <p className="text-muted-foreground text-sm mb-4">
              Añade ejercicios a tu entrenamiento
            </p>
            <Button 
              onClick={() => navigate('exercise-selector')}
              className="rounded-2xl"
            >
              <Plus size={18} className="mr-2" />
              Añadir Ejercicio
            </Button>
          </FitnessCard>
        ) : (
          workout.exercises.map((ex, i) => {
            const exercise = getExerciseById(ex.exerciseId);
            const isExpanded = expandedExercise === ex.id;

            return (
              <Collapsible
                key={ex.id}
                open={isExpanded}
                onOpenChange={() => setExpandedExercise(isExpanded ? null : ex.id)}
              >
                <FitnessCard className={cn("animate-slide-up", `stagger-${i + 1}`)}>
                  <CollapsibleTrigger className="w-full">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                        <span className="text-primary font-semibold text-sm">{i + 1}</span>
                      </div>
                      <div className="flex-1 text-left">
                        <h3 className="font-semibold text-foreground">{exercise?.name}</h3>
                        <p className="text-xs text-muted-foreground">
                          {ex.sets} series × {ex.reps} reps @ {ex.weight}kg
                        </p>
                      </div>
                      {isExpanded ? (
                        <ChevronUp size={20} className="text-muted-foreground" />
                      ) : (
                        <ChevronDown size={20} className="text-muted-foreground" />
                      )}
                    </div>
                  </CollapsibleTrigger>

                  <CollapsibleContent className="pt-4 mt-4 border-t border-border/50 space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="text-xs text-muted-foreground block mb-1">Series</label>
                        <Input
                          type="number"
                          value={ex.sets}
                          onChange={(e) => handleUpdateExercise(ex.id, { sets: parseInt(e.target.value) || 0 })}
                          className="rounded-xl h-10 text-center"
                          min={1}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground block mb-1">Reps</label>
                        <Input
                          type="text"
                          value={ex.reps}
                          onChange={(e) => handleUpdateExercise(ex.id, { reps: e.target.value })}
                          className="rounded-xl h-10 text-center"
                          placeholder="8-12"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground block mb-1">Peso (kg)</label>
                        <Input
                          type="number"
                          value={ex.weight}
                          onChange={(e) => handleUpdateExercise(ex.id, { weight: parseFloat(e.target.value) || 0 })}
                          className="rounded-xl h-10 text-center"
                          step={0.5}
                          min={0}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Notas</label>
                      <Input
                        value={ex.notes || ''}
                        onChange={(e) => handleUpdateExercise(ex.id, { notes: e.target.value })}
                        className="rounded-xl"
                        placeholder="Notas opcionales..."
                      />
                    </div>

                    <button
                      onClick={() => removeExerciseFromWorkout(program.id, workout.id, ex.id)}
                      className="w-full py-2 text-destructive text-sm font-medium hover:bg-destructive/10 rounded-xl transition-colors"
                    >
                      <Trash2 size={16} className="inline mr-2" />
                      Eliminar ejercicio
                    </button>
                  </CollapsibleContent>
                </FitnessCard>
              </Collapsible>
            );
          })
        )}

        {workout.exercises.length > 0 && (
          <Button 
            variant="outline"
            onClick={() => navigate('exercise-selector')}
            className="w-full h-12 rounded-2xl border-dashed"
          >
            <Plus size={18} className="mr-2" />
            Añadir Ejercicio
          </Button>
        )}
      </div>

      {/* Fixed Bottom Buttons */}
      {workout.exercises.length > 0 && (
        <div className="fixed bottom-20 left-0 right-0 px-4 pb-4 bg-gradient-to-t from-background via-background to-transparent pt-6">
          <div className="max-w-xl mx-auto">
            <Button 
              onClick={handleStartWorkout}
              disabled={isStarting}
              className="w-full h-14 rounded-2xl bg-primary hover:bg-primary/90 font-semibold text-base"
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
      )}

      {/* Edit Name Dialog */}
      <Dialog open={showEditName} onOpenChange={setShowEditName}>
        <DialogContent className="rounded-3xl mx-4 max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Nombre</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="rounded-2xl h-12"
            />
            <Button 
              onClick={handleUpdateName}
              className="w-full h-12 rounded-2xl"
            >
              Guardar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
