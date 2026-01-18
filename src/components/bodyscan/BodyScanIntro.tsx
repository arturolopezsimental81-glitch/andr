/**
 * Body Scan Intro View
 * 
 * Shows before/after comparison slider to demonstrate body scan results.
 */

import React, { useState, useRef } from 'react';
import { ArrowRight, Camera, Sparkles, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { cn } from '@/lib/utils';
import beforeImage from '@/assets/bodyscan-before.png';
import afterImage from '@/assets/bodyscan-after.png';

interface BodyScanIntroProps {
  onContinue: () => void;
  onBack: () => void;
}

export const BodyScanIntro: React.FC<BodyScanIntroProps> = ({ onContinue, onBack }) => {
  const [sliderPosition, setSliderPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  const handleMove = (clientX: number) => {
    if (!containerRef.current || !isDragging.current) return;
    
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(percentage);
  };

  const handleMouseDown = () => {
    isDragging.current = true;
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    handleMove(e.clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    handleMove(e.touches[0].clientX);
  };

  return (
    <div className="min-h-screen bg-background pb-24 safe-area-inset">
      {/* Back button */}
      <div className="px-4 pt-4">
        <button 
          onClick={onBack}
          className="p-2 -ml-2 hover:bg-secondary rounded-xl transition-colors"
        >
          <ChevronLeft size={24} className="text-foreground" />
        </button>
      </div>

      <div className="px-4 pb-6 space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-primary to-progress flex items-center justify-center mb-4">
            <Camera className="text-white" size={28} />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">
            Body Scan con IA
          </h1>
          <p className="text-muted-foreground text-sm max-w-xs mx-auto">
            Analiza tu composición corporal y recibe recomendaciones personalizadas
          </p>
        </div>

        {/* Before/After Comparison Slider */}
        <FitnessCard variant="large" className="overflow-hidden p-0">
          <div 
            ref={containerRef}
            className="relative aspect-[4/5] cursor-col-resize select-none overflow-hidden"
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onMouseMove={handleMouseMove}
            onTouchStart={handleMouseDown}
            onTouchEnd={handleMouseUp}
            onTouchMove={handleTouchMove}
          >
            {/* "After" image (right side - with analysis, base layer) */}
            <div className="absolute inset-0">
              <img 
                src={afterImage} 
                alt="Después" 
                className="w-full h-full object-cover object-top"
                draggable={false}
              />
              {/* Analysis overlay effect */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-[12%] left-[28%] w-7 h-7 rounded-full border-2 border-success animate-pulse" />
                <div className="absolute top-[12%] right-[28%] w-7 h-7 rounded-full border-2 border-success animate-pulse" />
                <div className="absolute top-[22%] left-[26%] w-5 h-10 rounded border-2 border-primary" />
                <div className="absolute top-[22%] right-[26%] w-5 h-10 rounded border-2 border-primary" />
                <div className="absolute top-[38%] inset-x-[32%] h-6 rounded border-2 border-accent" />
              </div>
              {/* Después label - shown on right side */}
              <div className="absolute top-4 right-4 bg-primary backdrop-blur-sm rounded-lg px-3 py-1.5 shadow-lg">
                <span className="text-sm font-semibold text-white">DESPUÉS</span>
              </div>
            </div>

            {/* "Before" image (left side - plain, clipped overlay) */}
            <div 
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
            >
              <img 
                src={beforeImage} 
                alt="Antes" 
                className="w-full h-full object-cover object-top"
                draggable={false}
              />
              {/* Antes label - shown on left side */}
              <div className="absolute top-4 left-4 bg-muted/90 backdrop-blur-sm rounded-lg px-3 py-1.5 shadow-lg">
                <span className="text-sm font-semibold text-muted-foreground">ANTES</span>
              </div>
            </div>

            {/* Slider handle */}
            <div 
              className="absolute top-0 bottom-0 w-1 bg-white shadow-lg"
              style={{ left: `${sliderPosition}%`, transform: 'translateX(-50%)' }}
            >
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white shadow-xl flex items-center justify-center">
                <div className="flex gap-0.5">
                  <div className="w-0.5 h-4 bg-muted-foreground/50 rounded-full" />
                  <div className="w-0.5 h-4 bg-muted-foreground/50 rounded-full" />
                </div>
              </div>
            </div>
          </div>

          <div className="p-3 text-center">
            <p className="text-xs text-muted-foreground">
              Desliza para comparar antes y después del análisis
            </p>
          </div>
        </FitnessCard>

        {/* Features */}
        <div className="space-y-3">
          {[
            { icon: '📊', title: 'Análisis completo', desc: 'Grasa corporal, simetría, postura' },
            { icon: '💪', title: 'Desarrollo muscular', desc: 'Evaluación de cada grupo muscular' },
            { icon: '🎯', title: 'Recomendaciones', desc: 'Consejos personalizados para mejorar' },
          ].map((feature, i) => (
            <div 
              key={i}
              className={cn(
                "flex items-center gap-4 p-4 rounded-2xl bg-card border border-border/50",
                "animate-slide-up"
              )}
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              <span className="text-2xl">{feature.icon}</span>
              <div>
                <p className="font-medium text-foreground">{feature.title}</p>
                <p className="text-sm text-muted-foreground">{feature.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <Button 
          onClick={onContinue}
          className="w-full h-14 rounded-2xl text-lg font-semibold bg-gradient-to-r from-primary to-progress hover:opacity-90 transition-opacity"
        >
          <Sparkles size={20} className="mr-2" />
          Comenzar Escaneo
          <ArrowRight size={20} className="ml-2" />
        </Button>

        <p className="text-xs text-center text-muted-foreground px-4">
          Tu privacidad es importante. Las fotos solo se procesan para el análisis y no se almacenan en nuestros servidores.
        </p>
      </div>
    </div>
  );
};
