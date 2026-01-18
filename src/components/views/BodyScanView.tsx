import React, { useState, useRef, useEffect } from 'react';
import { Camera, TrendingUp, Loader2, User, Dumbbell, Target, Scale, Star, Lock, Upload } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { Button } from '@/components/ui/button';
import { BodyScanCamera } from '@/components/bodyscan/BodyScanCamera';
import { BodyScanIntro } from '@/components/bodyscan/BodyScanIntro';
import { BodyScanInstructions } from '@/components/bodyscan/BodyScanInstructions';
import { BodyScanValidationError } from '@/components/bodyscan/BodyScanValidationError';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { getAuthToken } from '@/hooks/useAuthSession';
import { usePremiumStatus } from '@/hooks/usePremiumStatus';
import { validateBodyImage, initializePoseDetector } from '@/utils/poseValidation';
import { safeParseStorage, safeSaveStorage } from '@/lib/safeStorage';

interface MuscleGroup {
  name: string;
  development: string;
  score: number;
}

interface BodyAnalysisResult {
  bodyType: string;
  estimatedBodyFat: {
    min: number;
    max: number;
    estimate: number;
  };
  muscleSymmetry: {
    score: number;
    observations: string;
  };
  posture: {
    score: number;
    issues: string[];
    recommendations: string[];
  };
  muscleGroups: {
    chest: { development: string; score: number };
    back: { development: string; score: number };
    shoulders: { development: string; score: number };
    arms: { development: string; score: number };
    core: { development: string; score: number };
    legs: { development: string; score: number };
  };
  overallFitnessScore: number;
  recommendations: string[];
  areasToImprove: string[];
  strengths: string[];
}

type ViewPhase = 'intro' | 'instructions' | 'scan' | 'results' | 'analyzing';

const ANALYSIS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/body-analysis`;
const INSTRUCTIONS_SEEN_KEY = 'bodestat_bodyscan_instructions_seen';

export const BodyScanView: React.FC = () => {
  const { goBack, userProfile, navigate } = useApp();
  const { isPremium, daysRemaining, isLoading: isPremiumLoading, refresh: refreshPremium } = usePremiumStatus(userProfile?.id || null);
  const hasRefreshedRef = React.useRef(false);
  
  const [viewPhase, setViewPhase] = useState<ViewPhase>('intro');

  // Force refresh premium status on mount to ensure we have latest data
  useEffect(() => {
    if (userProfile?.id && !hasRefreshedRef.current) {
      console.log('[BodyScanView] Forcing premium status refresh on mount');
      hasRefreshedRef.current = true;
      // Force refresh to bypass cache and get latest from DB
      refreshPremium();
    }
  }, [userProfile?.id, refreshPremium]);

  // Reset ref when navigating away and back
  useEffect(() => {
    return () => {
      hasRefreshedRef.current = false;
    };
  }, []);
  
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<BodyAnalysisResult | null>(null);
  const [uploadedFrontImage, setUploadedFrontImage] = useState<string | null>(null);
  const [uploadedSideImage, setUploadedSideImage] = useState<string | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [validationError, setValidationError] = useState<{
    errorCode: 'NO_BODY_DETECTED' | 'PARTIAL_BODY' | 'TOO_CLOSE' | 'TOO_FAR' | 'LOW_CONFIDENCE';
    errorMessage: string;
    tips?: string[];
  } | null>(null);
  
  const frontInputRef = useRef<HTMLInputElement>(null);
  const sideInputRef = useRef<HTMLInputElement>(null);

  // Pre-initialize pose detector when premium is confirmed
  useEffect(() => {
    if (isPremium && !isPremiumLoading) {
      initializePoseDetector().catch(console.error);
    }
  }, [isPremium, isPremiumLoading]);

  const handleIntroBack = () => {
    goBack();
  };

  const handleIntroComplete = () => {
    setViewPhase('instructions');
  };

  const handleInstructionsComplete = () => {
    safeSaveStorage(INSTRUCTIONS_SEEN_KEY, true);
    setViewPhase('scan');
  };

  const handleInstructionsBack = () => {
    setViewPhase('intro');
  };

  const handleOpenCamera = () => {
    setIsCameraOpen(true);
  };

  const handleCloseCamera = () => {
    setIsCameraOpen(false);
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>, phase: 'front' | 'side') => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Por favor selecciona una imagen válida');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64 = e.target?.result as string;
      
      // Validate the image before accepting
      setIsValidating(true);
      try {
        const validation = await validateBodyImage(base64);
        
        if (!validation.isValid && validation.errorCode) {
          setValidationError({
            errorCode: validation.errorCode,
            errorMessage: validation.errorMessage || 'Error de validación',
            tips: validation.tips,
          });
          setIsValidating(false);
          return;
        }
        
        if (phase === 'front') {
          setUploadedFrontImage(base64);
        } else {
          setUploadedSideImage(base64);
        }
        
        // Show tips if any
        if (validation.tips && validation.tips.length > 0) {
          toast.info(validation.tips[0]);
        }
      } catch (error) {
        console.error('Validation error:', error);
        // Allow through on error (fallback mode)
        if (phase === 'front') {
          setUploadedFrontImage(base64);
        } else {
          setUploadedSideImage(base64);
        }
      } finally {
        setIsValidating(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleValidateAndAnalyze = async (frontImage: string, sideImage: string) => {
    // Validate both images
    setIsValidating(true);
    
    try {
      const [frontValidation, sideValidation] = await Promise.all([
        validateBodyImage(frontImage),
        validateBodyImage(sideImage),
      ]);

      // Check front image
      if (!frontValidation.isValid && frontValidation.errorCode) {
        setValidationError({
          errorCode: frontValidation.errorCode,
          errorMessage: `Foto frontal: ${frontValidation.errorMessage}`,
          tips: frontValidation.tips,
        });
        setIsValidating(false);
        return false;
      }

      // Check side image
      if (!sideValidation.isValid && sideValidation.errorCode) {
        setValidationError({
          errorCode: sideValidation.errorCode,
          errorMessage: `Foto lateral: ${sideValidation.errorMessage}`,
          tips: sideValidation.tips,
        });
        setIsValidating(false);
        return false;
      }

      setIsValidating(false);
      return true;
    } catch (error) {
      console.error('Validation error:', error);
      setIsValidating(false);
      // Allow through on error (fallback mode)
      return true;
    }
  };

  const handleAnalyzeUploaded = async () => {
    if (!uploadedFrontImage || !uploadedSideImage) {
      toast.error('Debes subir ambas fotos (frontal y lateral)');
      return;
    }
    
    const isValid = await handleValidateAndAnalyze(uploadedFrontImage, uploadedSideImage);
    if (!isValid) return;
    
    await handleScanComplete(uploadedFrontImage, uploadedSideImage);
    setUploadedFrontImage(null);
    setUploadedSideImage(null);
  };

  const handleScanComplete = async (frontImage: string, sideImage: string) => {
    setIsCameraOpen(false);
    
    // Validate before analyzing
    const isValid = await handleValidateAndAnalyze(frontImage, sideImage);
    if (!isValid) return;
    
    setViewPhase('analyzing');

    try {
      const token = await getAuthToken();
      if (!token) {
        throw new Error('Debes iniciar sesión para usar esta función');
      }

      const cleanUserInfo: Record<string, unknown> = {};
      if (userProfile?.height && userProfile.height >= 50 && userProfile.height <= 300) {
        cleanUserInfo.height = userProfile.height;
      }
      if (userProfile?.weight && userProfile.weight >= 20 && userProfile.weight <= 500) {
        cleanUserInfo.weight = userProfile.weight;
      }
      if (userProfile?.age && userProfile.age >= 1 && userProfile.age <= 150) {
        cleanUserInfo.age = userProfile.age;
      }

      const response = await fetch(ANALYSIS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          frontImage,
          sideImage,
          userInfo: Object.keys(cleanUserInfo).length > 0 ? cleanUserInfo : undefined,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Error en el análisis');
      }

      const result = await response.json();
      
      if (result.error) {
        throw new Error(result.error);
      }

      setAnalysisResult(result);
      setViewPhase('results');
      toast.success('Análisis completado');
    } catch (error) {
      console.error('Analysis error:', error);
      toast.error(error instanceof Error ? error.message : 'Error al analizar las imágenes');
      setViewPhase('scan');
    }
  };

  const handleRetryValidation = () => {
    setValidationError(null);
    // Clear the failed image
    if (validationError?.errorMessage.includes('frontal')) {
      setUploadedFrontImage(null);
      frontInputRef.current?.click();
    } else {
      setUploadedSideImage(null);
      sideInputRef.current?.click();
    }
  };

  const handleDismissValidation = () => {
    setValidationError(null);
  };

  // Validation Error Modal
  if (validationError) {
    return (
      <>
        <div className="min-h-screen bg-background" />
        <BodyScanValidationError
          errorCode={validationError.errorCode}
          errorMessage={validationError.errorMessage}
          tips={validationError.tips}
          onRetry={handleRetryValidation}
          onDismiss={handleDismissValidation}
        />
      </>
    );
  }

  // Intro View
  if (viewPhase === 'intro' && isPremium) {
    return <BodyScanIntro onContinue={handleIntroComplete} onBack={handleIntroBack} />;
  }

  // Instructions View
  if (viewPhase === 'instructions' && isPremium) {
    return (
      <BodyScanInstructions 
        onComplete={handleInstructionsComplete}
        onBack={handleInstructionsBack}
      />
    );
  }

  // Analysis Results View
  if (viewPhase === 'results' && analysisResult) {
    const muscleGroupsArray: MuscleGroup[] = [
      { name: 'Pecho', ...analysisResult.muscleGroups.chest },
      { name: 'Espalda', ...analysisResult.muscleGroups.back },
      { name: 'Hombros', ...analysisResult.muscleGroups.shoulders },
      { name: 'Brazos', ...analysisResult.muscleGroups.arms },
      { name: 'Core', ...analysisResult.muscleGroups.core },
      { name: 'Piernas', ...analysisResult.muscleGroups.legs },
    ];

    return (
      <div className="min-h-screen bg-background pb-24 safe-area-inset">
        <Header title="Resultados del Análisis" showBack onBack={() => setViewPhase('scan')} />

        <div className="px-4 py-4 space-y-6">
          {/* Overall Score */}
          <FitnessCard variant="large" className="animate-slide-up text-center">
            <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-primary to-progress flex items-center justify-center mb-4">
              <span className="text-3xl font-bold text-white">{analysisResult.overallFitnessScore}</span>
            </div>
            <h2 className="text-xl font-bold text-foreground">Puntuación General</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Tipo de cuerpo: <span className="text-primary capitalize">{analysisResult.bodyType}</span>
            </p>
          </FitnessCard>

          {/* Body Fat */}
          <FitnessCard className="animate-slide-up">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                <Scale className="text-accent" size={20} />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Grasa Corporal Estimada</h3>
                <p className="text-2xl font-bold text-primary">{analysisResult.estimatedBodyFat.estimate}%</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Rango estimado: {analysisResult.estimatedBodyFat.min}% - {analysisResult.estimatedBodyFat.max}%
            </p>
          </FitnessCard>

          {/* Muscle Groups */}
          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-3 px-1">
              Desarrollo Muscular
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {muscleGroupsArray.map((group, i) => (
                <FitnessCard 
                  key={group.name} 
                  className="animate-slide-up"
                  style={{ animationDelay: `${i * 0.05}s` }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-foreground">{group.name}</span>
                    <span className={cn(
                      "text-xs px-2 py-0.5 rounded-full",
                      group.development === 'alto' && "bg-success/10 text-success",
                      group.development === 'medio' && "bg-primary/10 text-primary",
                      group.development === 'bajo' && "bg-accent/10 text-accent"
                    )}>
                      {group.development}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-primary to-progress transition-all duration-500"
                      style={{ width: `${group.score}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground text-right mt-1">{group.score}%</p>
                </FitnessCard>
              ))}
            </div>
          </div>

          {/* Symmetry & Posture */}
          <div className="grid grid-cols-2 gap-3">
            <FitnessCard className="animate-slide-up">
              <div className="flex items-center gap-2 mb-2">
                <Target size={16} className="text-primary" />
                <span className="text-xs text-muted-foreground">Simetría</span>
              </div>
              <p className="text-2xl font-bold text-foreground">{analysisResult.muscleSymmetry.score}%</p>
            </FitnessCard>
            <FitnessCard className="animate-slide-up">
              <div className="flex items-center gap-2 mb-2">
                <User size={16} className="text-progress" />
                <span className="text-xs text-muted-foreground">Postura</span>
              </div>
              <p className="text-2xl font-bold text-foreground">{analysisResult.posture.score}%</p>
            </FitnessCard>
          </div>

          {/* Strengths */}
          {analysisResult.strengths.length > 0 && (
            <FitnessCard className="animate-fade-in">
              <div className="flex items-center gap-3 mb-3">
                <TrendingUp className="text-success" size={20} />
                <h3 className="font-semibold text-foreground">Fortalezas</h3>
              </div>
              <ul className="space-y-2">
                {analysisResult.strengths.map((strength, i) => (
                  <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                    <span className="text-success">✓</span>
                    {strength}
                  </li>
                ))}
              </ul>
            </FitnessCard>
          )}

          {/* Areas to Improve */}
          {analysisResult.areasToImprove.length > 0 && (
            <FitnessCard className="animate-fade-in">
              <div className="flex items-center gap-3 mb-3">
                <Target className="text-accent" size={20} />
                <h3 className="font-semibold text-foreground">Áreas de Mejora</h3>
              </div>
              <ul className="space-y-2">
                {analysisResult.areasToImprove.map((area, i) => (
                  <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                    <span className="text-accent">→</span>
                    {area}
                  </li>
                ))}
              </ul>
            </FitnessCard>
          )}

          {/* Recommendations */}
          <FitnessCard className="animate-fade-in">
            <div className="flex items-center gap-3 mb-3">
              <Dumbbell className="text-primary" size={20} />
              <h3 className="font-semibold text-foreground">Recomendaciones</h3>
            </div>
            <ul className="space-y-2">
              {analysisResult.recommendations.map((rec, i) => (
                <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                  <span className="text-primary font-bold">{i + 1}.</span>
                  {rec}
                </li>
              ))}
            </ul>
          </FitnessCard>

          <Button 
            onClick={() => {
              setAnalysisResult(null);
              setViewPhase('scan');
            }}
            className="w-full h-12 rounded-2xl"
          >
            Nuevo Escaneo
          </Button>
        </div>
      </div>
    );
  }

  // Loading/Analyzing View
  if (viewPhase === 'analyzing' || isValidating) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center safe-area-inset">
        <div className="text-center px-8">
          <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-primary to-progress flex items-center justify-center mb-6 animate-pulse">
            <Loader2 className="text-white animate-spin" size={32} />
          </div>
          <h2 className="text-xl font-bold text-foreground mb-2">
            {isValidating ? 'Validando imagen...' : 'Analizando tu cuerpo'}
          </h2>
          <p className="text-muted-foreground">
            {isValidating 
              ? 'Verificando que tu cuerpo sea visible correctamente...'
              : 'La IA está procesando tus imágenes para generar un análisis detallado...'}
          </p>
        </div>
      </div>
    );
  }

  // Show loading while checking premium status
  if (isPremiumLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center safe-area-inset">
        <div className="text-center px-8">
          <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-primary to-progress flex items-center justify-center mb-6 animate-pulse">
            <Camera className="text-white" size={32} />
          </div>
          <h2 className="text-xl font-bold text-foreground mb-2">Cargando...</h2>
          <p className="text-muted-foreground">Verificando acceso premium...</p>
        </div>
      </div>
    );
  }

  // Premium gate
  if (!isPremium) {
    return (
      <div className="min-h-screen bg-background pb-24 safe-area-inset">
        <Header title="Body Scan" showBack />
        <div className="px-4 py-8 flex flex-col items-center justify-center text-center">
          <div className="w-20 h-20 rounded-2xl bg-accent/10 flex items-center justify-center mb-6">
            <Lock className="text-accent" size={40} />
          </div>
          <h2 className="text-xl font-bold text-foreground mb-2">Función Premium</h2>
          <p className="text-muted-foreground mb-6 max-w-xs">
            El Body Scan con IA está disponible exclusivamente para usuarios Premium.
          </p>
          <FitnessCard variant="large" className="w-full max-w-sm bg-gradient-to-br from-accent/10 to-primary/10 border-accent/30">
            <div className="text-center">
              <p className="text-2xl font-bold text-foreground mb-1">€9.99<span className="text-lg font-normal text-muted-foreground">/mes</span></p>
              <p className="text-sm text-muted-foreground mb-4">30 días de acceso completo</p>
              <Button 
                onClick={() => navigate('profile-subscription')}
                className="w-full h-12 rounded-2xl bg-accent hover:bg-accent/90 text-accent-foreground font-semibold"
              >
                <Star size={18} className="mr-2" fill="currentColor" />
                Activar Premium
              </Button>
            </div>
          </FitnessCard>
        </div>
      </div>
    );
  }

  // Main Scan View
  return (
    <div className="min-h-screen bg-background pb-24 safe-area-inset">
      <Header title="Body Scan" showBack />

      <BodyScanCamera 
        isOpen={isCameraOpen} 
        onClose={handleCloseCamera}
        onComplete={handleScanComplete}
      />

      <div className="px-4 py-4 space-y-6">
        {/* Info badge */}
        {daysRemaining > 0 && daysRemaining <= 7 && (
          <div className="bg-accent/10 border border-accent/30 rounded-2xl p-3 flex items-center gap-3">
            <Star className="text-accent" size={18} />
            <p className="text-sm text-accent">
              Premium expira en {daysRemaining} días
            </p>
          </div>
        )}

        {/* Scan CTA - Camera */}
        <FitnessCard variant="large" className="animate-slide-up">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Camera className="text-primary" size={28} />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-foreground">Escaneo con Cámara</h2>
              <p className="text-sm text-muted-foreground">
                Toma fotos en tiempo real
              </p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-3 mb-4">
            Usa la cámara para tomar fotos frontal y lateral. La IA validará automáticamente que tu cuerpo sea visible.
          </p>
          <Button 
            onClick={handleOpenCamera}
            className="w-full h-12 rounded-2xl bg-action hover:bg-action/90 text-action-foreground font-semibold btn-tap"
          >
            <Camera size={18} className="mr-2" />
            Iniciar Cámara
          </Button>
        </FitnessCard>

        {/* Upload Photos */}
        <FitnessCard variant="large" className="animate-slide-up stagger-1">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 rounded-2xl bg-progress/10 flex items-center justify-center">
              <Upload className="text-progress" size={28} />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-foreground">Subir Fotos</h2>
              <p className="text-sm text-muted-foreground">
                Sube fotos desde tu galería
              </p>
            </div>
          </div>
          
          {/* Hidden file inputs */}
          <input 
            type="file" 
            ref={frontInputRef}
            accept="image/*"
            className="hidden"
            onChange={(e) => handleImageUpload(e, 'front')}
          />
          <input 
            type="file" 
            ref={sideInputRef}
            accept="image/*"
            className="hidden"
            onChange={(e) => handleImageUpload(e, 'side')}
          />

          <div className="grid grid-cols-2 gap-3 mb-4">
            {/* Front Photo */}
            <button
              onClick={() => frontInputRef.current?.click()}
              disabled={isValidating}
              className={cn(
                "aspect-[3/4] rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-colors disabled:opacity-50",
                uploadedFrontImage 
                  ? "border-success bg-success/5" 
                  : "border-border hover:border-primary/50 hover:bg-primary/5"
              )}
            >
              {uploadedFrontImage ? (
                <img 
                  src={uploadedFrontImage} 
                  alt="Frontal" 
                  className="w-full h-full object-cover rounded-lg"
                />
              ) : (
                <>
                  <User className="text-muted-foreground" size={32} />
                  <span className="text-xs text-muted-foreground">Foto Frontal</span>
                </>
              )}
            </button>

            {/* Side Photo */}
            <button
              onClick={() => sideInputRef.current?.click()}
              disabled={isValidating}
              className={cn(
                "aspect-[3/4] rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-colors disabled:opacity-50",
                uploadedSideImage 
                  ? "border-success bg-success/5" 
                  : "border-border hover:border-primary/50 hover:bg-primary/5"
              )}
            >
              {uploadedSideImage ? (
                <img 
                  src={uploadedSideImage} 
                  alt="Lateral" 
                  className="w-full h-full object-cover rounded-lg"
                />
              ) : (
                <>
                  <User className="text-muted-foreground rotate-90" size={32} />
                  <span className="text-xs text-muted-foreground">Foto Lateral</span>
                </>
              )}
            </button>
          </div>

          <Button 
            onClick={handleAnalyzeUploaded}
            disabled={!uploadedFrontImage || !uploadedSideImage || isValidating}
            className="w-full h-12 rounded-2xl bg-progress hover:bg-progress/90 text-progress-foreground font-semibold disabled:opacity-50"
          >
            {isValidating ? (
              <>
                <Loader2 size={18} className="mr-2 animate-spin" />
                Validando...
              </>
            ) : (
              'Analizar Fotos'
            )}
          </Button>
        </FitnessCard>

        {/* View instructions again */}
        <button
          onClick={() => setViewPhase('instructions')}
          className="w-full text-center text-sm text-primary underline"
        >
          Ver instrucciones de nuevo
        </button>
      </div>
    </div>
  );
};
