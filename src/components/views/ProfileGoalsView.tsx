import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { experienceLevels, goals } from '@/constants/goals';

export const ProfileGoalsView: React.FC = () => {
  const { userProfile, updateProfile, goBack } = useApp();
  
  const [experience, setExperience] = useState(userProfile?.experience || 'beginner');
  const [goal, setGoal] = useState(userProfile?.goal || 'maintain');

  const handleSave = () => {
    updateProfile({ experience, goal });
    goBack();
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header title="Objetivos" showBack />

      <div className="px-4 py-4 space-y-6">
        {/* Experience */}
        <div className="animate-slide-up">
          <h2 className="text-lg font-semibold text-foreground mb-4">Nivel de experiencia</h2>
          <div className="space-y-3">
            {experienceLevels.map((level) => (
              <button
                key={level.id}
                onClick={() => setExperience(level.id)}
                className={cn(
                  "w-full card-fitness-lg text-left transition-all",
                  experience === level.id 
                    ? "ring-2 ring-primary bg-primary/5" 
                    : "hover:bg-secondary/50"
                )}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-foreground mb-1">{level.label}</p>
                    <p className="text-sm text-muted-foreground">{level.description}</p>
                  </div>
                  {experience === level.id && (
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                      <Check size={16} className="text-primary-foreground" />
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Goal */}
        <div className="animate-slide-up stagger-1">
          <h2 className="text-lg font-semibold text-foreground mb-4">Tu objetivo</h2>
          <div className="grid grid-cols-2 gap-4">
            {goals.map((g) => (
              <button
                key={g.id}
                onClick={() => setGoal(g.id)}
                className={cn(
                  "card-fitness-lg text-center py-8 transition-all",
                  goal === g.id 
                    ? "ring-2 ring-primary bg-primary/5" 
                    : "hover:bg-secondary/50"
                )}
              >
                <span className="text-4xl mb-3 block">{g.icon}</span>
                <p className="font-semibold text-foreground">{g.label}</p>
              </button>
            ))}
          </div>
        </div>

        <Button 
          onClick={handleSave}
          className="w-full h-14 rounded-2xl"
        >
          Guardar Cambios
        </Button>
      </div>
    </div>
  );
};
