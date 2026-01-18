import React, { useState } from 'react';
import { Plus, Play, Edit, Trash2, GripVertical, ChevronRight } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export const ProgramDetailView: React.FC = () => {
  const { 
    programs, 
    selectedProgramId, 
    addWorkout, 
    deleteWorkout,
    updateProgram,
    startWorkout,
    navigate,
    selectWorkout,
    getExerciseById
  } = useApp();

  const program = programs.find(p => p.id === selectedProgramId);
  
  const [showNewWorkout, setShowNewWorkout] = useState(false);
  const [showEditProgram, setShowEditProgram] = useState(false);
  const [newWorkoutName, setNewWorkoutName] = useState('');
  const [editName, setEditName] = useState(program?.name || '');
  const [editDesc, setEditDesc] = useState(program?.description || '');

  if (!program) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Programa no encontrado</p>
      </div>
    );
  }

  const handleAddWorkout = () => {
    if (newWorkoutName.trim()) {
      addWorkout(program.id, { name: newWorkoutName.trim() });
      setNewWorkoutName('');
      setShowNewWorkout(false);
    }
  };

  const handleUpdateProgram = () => {
    updateProgram(program.id, { name: editName, description: editDesc });
    setShowEditProgram(false);
  };

  const handleWorkoutClick = (workoutId: string) => {
    selectWorkout(workoutId);
    navigate('workout-editor');
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header 
        title={program.name} 
        showBack
        rightAction={
          <button 
            onClick={() => {
              setEditName(program.name);
              setEditDesc(program.description);
              setShowEditProgram(true);
            }}
            className="p-2 hover:bg-secondary rounded-xl transition-colors"
          >
            <Edit size={20} className="text-foreground" />
          </button>
        }
      />

      {/* Program Info */}
      <div className="px-4 py-4">
        <p className="text-muted-foreground text-sm mb-6">{program.description}</p>

        {/* Workouts List */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-foreground">Días de entrenamiento</h2>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setShowNewWorkout(true)}
            className="text-primary"
          >
            <Plus size={18} className="mr-1" />
            Añadir
          </Button>
        </div>

        <div className="space-y-3">
          {program.workouts.length === 0 ? (
            <FitnessCard className="text-center py-8">
              <p className="text-muted-foreground mb-4">No hay entrenamientos aún</p>
              <Button onClick={() => setShowNewWorkout(true)} variant="outline" className="rounded-2xl">
                <Plus size={18} className="mr-2" />
                Añadir Día
              </Button>
            </FitnessCard>
          ) : (
            program.workouts.map((workout, i) => (
              <FitnessCard 
                key={workout.id} 
                variant="interactive"
                onClick={() => handleWorkoutClick(workout.id)}
                className={cn("animate-slide-up", `stagger-${i + 1}`)}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <span className="text-primary font-semibold text-sm">D{i + 1}</span>
                  </div>
                  
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground">{workout.name}</h3>
                    <p className="text-xs text-muted-foreground">
                      {workout.exercises.length} ejercicios
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        startWorkout(workout.id, program.id);
                      }}
                      className="p-2 bg-primary/10 hover:bg-primary/20 rounded-xl transition-colors"
                    >
                      <Play size={16} className="text-primary" fill="currentColor" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteWorkout(program.id, workout.id);
                      }}
                      className="p-2 hover:bg-destructive/10 rounded-xl transition-colors"
                    >
                      <Trash2 size={16} className="text-muted-foreground hover:text-destructive" />
                    </button>
                    <ChevronRight size={18} className="text-muted-foreground" />
                  </div>
                </div>

                {/* Exercise Preview */}
                {workout.exercises.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-border/50">
                    <div className="flex flex-wrap gap-2">
                      {workout.exercises.slice(0, 4).map((ex) => {
                        const exercise = getExerciseById(ex.exerciseId);
                        return (
                          <span key={ex.id} className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded-lg">
                            {exercise?.name}
                          </span>
                        );
                      })}
                      {workout.exercises.length > 4 && (
                        <span className="text-xs text-muted-foreground px-2 py-1">
                          +{workout.exercises.length - 4}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </FitnessCard>
            ))
          )}
        </div>
      </div>

      {/* New Workout Dialog */}
      <Dialog open={showNewWorkout} onOpenChange={setShowNewWorkout}>
        <DialogContent className="rounded-3xl mx-4 max-w-md">
          <DialogHeader>
            <DialogTitle>Nuevo Día</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Input
              placeholder="Nombre del día (ej: Push Day)"
              value={newWorkoutName}
              onChange={(e) => setNewWorkoutName(e.target.value)}
              className="rounded-2xl h-12"
            />
            <Button 
              onClick={handleAddWorkout}
              className="w-full h-12 rounded-2xl"
              disabled={!newWorkoutName.trim()}
            >
              Añadir Día
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Program Dialog */}
      <Dialog open={showEditProgram} onOpenChange={setShowEditProgram}>
        <DialogContent className="rounded-3xl mx-4 max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Programa</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Nombre</label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="rounded-2xl h-12"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Descripción</label>
              <Textarea
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="rounded-2xl resize-none"
                rows={3}
              />
            </div>
            <Button 
              onClick={handleUpdateProgram}
              className="w-full h-12 rounded-2xl"
            >
              Guardar Cambios
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
