import React, { useState, useMemo } from 'react';
import { Search, TrendingUp, Calendar, Dumbbell, AlertCircle } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { muscleGroupLabels } from '@/data/seedData';
import { cn } from '@/lib/utils';

export const ExerciseStatsView: React.FC = () => {
  const { getAllExercises, getExerciseHistory, getExerciseStats } = useApp();
  const [selectedExercise, setSelectedExercise] = useState<string>('');
  const [search, setSearch] = useState('');

  const exercises = getAllExercises();

  const filteredExercises = useMemo(() => {
    return exercises.filter(ex => 
      ex.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [exercises, search]);

  const selectedEx = exercises.find(ex => ex.id === selectedExercise);
  
  // Get real data from completed sessions
  const exerciseHistory = selectedExercise ? getExerciseHistory(selectedExercise) : [];
  const exerciseStats = selectedExercise ? getExerciseStats(selectedExercise) : { maxWeight: 0, maxReps: 0, totalVolume: 0, sessions: 0 };

  const hasData = exerciseStats.sessions > 0;

  // Empty state for no data
  const EmptyState = ({ message }: { message: string }) => (
    <div className="text-center py-8">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-secondary flex items-center justify-center mb-4">
        <AlertCircle className="text-muted-foreground" size={28} />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">
        Sin datos
      </h3>
      <p className="text-muted-foreground text-sm">
        {message}
      </p>
    </div>
  );

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header title="Estadísticas" showBack />

      <div className="px-4 py-4 space-y-4">
        {/* Exercise Selector */}
        <FitnessCard className="animate-fade-in">
          <label className="text-sm font-medium text-foreground mb-2 block">
            Selecciona un ejercicio
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <Input
              placeholder="Buscar ejercicios..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 rounded-xl mb-2"
            />
          </div>
          <Select value={selectedExercise} onValueChange={setSelectedExercise}>
            <SelectTrigger className="rounded-xl h-12">
              <SelectValue placeholder="Elegir ejercicio" />
            </SelectTrigger>
            <SelectContent className="rounded-xl max-h-64">
              {filteredExercises.map(ex => (
                <SelectItem key={ex.id} value={ex.id}>
                  <div className="flex items-center gap-2">
                    <span>{ex.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {muscleGroupLabels[ex.muscleGroup]}
                    </span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FitnessCard>

        {selectedExercise && (
          <>
            {hasData ? (
              <>
                {/* Stats Summary */}
                <div className="grid grid-cols-2 gap-4">
                  <FitnessCard className="animate-slide-up">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp size={16} className="text-primary" />
                      <span className="text-sm text-muted-foreground">PR Peso</span>
                    </div>
                    <p className="text-2xl font-bold text-foreground">{exerciseStats.maxWeight} kg</p>
                  </FitnessCard>

                  <FitnessCard className="animate-slide-up stagger-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Dumbbell size={16} className="text-accent" />
                      <span className="text-sm text-muted-foreground">PR Reps</span>
                    </div>
                    <p className="text-2xl font-bold text-foreground">{exerciseStats.maxReps}</p>
                  </FitnessCard>

                  <FitnessCard className="animate-slide-up stagger-2">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp size={16} className="text-success" />
                      <span className="text-sm text-muted-foreground">Volumen total</span>
                    </div>
                    <p className="text-2xl font-bold text-foreground">
                      {exerciseStats.totalVolume >= 1000 
                        ? `${(exerciseStats.totalVolume / 1000).toFixed(1)}k kg`
                        : `${exerciseStats.totalVolume} kg`
                      }
                    </p>
                  </FitnessCard>

                  <FitnessCard className="animate-slide-up stagger-3">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar size={16} className="text-foreground" />
                      <span className="text-sm text-muted-foreground">Sesiones</span>
                    </div>
                    <p className="text-2xl font-bold text-foreground">{exerciseStats.sessions}</p>
                  </FitnessCard>
                </div>

                {/* Progress Chart */}
                <FitnessCard variant="large" className="animate-slide-up stagger-4">
                  <h3 className="font-semibold text-foreground mb-4">Progreso de peso</h3>
                  <div className="h-32 flex items-end justify-around gap-3">
                    {exerciseHistory.slice(-7).reverse().map((entry, i) => {
                      const maxWeight = Math.max(...exerciseHistory.map(h => h.weight), 1);
                      return (
                        <div key={i} className="flex-1 flex flex-col items-center gap-2">
                          <div 
                            className="w-full bg-primary rounded-t-lg transition-all duration-500"
                            style={{ 
                              height: `${(entry.weight / maxWeight) * 100}%`,
                              animationDelay: `${i * 0.1}s`
                            }}
                          />
                          <span className="text-[10px] text-muted-foreground">
                            {entry.weight}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </FitnessCard>

                {/* History */}
                <FitnessCard variant="large" className="animate-slide-up stagger-5">
                  <h3 className="font-semibold text-foreground mb-4">Historial</h3>
                  <div className="space-y-3">
                    {exerciseHistory.slice(0, 10).map((entry, i) => (
                      <div 
                        key={i} 
                        className="flex items-center justify-between py-2 border-b border-border/50 last:border-0"
                      >
                        <div>
                          <p className="font-medium text-foreground">
                            {entry.weight} kg × {entry.reps} reps
                          </p>
                          <p className="text-xs text-muted-foreground">{entry.sets} series</p>
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {new Date(entry.date).toLocaleDateString('es-ES', { 
                            day: 'numeric', 
                            month: 'short' 
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                </FitnessCard>
              </>
            ) : (
              <FitnessCard variant="large" className="animate-fade-in">
                <EmptyState message={`Aún no has registrado sesiones con ${selectedEx?.name || 'este ejercicio'}`} />
              </FitnessCard>
            )}
          </>
        )}

        {!selectedExercise && (
          <div className="text-center py-12 animate-fade-in">
            <div className="w-20 h-20 mx-auto rounded-3xl bg-secondary flex items-center justify-center mb-4">
              <TrendingUp className="text-muted-foreground" size={40} />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">
              Selecciona un ejercicio
            </h3>
            <p className="text-muted-foreground text-sm">
              Elige un ejercicio para ver tus estadísticas y progreso
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
