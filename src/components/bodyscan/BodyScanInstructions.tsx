/**
 * Body Scan Instructions Carousel
 * 
 * Shows step-by-step instructions before starting the scan.
 */

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Check, Camera, Sun, Ruler, Shirt } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface BodyScanInstructionsProps {
  onComplete: () => void;
  onBack: () => void;
}

const INSTRUCTIONS = [
  {
    icon: Ruler,
    title: 'Posiciónate a buena distancia',
    description: 'Colócate a 2-3 metros de la cámara para que todo tu cuerpo sea visible.',
    tip: 'Usa un trípode o apoya el teléfono en una superficie estable.',
    color: 'from-blue-500 to-blue-600',
  },
  {
    icon: Camera,
    title: 'Cuerpo completo visible',
    description: 'Asegúrate de que se vea desde tu cabeza hasta debajo de las rodillas.',
    tip: 'Evita cortar partes del cuerpo en la imagen.',
    color: 'from-green-500 to-green-600',
  },
  {
    icon: Shirt,
    title: 'Usa ropa ajustada',
    description: 'La ropa ajustada permite una mejor detección de tu silueta corporal.',
    tip: 'Evita ropa muy holgada que oculte la forma de tu cuerpo.',
    color: 'from-purple-500 to-purple-600',
  },
  {
    icon: Sun,
    title: 'Buena iluminación',
    description: 'Usa luz natural o artificial uniforme. Evita contraluz.',
    tip: 'Colócate frente a una ventana o en un lugar bien iluminado.',
    color: 'from-yellow-500 to-orange-500',
  },
];

export const BodyScanInstructions: React.FC<BodyScanInstructionsProps> = ({
  onComplete,
  onBack,
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [viewedSteps, setViewedSteps] = useState<Set<number>>(new Set([0]));

  const handleNext = () => {
    if (currentStep < INSTRUCTIONS.length - 1) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      setViewedSteps(prev => new Set([...prev, nextStep]));
    } else {
      onComplete();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    } else {
      onBack();
    }
  };

  const handleDotClick = (index: number) => {
    setCurrentStep(index);
    setViewedSteps(prev => new Set([...prev, index]));
  };

  const instruction = INSTRUCTIONS[currentStep];
  const Icon = instruction.icon;
  const allViewed = viewedSteps.size === INSTRUCTIONS.length;

  return (
    <div className="min-h-screen bg-background flex flex-col pb-safe">
      {/* Progress indicator */}
      <div className="px-4 pt-4">
        <div className="flex items-center justify-between mb-2">
          <button 
            onClick={handlePrev}
            className="p-2 hover:bg-secondary rounded-xl transition-colors"
          >
            <ChevronLeft size={24} className="text-foreground" />
          </button>
          <span className="text-sm text-muted-foreground">
            Paso {currentStep + 1} de {INSTRUCTIONS.length}
          </span>
          <div className="w-10" /> {/* Spacer */}
        </div>
        <div className="h-1 bg-secondary rounded-full overflow-hidden">
          <div 
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${((currentStep + 1) / INSTRUCTIONS.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        {/* Icon */}
        <div 
          className={cn(
            "w-24 h-24 rounded-3xl bg-gradient-to-br flex items-center justify-center mb-8 shadow-xl",
            instruction.color
          )}
        >
          <Icon className="text-white" size={40} />
        </div>

        {/* Title */}
        <h2 className="text-2xl font-bold text-foreground text-center mb-4">
          {instruction.title}
        </h2>

        {/* Description */}
        <p className="text-muted-foreground text-center text-lg mb-6 max-w-xs">
          {instruction.description}
        </p>

        {/* Tip */}
        <div className="bg-card border border-border/50 rounded-2xl p-4 max-w-xs w-full">
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
              <span className="text-primary text-sm">💡</span>
            </div>
            <p className="text-sm text-muted-foreground">
              {instruction.tip}
            </p>
          </div>
        </div>
      </div>

      {/* Dots */}
      <div className="flex items-center justify-center gap-2 py-4">
        {INSTRUCTIONS.map((_, index) => (
          <button
            key={index}
            onClick={() => handleDotClick(index)}
            className={cn(
              "w-2.5 h-2.5 rounded-full transition-all duration-300",
              currentStep === index 
                ? "w-8 bg-primary" 
                : viewedSteps.has(index)
                ? "bg-primary/50"
                : "bg-secondary"
            )}
          />
        ))}
      </div>

      {/* Actions */}
      <div className="px-4 pb-4 space-y-3">
        <Button
          onClick={handleNext}
          className="w-full h-14 rounded-2xl text-lg font-semibold"
        >
          {currentStep === INSTRUCTIONS.length - 1 ? (
            <>
              <Check size={20} className="mr-2" />
              Entendido, empezar
            </>
          ) : (
            <>
              Siguiente
              <ChevronRight size={20} className="ml-2" />
            </>
          )}
        </Button>

        {allViewed && currentStep !== INSTRUCTIONS.length - 1 && (
          <Button
            variant="ghost"
            onClick={onComplete}
            className="w-full text-muted-foreground"
          >
            Saltar instrucciones
          </Button>
        )}
      </div>
    </div>
  );
};
