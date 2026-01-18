import React, { useState } from 'react';
import { Plus, MoreVertical, Check, Copy, Trash2, ChevronRight, Dumbbell, Sparkles, Loader2, Calendar } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { WorkoutHistorySheet } from '@/components/workout/WorkoutHistorySheet';
import { toast } from 'sonner';
import { getAuthToken } from '@/hooks/useAuthSession';

const GENERATE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-program`;

export const ProgramsView: React.FC = () => {
  const { 
    programs, 
    setActiveProgram, 
    deleteProgram, 
    duplicateProgram, 
    createProgram,
    navigate,
    selectProgram,
    userProfile
  } = useApp();
  
  const [showNewProgram, setShowNewProgram] = useState(false);
  const [newProgramName, setNewProgramName] = useState('');
  const [newProgramDesc, setNewProgramDesc] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);

  const handleCreateProgram = () => {
    if (newProgramName.trim()) {
      createProgram({
        name: newProgramName.trim(),
        description: newProgramDesc.trim(),
        workouts: [],
      });
      setNewProgramName('');
      setNewProgramDesc('');
      setShowNewProgram(false);
    }
  };

  const handleProgramClick = (id: string) => {
    selectProgram(id);
    navigate('program-detail');
  };

  const handleGenerateProgram = async () => {
    setIsGenerating(true);
    setShowGenerateDialog(false);
    
    try {
      const token = await getAuthToken();
      if (!token) {
        throw new Error('Debes iniciar sesión para generar un programa');
      }

      // Build profile object with only valid non-zero values to avoid validation errors
      const cleanProfile: Record<string, unknown> = {};
      if (userProfile?.name) cleanProfile.name = userProfile.name;
      if (userProfile?.age && userProfile.age > 0) cleanProfile.age = userProfile.age;
      if (userProfile?.weight && userProfile.weight >= 20) cleanProfile.weight = userProfile.weight;
      if (userProfile?.height && userProfile.height >= 50) cleanProfile.height = userProfile.height;
      if (userProfile?.experience) cleanProfile.experience = userProfile.experience;
      if (userProfile?.goal) cleanProfile.goal = userProfile.goal;
      if (userProfile?.trainingDays && userProfile.trainingDays > 0) cleanProfile.trainingDays = userProfile.trainingDays;
      if (userProfile?.focusAreas?.length) cleanProfile.focusAreas = userProfile.focusAreas;

      const response = await fetch(GENERATE_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ userProfile: cleanProfile }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Error al generar programa');
      }

      const data = await response.json();
      
      if (data.program) {
        createProgram({
          name: data.program.name || 'Programa AI',
          description: data.program.description || 'Programa generado por IA',
          workouts: data.program.workouts || [],
        });
        toast.success('¡Programa generado exitosamente!');
      }
    } catch (error) {
      console.error('Generate program error:', error);
      toast.error(error instanceof Error ? error.message : 'Error al generar programa');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header 
        title="Programas" 
        rightAction={
          <div className="flex items-center gap-2">
            {/* History Button */}
            <button 
              onClick={() => setShowHistory(true)}
              className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-foreground hover:bg-secondary/80 transition-colors"
            >
              <Calendar size={20} />
            </button>
            {/* New Program Button */}
            <button 
              onClick={() => setShowNewProgram(true)}
              className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground"
            >
              <Plus size={20} />
            </button>
          </div>
        }
      />

      <div className="px-4 py-4 space-y-4">
        {/* AI Generate Button */}
        <button
          onClick={() => setShowGenerateDialog(true)}
          disabled={isGenerating}
          className="w-full flex items-center gap-3 p-4 rounded-2xl bg-gradient-to-r from-accent/10 to-primary/10 border border-accent/30 hover:border-accent/50 transition-all"
        >
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent to-primary flex items-center justify-center">
            {isGenerating ? (
              <Loader2 className="text-white animate-spin" size={24} />
            ) : (
              <Sparkles className="text-white" size={24} />
            )}
          </div>
          <div className="flex-1 text-left">
            <p className="font-semibold text-foreground">
              {isGenerating ? 'Generando programa...' : 'Generar con AI'}
            </p>
            <p className="text-xs text-muted-foreground">
              {isGenerating 
                ? 'Analizando tu perfil y objetivos' 
                : 'Crea un programa personalizado automáticamente'}
            </p>
          </div>
          {!isGenerating && <ChevronRight className="text-muted-foreground" size={20} />}
        </button>

        {programs.length === 0 ? (
          <div className="text-center py-12 animate-fade-in">
            <div className="w-20 h-20 mx-auto rounded-3xl bg-secondary flex items-center justify-center mb-4">
              <Dumbbell className="text-muted-foreground" size={40} />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Sin programas</h3>
            <p className="text-muted-foreground mb-6">Crea tu primer programa de entrenamiento</p>
            <Button onClick={() => setShowNewProgram(true)} className="rounded-2xl">
              <Plus size={18} className="mr-2" />
              Crear Programa
            </Button>
          </div>
        ) : (
          <>
            <h3 className="text-sm font-semibold text-foreground">Mis Programas ({programs.length})</h3>
            {programs.map((program, i) => (
              <FitnessCard 
                key={program.id} 
                variant="interactive"
                onClick={() => handleProgramClick(program.id)}
                className={cn("animate-slide-up", `stagger-${i + 1}`)}
              >
                <div className="flex items-start justify-between">
                <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-semibold text-foreground">{program.name}</h3>
                      {program.isActive && (
                        <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <Check size={12} />
                          Activo
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">{program.description}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {program.workouts.length} {program.workouts.length === 1 ? 'día' : 'días'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <button className="p-2 hover:bg-secondary rounded-xl transition-colors">
                          <MoreVertical size={18} className="text-muted-foreground" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="rounded-xl">
                        {!program.isActive && (
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setActiveProgram(program.id); }}>
                            <Check size={16} className="mr-2" />
                            Establecer como activo
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); duplicateProgram(program.id); }}>
                          <Copy size={16} className="mr-2" />
                          Duplicar
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={(e) => { e.stopPropagation(); deleteProgram(program.id); }}
                          className="text-destructive focus:text-destructive"
                        >
                          <Trash2 size={16} className="mr-2" />
                          Eliminar
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <ChevronRight size={18} className="text-muted-foreground" />
                  </div>
                </div>
              </FitnessCard>
            ))}
          </>
        )}
      </div>

      {/* Workout History Sheet */}
      <WorkoutHistorySheet open={showHistory} onOpenChange={setShowHistory} />

      {/* Generate Program Dialog */}
      <Dialog open={showGenerateDialog} onOpenChange={setShowGenerateDialog}>
        <DialogContent className="rounded-3xl mx-4 max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="text-accent" size={20} />
              Generar Programa con AI
            </DialogTitle>
            <DialogDescription>
              Crearemos un programa personalizado basado en tu perfil
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="bg-secondary/50 rounded-2xl p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Objetivo</span>
                <span className="font-medium text-foreground capitalize">
                  {userProfile?.goal?.replace('_', ' ') || 'General'}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Nivel</span>
                <span className="font-medium text-foreground capitalize">
                  {userProfile?.experience || 'Intermedio'}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Días/semana</span>
                <span className="font-medium text-foreground">
                  {userProfile?.trainingDays || 3} días
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Áreas de enfoque</span>
                <span className="font-medium text-foreground">
                  {userProfile?.focusAreas?.length 
                    ? userProfile.focusAreas.slice(0, 2).join(', ')
                    : 'Cuerpo completo'}
                </span>
              </div>
            </div>
            
            <p className="text-xs text-muted-foreground text-center">
              Puedes actualizar tu perfil en Ajustes → Objetivos para mejores resultados
            </p>
            
            <Button 
              onClick={handleGenerateProgram}
              className="w-full h-12 rounded-2xl bg-gradient-to-r from-accent to-primary hover:opacity-90"
            >
              <Sparkles size={18} className="mr-2" />
              Generar Programa
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* New Program Dialog */}
      <Dialog open={showNewProgram} onOpenChange={setShowNewProgram}>
        <DialogContent className="rounded-3xl mx-4 max-w-md">
          <DialogHeader>
            <DialogTitle>Nuevo Programa</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Nombre</label>
              <Input
                placeholder="Ej: Full Body 3 días"
                value={newProgramName}
                onChange={(e) => setNewProgramName(e.target.value)}
                className="rounded-2xl h-12"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Descripción</label>
              <Textarea
                placeholder="Describe tu programa..."
                value={newProgramDesc}
                onChange={(e) => setNewProgramDesc(e.target.value)}
                className="rounded-2xl resize-none"
                rows={3}
              />
            </div>
            <Button 
              onClick={handleCreateProgram}
              className="w-full h-12 rounded-2xl"
              disabled={!newProgramName.trim()}
            >
              Crear Programa
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
