/**
 * Exercise Picker Modal
 * 
 * Modal for selecting exercises with search and filters.
 */

import React, { useState, useMemo } from 'react';
import { Search, X, Dumbbell, Check } from 'lucide-react';
import { Exercise, MuscleGroup } from '@/types/fitness';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';

interface ExercisePickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (exerciseId: string, exerciseName: string) => void;
  exercises: Exercise[];
  excludeIds?: string[];
}

const MUSCLE_GROUPS: { value: MuscleGroup | 'all'; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'chest', label: 'Pecho' },
  { value: 'back', label: 'Espalda' },
  { value: 'shoulders', label: 'Hombros' },
  { value: 'biceps', label: 'Bíceps' },
  { value: 'triceps', label: 'Tríceps' },
  { value: 'legs', label: 'Piernas' },
  { value: 'core', label: 'Core' },
  { value: 'cardio', label: 'Cardio' },
  { value: 'full_body', label: 'Full Body' },
];

export const ExercisePickerModal: React.FC<ExercisePickerModalProps> = ({
  open,
  onClose,
  onSelect,
  exercises,
  excludeIds = [],
}) => {
  const [search, setSearch] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | 'all'>('all');

  const filteredExercises = useMemo(() => {
    return exercises.filter(exercise => {
      // Exclude already added
      if (excludeIds.includes(exercise.id)) return false;
      
      // Search filter
      const matchesSearch = !search || 
        exercise.name.toLowerCase().includes(search.toLowerCase()) ||
        exercise.equipment.toLowerCase().includes(search.toLowerCase());
      
      // Muscle group filter
      const matchesMuscle = selectedMuscle === 'all' || exercise.muscleGroup === selectedMuscle;
      
      return matchesSearch && matchesMuscle;
    });
  }, [exercises, search, selectedMuscle, excludeIds]);

  const handleSelect = (exercise: Exercise) => {
    onSelect(exercise.id, exercise.name);
  };

  if (!open) return null;

  return (
    <div 
      className="fixed inset-0 bg-black/50 flex items-end justify-center z-50 animate-fade-in"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-xl bg-card rounded-t-3xl animate-slide-in-bottom max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border shrink-0">
          <h2 className="text-lg font-semibold text-foreground">Añadir Ejercicio</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-secondary rounded-xl transition-colors"
          >
            <X size={20} className="text-muted-foreground" />
          </button>
        </div>

        {/* Search */}
        <div className="p-4 space-y-3 shrink-0">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar ejercicios..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 rounded-xl"
              autoFocus
            />
          </div>

          {/* Muscle Group Filters */}
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide">
            {MUSCLE_GROUPS.map(({ value, label }) => (
              <button
                key={value}
                onClick={() => setSelectedMuscle(value)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors shrink-0",
                  selectedMuscle === value
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground hover:text-foreground"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Exercise List */}
        <ScrollArea className="flex-1 px-4 pb-4">
          {filteredExercises.length === 0 ? (
            <div className="text-center py-8">
              <Dumbbell size={40} className="mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No se encontraron ejercicios</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredExercises.map((exercise) => (
                <button
                  key={exercise.id}
                  onClick={() => handleSelect(exercise)}
                  className="w-full flex items-center gap-3 p-3 rounded-xl bg-secondary/50 hover:bg-secondary transition-colors text-left"
                >
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Dumbbell size={20} className="text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">{exercise.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {exercise.muscleGroup.replace('_', ' ')} • {exercise.equipment}
                    </p>
                  </div>
                  {exercise.isCustom && (
                    <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                      Custom
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>
    </div>
  );
};
