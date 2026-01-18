import React, { useState } from 'react';
import { ChevronRight, ChevronLeft, Check, Scale, Ruler, Calendar, Target, Dumbbell, Clock, Activity, Heart, Utensils, Moon, Zap } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { experienceLevels, goals } from '@/constants/goals';

type Step = 'body' | 'experience' | 'goal' | 'availability' | 'focus' | 'lifestyle';

interface BodyData {
  age: number;
  weight: number;
  height: number;
}

const daysPerWeek = [
  { id: '2', label: '2 días', description: 'Perfecto para empezar' },
  { id: '3', label: '3 días', description: 'Balance ideal' },
  { id: '4', label: '4 días', description: 'Progreso constante' },
  { id: '5', label: '5 días', description: 'Dedicación seria' },
  { id: '6', label: '6 días', description: 'Atleta comprometido' },
] as const;

const focusAreas = [
  { id: 'upper', label: 'Tren Superior', icon: Dumbbell },
  { id: 'lower', label: 'Tren Inferior', icon: Activity },
  { id: 'core', label: 'Core', icon: Target },
  { id: 'full', label: 'Full Body', icon: Zap },
] as const;

const lifestyleQuestions = [
  { id: 'sleep', label: '¿Cuántas horas duermes?', icon: Moon, options: ['Menos de 6h', '6-7h', '7-8h', 'Más de 8h'] },
  { id: 'nutrition', label: '¿Cómo es tu alimentación?', icon: Utensils, options: ['Poco saludable', 'Regular', 'Saludable', 'Muy controlada'] },
  { id: 'stress', label: '¿Nivel de estrés?', icon: Heart, options: ['Alto', 'Moderado', 'Bajo', 'Muy bajo'] },
] as const;

export const OnboardingView: React.FC = () => {
  const { completeOnboarding, userProfile } = useApp();
  const [step, setStep] = useState<Step>('body');
  const [bodyData, setBodyData] = useState<BodyData>({ age: 25, weight: 70, height: 170 });
  const [experience, setExperience] = useState<typeof experienceLevels[number]['id']>('beginner');
  const [goal, setGoal] = useState<typeof goals[number]['id']>('maintain');
  const [trainingDays, setTrainingDays] = useState('3');
  const [focusArea, setFocusArea] = useState<string[]>(['full']);
  const [lifestyle, setLifestyle] = useState({
    sleep: '7-8h',
    nutrition: 'Regular',
    stress: 'Moderado',
  });

  const steps: Step[] = ['body', 'experience', 'goal', 'availability', 'focus', 'lifestyle'];
  const stepIndex = steps.indexOf(step);
  const totalSteps = steps.length;

  const handleNext = () => {
    const currentIndex = steps.indexOf(step);
    if (currentIndex < steps.length - 1) {
      setStep(steps[currentIndex + 1]);
    } else {
      completeOnboarding({
        age: bodyData.age,
        weight: bodyData.weight,
        height: bodyData.height,
        experience,
        goal,
        trainingDays: parseInt(trainingDays),
        focusAreas: focusArea,
        lifestyle,
      });
    }
  };

  const handleBack = () => {
    const currentIndex = steps.indexOf(step);
    if (currentIndex > 0) {
      setStep(steps[currentIndex - 1]);
    }
  };

  const toggleFocusArea = (id: string) => {
    if (focusArea.includes(id)) {
      setFocusArea(focusArea.filter(f => f !== id));
    } else {
      setFocusArea([...focusArea, id]);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col safe-area-inset">
      {/* Header */}
      <div className="px-6 pt-safe py-6">
        <div className="flex items-center gap-4 mb-6">
          {step !== 'body' && (
            <button onClick={handleBack} className="p-2 -ml-2 hover:bg-secondary rounded-xl transition-colors">
              <ChevronLeft size={24} className="text-foreground" />
            </button>
          )}
          <div className="flex-1">
            <p className="text-sm text-muted-foreground">Paso {stepIndex + 1} de {totalSteps}</p>
            <h1 className="text-2xl font-bold text-foreground">
              {step === 'body' && 'Tus datos básicos'}
              {step === 'experience' && 'Tu experiencia'}
              {step === 'goal' && 'Tu objetivo principal'}
              {step === 'availability' && '¿Cuántos días puedes entrenar?'}
              {step === 'focus' && '¿Qué áreas quieres trabajar?'}
              {step === 'lifestyle' && 'Tu estilo de vida'}
            </h1>
          </div>
        </div>
        
        {/* Progress bar */}
        <div className="flex gap-2">
          {steps.map((_, i) => (
            <div 
              key={i} 
              className={cn(
                "h-1 flex-1 rounded-full transition-all duration-300",
                i <= stepIndex ? "bg-primary" : "bg-secondary"
              )} 
            />
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-6 py-4 overflow-auto">
        {step === 'body' && (
          <div className="space-y-6 animate-slide-up">
            <div className="card-fitness-lg">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Calendar className="text-primary" size={20} />
                </div>
                <label className="font-medium text-foreground">Edad</label>
              </div>
              <Input
                type="number"
                value={bodyData.age}
                onChange={(e) => setBodyData(d => ({ ...d, age: parseInt(e.target.value) || 0 }))}
                className="h-14 text-2xl font-semibold text-center rounded-2xl"
                min={14}
                max={100}
              />
              <p className="text-center text-sm text-muted-foreground mt-2">años</p>
            </div>

            <div className="card-fitness-lg">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Scale className="text-primary" size={20} />
                </div>
                <label className="font-medium text-foreground">Peso</label>
              </div>
              <Input
                type="number"
                value={bodyData.weight}
                onChange={(e) => setBodyData(d => ({ ...d, weight: parseFloat(e.target.value) || 0 }))}
                className="h-14 text-2xl font-semibold text-center rounded-2xl"
                min={30}
                max={300}
                step={0.1}
              />
              <p className="text-center text-sm text-muted-foreground mt-2">kg</p>
            </div>

            <div className="card-fitness-lg">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Ruler className="text-primary" size={20} />
                </div>
                <label className="font-medium text-foreground">Altura</label>
              </div>
              <Input
                type="number"
                value={bodyData.height}
                onChange={(e) => setBodyData(d => ({ ...d, height: parseInt(e.target.value) || 0 }))}
                className="h-14 text-2xl font-semibold text-center rounded-2xl"
                min={100}
                max={250}
              />
              <p className="text-center text-sm text-muted-foreground mt-2">cm</p>
            </div>
          </div>
        )}

        {step === 'experience' && (
          <div className="space-y-4 animate-slide-up">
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
        )}

        {step === 'goal' && (
          <div className="grid grid-cols-2 gap-4 animate-slide-up">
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
        )}

        {step === 'availability' && (
          <div className="space-y-4 animate-slide-up">
            <div className="flex items-center gap-3 mb-4">
              <Clock className="text-primary" size={24} />
              <p className="text-muted-foreground">Esto nos ayudará a crear una rutina adaptada a tu tiempo</p>
            </div>
            {daysPerWeek.map((day) => (
              <button
                key={day.id}
                onClick={() => setTrainingDays(day.id)}
                className={cn(
                  "w-full card-fitness-lg text-left transition-all",
                  trainingDays === day.id 
                    ? "ring-2 ring-primary bg-primary/5" 
                    : "hover:bg-secondary/50"
                )}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-foreground mb-1">{day.label}</p>
                    <p className="text-sm text-muted-foreground">{day.description}</p>
                  </div>
                  {trainingDays === day.id && (
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                      <Check size={16} className="text-primary-foreground" />
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}

        {step === 'focus' && (
          <div className="space-y-4 animate-slide-up">
            <p className="text-muted-foreground mb-4">Puedes seleccionar varias opciones</p>
            <div className="grid grid-cols-2 gap-4">
              {focusAreas.map((area) => {
                const Icon = area.icon;
                return (
                  <button
                    key={area.id}
                    onClick={() => toggleFocusArea(area.id)}
                    className={cn(
                      "card-fitness-lg text-center py-8 transition-all",
                      focusArea.includes(area.id)
                        ? "ring-2 ring-primary bg-primary/5" 
                        : "hover:bg-secondary/50"
                    )}
                  >
                    <div className={cn(
                      "w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3",
                      focusArea.includes(area.id) ? "bg-primary" : "bg-secondary"
                    )}>
                      <Icon size={24} className={focusArea.includes(area.id) ? "text-primary-foreground" : "text-foreground"} />
                    </div>
                    <p className="font-semibold text-foreground">{area.label}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 'lifestyle' && (
          <div className="space-y-6 animate-slide-up">
            <p className="text-muted-foreground">Conocer tu estilo de vida nos ayuda a personalizar mejor tus recomendaciones</p>
            {lifestyleQuestions.map((question) => {
              const Icon = question.icon;
              return (
                <div key={question.id} className="card-fitness-lg">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Icon className="text-primary" size={20} />
                    </div>
                    <label className="font-medium text-foreground">{question.label}</label>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {question.options.map((option) => (
                      <button
                        key={option}
                        onClick={() => setLifestyle(l => ({ ...l, [question.id]: option }))}
                        className={cn(
                          "py-3 px-4 rounded-xl text-sm font-medium transition-all",
                          lifestyle[question.id as keyof typeof lifestyle] === option
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-foreground hover:bg-secondary/80"
                        )}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-6 py-6 pb-safe">
        <Button 
          onClick={handleNext}
          className="w-full h-14 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-base"
          disabled={step === 'focus' && focusArea.length === 0}
        >
          {step === 'lifestyle' ? (
            <>
              <Check className="mr-2" size={20} />
              Crear Mi Rutina
            </>
          ) : (
            <>
              Continuar
              <ChevronRight className="ml-2" size={20} />
            </>
          )}
        </Button>
      </div>
    </div>
  );
};
