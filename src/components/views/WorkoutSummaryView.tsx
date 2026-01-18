/**
 * Workout Summary View
 * 
 * Shown after completing a workout session.
 * Displays stats, PRs, achievements, and AI tips (premium only).
 */

import React, { useEffect, useState, useRef } from 'react';
import { 
  Trophy, Flame, Clock, Dumbbell, TrendingUp, 
  Star, Zap, Target, ArrowRight, Share2, Award, Image
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { usePremiumGate } from '@/hooks/usePremiumGate';
import { useCapacitorNotifications } from '@/hooks/useCapacitorNotifications';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { safeParseStorage, safeRemoveItem } from '@/lib/safeStorage';
import { toast } from 'sonner';

const SUMMARY_STORAGE_KEY = 'bodestat_last_workout_summary';

interface WorkoutSummaryData {
  routineName: string;
  durationSeconds: number;
  totalSets: number;
  totalReps: number;
  totalVolume: number;
  exerciseCount: number;
  newPRs?: {
    exerciseName: string;
    type: 'weight' | 'reps' | 'volume';
    value: number;
  }[];
  achievements?: {
    id: string;
    title: string;
    icon: string;
  }[];
}

// Function to save summary data from workout session hook
export const saveWorkoutSummary = (data: WorkoutSummaryData) => {
  try {
    localStorage.setItem(SUMMARY_STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Error saving workout summary:', e);
  }
};

export const WorkoutSummaryView: React.FC = () => {
  const { navigate, userProfile } = useApp();
  const { isPremium } = usePremiumGate();
  const { vibrate } = useCapacitorNotifications();
  const [showConfetti, setShowConfetti] = useState(true);
  const [aiTips, setAiTips] = useState<{ good: string; improve: string } | null>(null);
  const [includePhoto, setIncludePhoto] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  
  // Load session data from storage
  const [sessionData, setSessionData] = useState<WorkoutSummaryData | null>(() => {
    return safeParseStorage<WorkoutSummaryData | null>(SUMMARY_STORAGE_KEY, null);
  });

  // Format duration
  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes} min`;
  };

  // Trigger celebration on mount
  useEffect(() => {
    vibrate('success');
    
    // Hide confetti after animation
    const timer = setTimeout(() => setShowConfetti(false), 3000);
    return () => clearTimeout(timer);
  }, [vibrate]);

  // Generate AI tips for premium users
  useEffect(() => {
    if (isPremium && sessionData) {
      // Simple rule-based tips (could be replaced with actual AI call)
      const tips = {
        good: sessionData.totalSets >= 15 
          ? '¡Excelente volumen de entrenamiento! Mantuviste una buena intensidad.'
          : sessionData.newPRs && sessionData.newPRs.length > 0
          ? '¡Superaste tus records! Tu progreso es evidente.'
          : 'Completaste tu sesión con consistencia. ¡Sigue así!',
        improve: sessionData.durationSeconds > 5400 // > 90 min
          ? 'Considera reducir el tiempo de descanso para mayor eficiencia.'
          : sessionData.totalVolume < 1000
          ? 'Intenta aumentar el peso gradualmente en próximas sesiones.'
          : 'Añade un ejercicio adicional para mayor desarrollo muscular.',
      };
      setAiTips(tips);
    }
  }, [isPremium, sessionData]);

  const handleContinue = () => {
    // Clear saved summary
    safeRemoveItem(SUMMARY_STORAGE_KEY);
    // Navigate to dashboard (home) instead of routines
    navigate('dashboard');
  };

  // Load image helper
  const loadImage = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  };

  // Generate share image using canvas
  const generateShareImage = async (): Promise<Blob | null> => {
    if (!sessionData) return null;
    
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    
    // Set canvas size (Instagram story ratio)
    canvas.width = 1080;
    canvas.height = 1920;
    
    // Background gradient - app theme colors
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#020817'); // background
    gradient.addColorStop(0.5, '#0f172a');
    gradient.addColorStop(1, '#1e293b');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Add decorative circles with primary color
    ctx.fillStyle = 'rgba(59, 130, 246, 0.08)';
    ctx.beginPath();
    ctx.arc(canvas.width * 0.85, canvas.height * 0.15, 350, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(canvas.width * 0.15, canvas.height * 0.85, 300, 0, Math.PI * 2);
    ctx.fill();
    
    // Add accent gradient streak
    const accentGradient = ctx.createLinearGradient(0, 400, canvas.width, 600);
    accentGradient.addColorStop(0, 'rgba(59, 130, 246, 0)');
    accentGradient.addColorStop(0.5, 'rgba(59, 130, 246, 0.1)');
    accentGradient.addColorStop(1, 'rgba(59, 130, 246, 0)');
    ctx.fillStyle = accentGradient;
    ctx.fillRect(0, 200, canvas.width, 300);
    
    let currentY = 200;
    
    // User photo (if enabled and available)
    if (includePhoto && userProfile?.avatarUrl) {
      try {
        const userImg = await loadImage(userProfile.avatarUrl);
        const photoSize = 200;
        const photoX = (canvas.width - photoSize) / 2;
        
        // Draw circular photo with border
        ctx.save();
        ctx.beginPath();
        ctx.arc(photoX + photoSize / 2, currentY + photoSize / 2, photoSize / 2 + 6, 0, Math.PI * 2);
        ctx.fillStyle = '#3b82f6'; // primary color border
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(photoX + photoSize / 2, currentY + photoSize / 2, photoSize / 2, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(userImg, photoX, currentY, photoSize, photoSize);
        ctx.restore();
        
        // User name
        currentY += photoSize + 40;
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 48px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(userProfile.name || 'Usuario', canvas.width / 2, currentY);
        currentY += 60;
      } catch (e) {
        console.log('Could not load user photo');
        currentY = 200;
      }
    }
    
    // Trophy icon
    ctx.font = '140px serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏆', canvas.width / 2, currentY + 150);
    currentY += 200;
    
    // Title with glow effect
    ctx.shadowColor = '#3b82f6';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 72px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('¡Entrenamiento', canvas.width / 2, currentY + 100);
    ctx.fillText('Completado!', canvas.width / 2, currentY + 180);
    ctx.shadowBlur = 0;
    currentY += 240;
    
    // Workout name
    ctx.fillStyle = '#94a3b8';
    ctx.font = '44px system-ui, -apple-system, sans-serif';
    ctx.fillText(sessionData.routineName, canvas.width / 2, currentY + 30);
    currentY += 80;
    
    // Stats box with glass effect
    const boxY = currentY + 20;
    const boxHeight = 520;
    ctx.fillStyle = 'rgba(30, 41, 59, 0.7)';
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(80, boxY, canvas.width - 160, boxHeight, 32);
    ctx.fill();
    ctx.stroke();
    
    // Stats
    const stats = [
      { icon: '⏱️', label: 'Duración', value: formatDuration(sessionData.durationSeconds), color: '#3b82f6' },
      { icon: '🏋️', label: 'Series', value: sessionData.totalSets.toString(), color: '#f59e0b' },
      { icon: '💪', label: 'Repeticiones', value: sessionData.totalReps.toString(), color: '#10b981' },
      { icon: '📊', label: 'Volumen', value: `${Math.round(sessionData.totalVolume).toLocaleString()} kg`, color: '#8b5cf6' },
    ];
    
    const statsStartY = boxY + 80;
    const rowHeight = 110;
    
    stats.forEach((stat, index) => {
      const y = statsStartY + (index * rowHeight);
      
      // Colored accent bar
      ctx.fillStyle = stat.color;
      ctx.fillRect(120, y - 30, 4, 50);
      
      // Icon
      ctx.font = '48px serif';
      ctx.textAlign = 'left';
      ctx.fillText(stat.icon, 150, y + 10);
      
      // Label
      ctx.fillStyle = '#94a3b8';
      ctx.font = '36px system-ui, -apple-system, sans-serif';
      ctx.fillText(stat.label, 220, y + 10);
      
      // Value
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 48px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(stat.value, canvas.width - 120, y + 10);
    });
    
    // Logo and branding at bottom
    const brandY = canvas.height - 250;
    
    // Try to load logo
    try {
      const logoModule = await import('@/assets/bodestat-logo-full.png');
      const logo = await loadImage(logoModule.default);
      const logoHeight = 80;
      const logoWidth = (logo.width / logo.height) * logoHeight;
      ctx.drawImage(logo, (canvas.width - logoWidth) / 2, brandY, logoWidth, logoHeight);
    } catch (e) {
      // Fallback to text
      ctx.fillStyle = '#3b82f6';
      ctx.font = 'bold 64px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BodeStat', canvas.width / 2, brandY + 50);
    }
    
    // Hashtags
    ctx.fillStyle = '#64748b';
    ctx.font = '32px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('#BodeStat #Fitness #Workout', canvas.width / 2, brandY + 120);
    
    // Convert to blob
    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png', 0.95);
    });
  };

  const handleShare = async () => {
    if (!sessionData) return;
    setIsSharing(true);
    
    try {
      const shareText = `¡Acabo de completar ${sessionData.routineName}! 💪\n` +
        `⏱ ${formatDuration(sessionData.durationSeconds)}\n` +
        `🏋️ ${sessionData.totalSets} series, ${sessionData.totalReps} reps\n` +
        `📊 ${Math.round(sessionData.totalVolume)} kg de volumen\n` +
        `#BodeStat #Fitness`;
      
      // Generate share image
      const imageBlob = await generateShareImage();
      
      let shared = false;
      
      // Check if we're on a native platform (Android/iOS)
      const isNative = typeof (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor !== 'undefined';
      
      // Try Capacitor Share with image (for native Android/iOS)
      if (imageBlob && isNative) {
        try {
          const { Share } = await import('@capacitor/share');
          const { Filesystem, Directory } = await import('@capacitor/filesystem');
          
          // Convert blob to base64
          const base64Data = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const result = reader.result as string;
              resolve(result.split(',')[1]);
            };
            reader.readAsDataURL(imageBlob);
          });
          
          // Save to Cache directory (works on both Android and iOS)
          const fileName = `bodestat-workout-${Date.now()}.png`;
          
          try {
            // First try to save to Cache (more reliable on Android)
            const savedFile = await Filesystem.writeFile({
              path: fileName,
              data: base64Data,
              directory: Directory.Cache,
            });
            
            // On Android, we need to get the proper URI
            let fileUri = savedFile.uri;
            
            // If URI doesn't start with file:// or content://, add file://
            if (!fileUri.startsWith('file://') && !fileUri.startsWith('content://')) {
              fileUri = 'file://' + fileUri;
            }
            
            // Share the file - Android will show the share sheet
            await Share.share({
              title: '¡Entrenamiento Completado!',
              text: shareText,
              url: fileUri,
              dialogTitle: 'Compartir en redes sociales',
            });
            
            shared = true;
            
            // Clean up the temporary file after a delay
            setTimeout(async () => {
              try {
                await Filesystem.deleteFile({
                  path: fileName,
                  directory: Directory.Cache,
                });
              } catch {
                // Ignore cleanup errors
              }
            }, 5000);
          } catch (fileError) {
            console.log('[Share] File save/share error:', fileError);
            
            // Try Documents directory as fallback
            try {
              const savedFile = await Filesystem.writeFile({
                path: fileName,
                data: base64Data,
                directory: Directory.Documents,
              });
              
              await Share.share({
                title: '¡Entrenamiento Completado!',
                text: shareText,
                url: savedFile.uri,
                dialogTitle: 'Compartir en redes sociales',
              });
              
              shared = true;
            } catch (docError) {
              console.log('[Share] Documents directory failed:', docError);
            }
          }
        } catch (capacitorError) {
          console.log('[Share] Capacitor share with image failed:', capacitorError);
        }
      }
      
      // Fallback: Try sharing just text on native
      if (!shared && isNative) {
        try {
          const { Share } = await import('@capacitor/share');
          await Share.share({
            title: '¡Entrenamiento Completado!',
            text: shareText,
            dialogTitle: 'Compartir en redes sociales',
          });
          shared = true;
        } catch (e) {
          console.log('[Share] Capacitor text share failed:', e);
        }
      }
      
      // Fallback to Web Share API (for PWA/browser)
      if (!shared && navigator.share) {
        try {
          // Try with image file first
          if (imageBlob && navigator.canShare) {
            const file = new File([imageBlob], 'bodestat-workout.png', { type: 'image/png' });
            const shareData = { 
              title: '¡Entrenamiento Completado!',
              text: shareText,
              files: [file]
            };
            
            if (navigator.canShare(shareData)) {
              await navigator.share(shareData);
              shared = true;
            }
          }
        } catch (webError) {
          console.log('[Share] Web share with file failed:', webError);
        }
        
        if (!shared) {
          try {
            await navigator.share({ 
              title: '¡Entrenamiento Completado!',
              text: shareText 
            });
            shared = true;
          } catch (e) {
            console.log('[Share] Web share text failed:', e);
          }
        }
      }
      
      // Final fallback: download image
      if (!shared && imageBlob) {
        try {
          const url = URL.createObjectURL(imageBlob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'bodestat-workout.png';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          
          toast.success('Imagen descargada', {
            description: 'Compártela en tu red social favorita',
          });
          shared = true;
        } catch (e) {
          console.error('[Share] Download failed:', e);
        }
      }
      
      if (!shared) {
        toast.error('No se pudo compartir', {
          description: 'Intenta de nuevo más tarde',
        });
      }
    } finally {
      setIsSharing(false);
    }
  };

  // If no session data, redirect to routines
  if (!sessionData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">No hay datos de sesión</p>
          <Button onClick={() => navigate('routines')}>Volver a Rutinas</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-8 safe-area-inset relative overflow-hidden">
      {/* Confetti effect */}
      {showConfetti && (
        <div className="absolute inset-0 pointer-events-none z-10">
          <div className="absolute top-0 left-1/4 w-2 h-2 bg-primary rounded-full animate-confetti-1" />
          <div className="absolute top-0 left-1/2 w-2 h-2 bg-progress rounded-full animate-confetti-2" />
          <div className="absolute top-0 left-3/4 w-2 h-2 bg-accent rounded-full animate-confetti-3" />
          <div className="absolute top-0 left-1/3 w-2 h-2 bg-success rounded-full animate-confetti-4" />
          <div className="absolute top-0 left-2/3 w-2 h-2 bg-primary rounded-full animate-confetti-5" />
        </div>
      )}

      <div className="px-4 py-6 space-y-6">
        {/* Header */}
        <div className="text-center pt-8">
          <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-success to-primary flex items-center justify-center mb-4 animate-bounce-subtle">
            <Trophy className="text-white" size={36} />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-1">
            ¡Entrenamiento Completado!
          </h1>
          <p className="text-muted-foreground">
            {sessionData.routineName}
          </p>
        </div>

        {/* Main Stats */}
        <div className="grid grid-cols-2 gap-3">
          <FitnessCard className="text-center animate-slide-up">
            <div className="w-10 h-10 mx-auto rounded-xl bg-primary/10 flex items-center justify-center mb-2">
              <Clock className="text-primary" size={20} />
            </div>
            <p className="text-2xl font-bold text-foreground">
              {formatDuration(sessionData.durationSeconds)}
            </p>
            <p className="text-xs text-muted-foreground">Duración</p>
          </FitnessCard>

          <FitnessCard className="text-center animate-slide-up stagger-1">
            <div className="w-10 h-10 mx-auto rounded-xl bg-progress/10 flex items-center justify-center mb-2">
              <Flame className="text-progress" size={20} />
            </div>
            <p className="text-2xl font-bold text-foreground">
              {Math.round(sessionData.totalVolume).toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">kg Volumen</p>
          </FitnessCard>

          <FitnessCard className="text-center animate-slide-up stagger-2">
            <div className="w-10 h-10 mx-auto rounded-xl bg-accent/10 flex items-center justify-center mb-2">
              <Dumbbell className="text-accent" size={20} />
            </div>
            <p className="text-2xl font-bold text-foreground">
              {sessionData.totalSets}
            </p>
            <p className="text-xs text-muted-foreground">Series</p>
          </FitnessCard>

          <FitnessCard className="text-center animate-slide-up stagger-3">
            <div className="w-10 h-10 mx-auto rounded-xl bg-success/10 flex items-center justify-center mb-2">
              <Zap className="text-success" size={20} />
            </div>
            <p className="text-2xl font-bold text-foreground">
              {sessionData.totalReps}
            </p>
            <p className="text-xs text-muted-foreground">Repeticiones</p>
          </FitnessCard>
        </div>

        {/* New PRs */}
        {sessionData.newPRs && sessionData.newPRs.length > 0 && (
          <FitnessCard className="animate-slide-up stagger-4 border-2 border-primary/30 bg-primary/5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                <TrendingUp className="text-primary" size={20} />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">¡Nuevos Records!</h3>
                <p className="text-sm text-muted-foreground">Has superado tus marcas</p>
              </div>
            </div>
            <div className="space-y-2">
              {sessionData.newPRs.map((pr, i) => (
                <div 
                  key={i}
                  className="flex items-center justify-between p-2 rounded-xl bg-primary/10"
                >
                  <span className="text-sm font-medium text-foreground">{pr.exerciseName}</span>
                  <span className="text-sm text-primary font-bold">
                    {pr.type === 'weight' && `${pr.value} kg`}
                    {pr.type === 'reps' && `${pr.value} reps`}
                    {pr.type === 'volume' && `${pr.value} kg vol`}
                  </span>
                </div>
              ))}
            </div>
          </FitnessCard>
        )}

        {/* Achievements Unlocked */}
        {sessionData.achievements && sessionData.achievements.length > 0 && (
          <FitnessCard className="animate-slide-up stagger-5 border-2 border-accent/30 bg-accent/5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center">
                <Award className="text-accent" size={20} />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Logros Desbloqueados</h3>
                <p className="text-sm text-muted-foreground">{sessionData.achievements.length} nuevo(s)</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {sessionData.achievements.map((achievement, i) => (
                <div 
                  key={i}
                  className="flex items-center gap-2 px-3 py-2 rounded-full bg-accent/10"
                >
                  <span>{achievement.icon}</span>
                  <span className="text-sm font-medium text-foreground">{achievement.title}</span>
                </div>
              ))}
            </div>
          </FitnessCard>
        )}

        {/* AI Tips (Premium) */}
        {isPremium && aiTips && (
          <FitnessCard className="animate-fade-in">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-progress flex items-center justify-center">
                <Star className="text-white" size={18} fill="white" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Análisis IA</h3>
                <p className="text-xs text-primary">Solo Premium</p>
              </div>
            </div>
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-success/10">
                <p className="text-sm text-success font-medium mb-1">✓ Lo que hiciste bien</p>
                <p className="text-sm text-foreground">{aiTips.good}</p>
              </div>
              <div className="p-3 rounded-xl bg-accent/10">
                <p className="text-sm text-accent font-medium mb-1">→ Para mejorar</p>
                <p className="text-sm text-foreground">{aiTips.improve}</p>
              </div>
            </div>
          </FitnessCard>
        )}

        {/* Premium upsell for non-premium */}
        {!isPremium && (
          <FitnessCard className="animate-fade-in bg-gradient-to-r from-primary/10 to-progress/10 border-primary/30">
            <div className="flex items-center gap-3">
              <Star className="text-primary" size={24} fill="currentColor" />
              <div className="flex-1">
                <p className="font-medium text-foreground">Desbloquea análisis IA</p>
                <p className="text-xs text-muted-foreground">Tips personalizados con Premium</p>
              </div>
              <ArrowRight className="text-primary" size={18} />
            </div>
          </FitnessCard>
        )}

        {/* Share Options */}
        <FitnessCard className="animate-slide-up">
          <h3 className="font-semibold text-foreground mb-3">Opciones para compartir</h3>
          
          {userProfile?.avatarUrl && (
            <label className="flex items-center gap-3 p-3 rounded-xl bg-secondary/50 cursor-pointer mb-3">
              <input
                type="checkbox"
                checked={includePhoto}
                onChange={(e) => setIncludePhoto(e.target.checked)}
                className="w-5 h-5 rounded accent-primary"
              />
              <div className="flex items-center gap-2">
                <img 
                  src={userProfile.avatarUrl} 
                  alt="Tu foto" 
                  className="w-8 h-8 rounded-full object-cover"
                />
                <span className="text-sm text-foreground">Incluir mi foto de perfil</span>
              </div>
            </label>
          )}
          
          <Button
            variant="outline"
            onClick={handleShare}
            disabled={isSharing}
            className="w-full h-12 rounded-2xl"
          >
            {isSharing ? (
              <>
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                Generando...
              </>
            ) : (
              <>
                <Image size={18} className="mr-2" />
                Compartir Imagen
              </>
            )}
          </Button>
        </FitnessCard>

        {/* Actions */}
        <div className="pt-2">
          <Button
            onClick={handleContinue}
            className="w-full h-14 rounded-2xl text-lg font-semibold"
          >
            Continuar
          </Button>
        </div>
      </div>
    </div>
  );
};

export default WorkoutSummaryView;
