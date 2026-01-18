import React, { useState, useMemo, useEffect } from 'react';
import { Search, Plus, Check, Dumbbell, Sparkles, Loader2, ChevronRight } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { muscleGroupLabels } from '@/data/seedData';
import { MuscleGroup } from '@/types/fitness';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { getAuthToken } from '@/hooks/useAuthSession';

interface SuggestedExercise {
  name: string;
  muscleGroup: MuscleGroup;
  equipment: string;
  reason: string;
}

const SUGGEST_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/suggest-exercises`;

export const ExerciseSelectorView: React.FC = () => {
  const { 
    programs, 
    selectedProgramId, 
    selectedWorkoutId,
    getAllExercises,
    addExerciseToWorkout,
    addCustomExercise,
    goBack,
    userProfile
  } = useApp();

  const [search, setSearch] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | 'all'>('all');
  const [showCustomExercise, setShowCustomExercise] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customMuscle, setCustomMuscle] = useState<MuscleGroup>('chest');
  const [customEquipment, setCustomEquipment] = useState('');
  const [selectedExercises, setSelectedExercises] = useState<Set<string>>(new Set());
  
  // AI Suggestions state
  const [suggestions, setSuggestions] = useState<SuggestedExercise[]>([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const allExercises = getAllExercises();
  const muscleGroups = Object.keys(muscleGroupLabels) as MuscleGroup[];
  
  // Get current workout info
  const currentProgram = programs.find(p => p.id === selectedProgramId);
  const currentWorkout = currentProgram?.workouts.find(w => w.id === selectedWorkoutId);
  const currentExerciseNames = currentWorkout?.exercises.map(e => {
    const ex = allExercises.find(x => x.id === e.exerciseId);
    return ex?.name;
  }).filter(Boolean) || [];

  const filteredExercises = useMemo(() => {
    return allExercises.filter(ex => {
      const matchesSearch = ex.name.toLowerCase().includes(search.toLowerCase());
      const matchesMuscle = selectedMuscle === 'all' || ex.muscleGroup === selectedMuscle;
      return matchesSearch && matchesMuscle;
    });
  }, [allExercises, search, selectedMuscle]);

  const toggleExercise = (exerciseId: string) => {
    const newSelected = new Set(selectedExercises);
    if (newSelected.has(exerciseId)) {
      newSelected.delete(exerciseId);
    } else {
      newSelected.add(exerciseId);
    }
    setSelectedExercises(newSelected);
  };

  const handleAddSelected = () => {
    if (!selectedProgramId || !selectedWorkoutId) return;
    
    selectedExercises.forEach(exerciseId => {
      addExerciseToWorkout(selectedProgramId, selectedWorkoutId, {
        exerciseId,
        sets: 3,
        reps: '8-12',
        weight: 0,
        notes: '',
      });
    });
    goBack();
  };

  const handleAddCustom = () => {
    if (!customName.trim()) return;
    
    addCustomExercise({
      name: customName.trim(),
      muscleGroup: customMuscle,
      equipment: customEquipment.trim() || 'Sin equipo',
    });
    setCustomName('');
    setCustomEquipment('');
    setShowCustomExercise(false);
  };

  const handleAddSuggested = (suggestion: SuggestedExercise) => {
    // Check if exercise already exists
    const existingExercise = allExercises.find(
      ex => ex.name.toLowerCase() === suggestion.name.toLowerCase()
    );
    
    if (existingExercise) {
      toggleExercise(existingExercise.id);
      toast.success(`${suggestion.name} añadido`);
    } else {
      // Create as custom exercise
      addCustomExercise({
        name: suggestion.name,
        muscleGroup: suggestion.muscleGroup,
        equipment: suggestion.equipment,
      });
      toast.success(`${suggestion.name} creado y disponible`);
    }
    
    // Remove from suggestions
    setSuggestions(prev => prev.filter(s => s.name !== suggestion.name));
  };

  const fetchSuggestions = async () => {
    setIsLoadingSuggestions(true);
    setShowSuggestions(true);
    
    try {
      const token = await getAuthToken();
      if (!token) {
        throw new Error('Debes iniciar sesión para obtener sugerencias');
      }

      const response = await fetch(SUGGEST_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          userProfile,
          workoutName: currentWorkout?.name,
          currentExercises: currentExerciseNames,
          muscleGroup: selectedMuscle !== 'all' ? selectedMuscle : null,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Error al obtener sugerencias');
      }

      const data = await response.json();
      setSuggestions(data.exercises || []);
    } catch (error) {
      console.error('Suggestions error:', error);
      toast.error(error instanceof Error ? error.message : 'Error al obtener sugerencias');
    } finally {
      setIsLoadingSuggestions(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-32">
      <Header title="Añadir Ejercicio" showBack />

      <div className="px-4 py-4 space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
          <Input
            placeholder="Buscar ejercicios..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-12 h-12 rounded-2xl"
          />
        </div>

        {/* Muscle Filter */}
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-none">
          <button
            onClick={() => setSelectedMuscle('all')}
            className={cn(
              "px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors",
              selectedMuscle === 'all' 
                ? "bg-primary text-primary-foreground" 
                : "bg-secondary text-foreground"
            )}
          >
            Todos
          </button>
          {muscleGroups.map(muscle => (
            <button
              key={muscle}
              onClick={() => setSelectedMuscle(muscle)}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors",
                selectedMuscle === muscle 
                  ? "bg-primary text-primary-foreground" 
                  : "bg-secondary text-foreground"
              )}
            >
              {muscleGroupLabels[muscle]}
            </button>
          ))}
        </div>

        {/* AI Suggestions Button */}
        <button
          onClick={fetchSuggestions}
          disabled={isLoadingSuggestions}
          className="w-full flex items-center gap-3 p-4 rounded-2xl bg-gradient-to-r from-accent/10 to-primary/10 border border-accent/30 hover:border-accent/50 transition-all"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent to-primary flex items-center justify-center">
            {isLoadingSuggestions ? (
              <Loader2 className="text-white animate-spin" size={20} />
            ) : (
              <Sparkles className="text-white" size={20} />
            )}
          </div>
          <div className="flex-1 text-left">
            <p className="font-medium text-foreground">Sugerencias AI</p>
            <p className="text-xs text-muted-foreground">
              Ejercicios personalizados para tu objetivo
            </p>
          </div>
          <ChevronRight className="text-muted-foreground" size={20} />
        </button>

        {/* AI Suggestions Section */}
        {showSuggestions && (
          <div className="space-y-2 animate-fade-in">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Sparkles size={14} className="text-accent" />
                Recomendados para ti
              </h3>
              {suggestions.length > 0 && (
                <button 
                  onClick={() => setShowSuggestions(false)}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  Ocultar
                </button>
              )}
            </div>
            
            {isLoadingSuggestions ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-accent mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Analizando tu perfil...</p>
                </div>
              </div>
            ) : suggestions.length > 0 ? (
              <div className="space-y-2">
                {suggestions.map((suggestion, i) => (
                  <button
                    key={`${suggestion.name}-${i}`}
                    onClick={() => handleAddSuggested(suggestion)}
                    className="w-full flex items-start gap-3 p-4 rounded-2xl border border-accent/20 bg-accent/5 hover:bg-accent/10 transition-all text-left animate-fade-in"
                    style={{ animationDelay: `${i * 0.05}s` }}
                  >
                    <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center flex-shrink-0">
                      <Dumbbell size={20} className="text-accent" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground">{suggestion.name}</p>
                      <p className="text-xs text-muted-foreground mb-1">
                        {muscleGroupLabels[suggestion.muscleGroup]} • {suggestion.equipment}
                      </p>
                      <p className="text-xs text-accent/80 line-clamp-2">
                        💡 {suggestion.reason}
                      </p>
                    </div>
                    <Plus className="text-accent flex-shrink-0 mt-2" size={18} />
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                No hay sugerencias disponibles
              </p>
            )}
          </div>
        )}

        {/* Custom Exercise Button */}
        <button
          onClick={() => setShowCustomExercise(true)}
          className="w-full flex items-center gap-3 p-4 rounded-2xl border border-dashed border-border hover:bg-secondary/50 transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center">
            <Plus className="text-muted-foreground" size={20} />
          </div>
          <span className="font-medium text-foreground">Crear ejercicio personalizado</span>
        </button>

        {/* Exercise List */}
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-foreground">
            Biblioteca ({filteredExercises.length})
          </h3>
          {filteredExercises.map((exercise, i) => {
            const isSelected = selectedExercises.has(exercise.id);
            return (
              <button
                key={exercise.id}
                onClick={() => toggleExercise(exercise.id)}
                className={cn(
                  "w-full flex items-center gap-3 p-4 rounded-2xl border transition-all text-left animate-fade-in",
                  isSelected 
                    ? "border-primary bg-primary/5" 
                    : "border-border hover:bg-secondary/50"
                )}
                style={{ animationDelay: `${i * 0.02}s` }}
              >
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                  isSelected ? "bg-primary" : "bg-secondary"
                )}>
                  {isSelected ? (
                    <Check size={20} className="text-primary-foreground" />
                  ) : (
                    <Dumbbell size={20} className="text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-foreground">{exercise.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {muscleGroupLabels[exercise.muscleGroup]} • {exercise.equipment}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Fixed Add Button */}
      {selectedExercises.size > 0 && (
        <div className="fixed bottom-20 left-0 right-0 px-4 pb-4 bg-gradient-to-t from-background via-background to-transparent pt-6">
          <div className="max-w-xl mx-auto">
            <Button 
              onClick={handleAddSelected}
              className="w-full h-14 rounded-2xl bg-primary hover:bg-primary/90 font-semibold text-base"
            >
              <Plus size={20} className="mr-2" />
              Añadir {selectedExercises.size} ejercicio{selectedExercises.size > 1 ? 's' : ''}
            </Button>
          </div>
        </div>
      )}

      {/* Custom Exercise Dialog */}
      <Dialog open={showCustomExercise} onOpenChange={setShowCustomExercise}>
        <DialogContent className="rounded-3xl mx-4 max-w-md">
          <DialogHeader>
            <DialogTitle>Ejercicio Personalizado</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Nombre</label>
              <Input
                placeholder="Nombre del ejercicio"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="rounded-2xl h-12"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Grupo muscular</label>
              <div className="flex flex-wrap gap-2">
                {muscleGroups.map(muscle => (
                  <button
                    key={muscle}
                    onClick={() => setCustomMuscle(muscle)}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-sm font-medium transition-colors",
                      customMuscle === muscle 
                        ? "bg-primary text-primary-foreground" 
                        : "bg-secondary text-foreground"
                    )}
                  >
                    {muscleGroupLabels[muscle]}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Equipo</label>
              <Input
                placeholder="Ej: Mancuernas, Barra..."
                value={customEquipment}
                onChange={(e) => setCustomEquipment(e.target.value)}
                className="rounded-2xl h-12"
              />
            </div>
            <Button 
              onClick={handleAddCustom}
              className="w-full h-12 rounded-2xl"
              disabled={!customName.trim()}
            >
              Crear Ejercicio
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
