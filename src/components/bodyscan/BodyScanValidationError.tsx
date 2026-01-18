/**
 * Body Scan Validation Error Modal
 * 
 * Shows when image validation fails with tips to fix the issue.
 */

import React from 'react';
import { AlertTriangle, Camera, X, Ruler, Sun, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type ErrorCode = 'NO_BODY_DETECTED' | 'PARTIAL_BODY' | 'TOO_CLOSE' | 'TOO_FAR' | 'LOW_CONFIDENCE';

interface BodyScanValidationErrorProps {
  errorCode: ErrorCode;
  errorMessage: string;
  tips?: string[];
  onRetry: () => void;
  onDismiss: () => void;
}

const ERROR_CONFIG: Record<ErrorCode, { icon: React.ReactNode; color: string }> = {
  NO_BODY_DETECTED: {
    icon: <User size={32} />,
    color: 'from-red-500 to-red-600',
  },
  PARTIAL_BODY: {
    icon: <Ruler size={32} />,
    color: 'from-orange-500 to-orange-600',
  },
  TOO_CLOSE: {
    icon: <Ruler size={32} />,
    color: 'from-yellow-500 to-yellow-600',
  },
  TOO_FAR: {
    icon: <Ruler size={32} />,
    color: 'from-blue-500 to-blue-600',
  },
  LOW_CONFIDENCE: {
    icon: <Sun size={32} />,
    color: 'from-purple-500 to-purple-600',
  },
};

export const BodyScanValidationError: React.FC<BodyScanValidationErrorProps> = ({
  errorCode,
  errorMessage,
  tips = [],
  onRetry,
  onDismiss,
}) => {
  const config = ERROR_CONFIG[errorCode] || ERROR_CONFIG.NO_BODY_DETECTED;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-4">
      <div className="bg-card rounded-3xl w-full max-w-md overflow-hidden animate-slide-in-bottom">
        {/* Header */}
        <div className="relative p-6 pb-4">
          <button
            onClick={onDismiss}
            className="absolute top-4 right-4 p-2 hover:bg-secondary rounded-xl transition-colors"
          >
            <X size={20} className="text-muted-foreground" />
          </button>

          <div className="flex flex-col items-center text-center">
            <div 
              className={cn(
                "w-16 h-16 rounded-2xl bg-gradient-to-br flex items-center justify-center mb-4 text-white",
                config.color
              )}
            >
              {config.icon}
            </div>
            
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle size={18} className="text-destructive" />
              <span className="text-sm font-medium text-destructive">Imagen no válida</span>
            </div>

            <h3 className="text-xl font-bold text-foreground mb-2">
              {errorCode === 'NO_BODY_DETECTED' && 'No se detectó tu cuerpo'}
              {errorCode === 'PARTIAL_BODY' && 'Cuerpo parcialmente visible'}
              {errorCode === 'TOO_CLOSE' && 'Demasiado cerca'}
              {errorCode === 'TOO_FAR' && 'Demasiado lejos'}
              {errorCode === 'LOW_CONFIDENCE' && 'Detección con baja confianza'}
            </h3>

            <p className="text-muted-foreground text-sm">
              {errorMessage}
            </p>
          </div>
        </div>

        {/* Tips */}
        {tips.length > 0 && (
          <div className="px-6 py-4 bg-secondary/30 border-t border-b border-border/50">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
              Consejos para mejorar
            </p>
            <ul className="space-y-2">
              {tips.map((tip, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                  <span className="text-primary mt-0.5">→</span>
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Visual guide */}
        <div className="p-6 pt-4">
          <div className="flex items-center justify-center gap-4 mb-6">
            {/* Wrong example */}
            <div className="text-center">
              <div className="w-16 h-24 mx-auto rounded-lg border-2 border-destructive/50 bg-destructive/5 flex items-center justify-center mb-2">
                <div className="w-8 h-10 rounded bg-muted-foreground/20" />
              </div>
              <span className="text-xs text-destructive">✗ Incorrecto</span>
            </div>
            
            {/* Right example */}
            <div className="text-center">
              <div className="w-16 h-24 mx-auto rounded-lg border-2 border-success/50 bg-success/5 flex items-center justify-center mb-2">
                <div className="w-6 h-16 rounded bg-success/30" />
              </div>
              <span className="text-xs text-success">✓ Correcto</span>
            </div>
          </div>

          <div className="space-y-3">
            <Button
              onClick={onRetry}
              className="w-full h-12 rounded-2xl"
            >
              <Camera size={18} className="mr-2" />
              Tomar otra foto
            </Button>
            
            <Button
              variant="ghost"
              onClick={onDismiss}
              className="w-full text-muted-foreground"
            >
              Cancelar
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
