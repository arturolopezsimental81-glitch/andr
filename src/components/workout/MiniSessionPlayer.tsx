/**
 * Mini Session Player
 * 
 * Floating component that shows when workout session is minimized.
 * Allows user to resume or discard the workout from anywhere in the app.
 */

import React, { useState } from 'react';
import { Play, Clock, Dumbbell, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface MiniSessionPlayerProps {
  workoutName: string;
  elapsedTime: string;
  exerciseCount: number;
  completedSets: number;
  totalSets: number;
  onResume: () => void;
  onDiscard?: () => void;
  className?: string;
}

export const MiniSessionPlayer: React.FC<MiniSessionPlayerProps> = ({
  workoutName,
  elapsedTime,
  exerciseCount,
  completedSets,
  totalSets,
  onResume,
  onDiscard,
  className,
}) => {
  const [showDiscardDialog, setShowDiscardDialog] = useState(false);
  const progress = totalSets > 0 ? (completedSets / totalSets) * 100 : 0;

  const handleDiscardClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowDiscardDialog(true);
  };

  const handleConfirmDiscard = () => {
    setShowDiscardDialog(false);
    onDiscard?.();
  };

  return (
    <>
      <div
        className={cn(
          "fixed bottom-24 left-4 right-4 max-w-xl mx-auto z-40",
          "bg-primary text-primary-foreground rounded-2xl shadow-lg",
          "animate-slide-in-bottom",
          className
        )}
      >
        {/* Progress bar background */}
        <div 
          className="absolute inset-0 bg-primary-foreground/10 rounded-2xl overflow-hidden"
        >
          <div 
            className="h-full bg-primary-foreground/20 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="relative flex items-center gap-3 p-4">
          {/* Resume button */}
          <button
            onClick={onResume}
            className="w-12 h-12 rounded-xl bg-primary-foreground/20 flex items-center justify-center shrink-0 hover:bg-primary-foreground/30 active:scale-95 transition-all"
          >
            <Play size={24} fill="currentColor" />
          </button>

          {/* Info - clicking this also resumes */}
          <button onClick={onResume} className="flex-1 text-left min-w-0">
            <p className="font-semibold truncate">{workoutName}</p>
            <div className="flex items-center gap-3 text-sm opacity-80">
              <span className="flex items-center gap-1">
                <Clock size={14} />
                {elapsedTime}
              </span>
              <span className="flex items-center gap-1">
                <Dumbbell size={14} />
                {completedSets}/{totalSets} sets
              </span>
            </div>
          </button>

          {/* Discard button */}
          {onDiscard && (
            <button
              onClick={handleDiscardClick}
              className="w-10 h-10 rounded-lg bg-primary-foreground/10 flex items-center justify-center shrink-0 hover:bg-destructive/80 active:scale-95 transition-all"
              title="Descartar entrenamiento"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Discard Confirmation Dialog */}
      <AlertDialog open={showDiscardDialog} onOpenChange={setShowDiscardDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Descartar entrenamiento?</AlertDialogTitle>
            <AlertDialogDescription>
              Se perderá todo el progreso de esta sesión. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleConfirmDiscard}
              className="bg-destructive hover:bg-destructive/90"
            >
              Descartar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
