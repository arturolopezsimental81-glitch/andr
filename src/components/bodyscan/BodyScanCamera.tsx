import React, { useRef, useState, useCallback, useEffect } from 'react';
import { X, RefreshCw, AlertCircle, ArrowRight, RotateCcw, Check, User, UserRoundCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { requestCameraPermission, getCameraStream, isNativeApp } from '@/utils/cameraPermissions';

type ScanPhase = 'front' | 'side';

interface BodyScanCameraProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (frontImage: string, sideImage: string) => void;
}

export const BodyScanCamera: React.FC<BodyScanCameraProps> = ({ isOpen, onClose, onComplete }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [isCapturing, setIsCapturing] = useState(false);
  const [phase, setPhase] = useState<ScanPhase>('front');
  const [frontImage, setFrontImage] = useState<string | null>(null);
  const [sideImage, setSideImage] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [showReview, setShowReview] = useState(false);

  const startCamera = useCallback(async () => {
    setError(null);
    setCameraActive(false);
    setShowReview(false);
    
    try {
      // Stop any existing stream first
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }

      // Request permission using cross-platform utility
      const { granted, isNative } = await requestCameraPermission();
      
      if (!granted) {
        const message = isNative
          ? 'Permiso de cámara denegado. Por favor, permite el acceso a la cámara en la configuración de tu dispositivo (Ajustes > Aplicaciones > [App] > Permisos > Cámara).'
          : 'Permiso de cámara denegado. Por favor, permite el acceso a la cámara en la configuración de tu navegador.';
        setError(message);
        return;
      }

      // Get camera stream using cross-platform utility
      const stream = await getCameraStream(facingMode);
      
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        
        // Wait for video to be ready
        videoRef.current.onloadedmetadata = () => {
          if (videoRef.current) {
            videoRef.current.play().then(() => {
              setCameraActive(true);
            }).catch(console.error);
          }
        };
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      const isNative = isNativeApp();
      
      if (err instanceof Error) {
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setError(isNative
            ? 'Permiso de cámara denegado. Ve a Ajustes > Aplicaciones > [App] > Permisos y activa la cámara.'
            : 'Permiso de cámara denegado. Por favor, permite el acceso a la cámara en la configuración de tu navegador o dispositivo.');
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          setError('No se encontró una cámara en tu dispositivo.');
        } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
          setError('La cámara está siendo usada por otra aplicación. Cierra otras apps y vuelve a intentar.');
        } else if (err.name === 'OverconstrainedError') {
          setError('Tu cámara no soporta la configuración requerida. Intenta de nuevo.');
        } else {
          setError('Error al acceder a la cámara. Verifica que tu navegador tenga permisos de cámara.');
        }
      }
    }
  }, [facingMode]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const switchCamera = useCallback(() => {
    // Stop current camera first
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  }, []);

  // Effect to restart camera when facing mode changes
  useEffect(() => {
    if (isOpen && !showReview) {
      const timer = setTimeout(() => {
        startCamera();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [facingMode, isOpen, showReview]);

  const capturePhoto = useCallback(() => {
    console.log('capturePhoto called', { cameraActive, hasVideoRef: !!videoRef.current, phase });
    
    if (!videoRef.current) {
      console.log('No video ref available');
      return;
    }
    
    if (!cameraActive) {
      console.log('Camera not active');
      return;
    }
    
    setIsCapturing(true);
    
    try {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      
      // Ensure we have valid dimensions
      const width = video.videoWidth || video.clientWidth || 640;
      const height = video.videoHeight || video.clientHeight || 480;
      
      console.log('Capture dimensions:', { width, height });
      
      canvas.width = width;
      canvas.height = height;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, width, height);
        const imageData = canvas.toDataURL('image/jpeg', 0.8);
        
        console.log('Image captured, length:', imageData.length, 'phase:', phase);
        
        if (phase === 'front') {
          setFrontImage(imageData);
        } else {
          setSideImage(imageData);
        }
        
        stopCamera();
        setShowReview(true);
        console.log('showReview set to true');
      } else {
        console.error('Failed to get canvas context');
      }
    } catch (err) {
      console.error('Error capturing photo:', err);
    } finally {
      setIsCapturing(false);
    }
  }, [phase, stopCamera, cameraActive]);

  const handleNextPhase = useCallback(() => {
    setPhase('side');
    setShowReview(false);
    // Restart camera for next phase
    setTimeout(() => {
      startCamera();
    }, 100);
  }, [startCamera]);

  const handleRetake = useCallback(() => {
    if (phase === 'front') {
      setFrontImage(null);
    } else {
      setSideImage(null);
    }
    setShowReview(false);
    // Restart camera for retake
    setTimeout(() => {
      startCamera();
    }, 100);
  }, [phase, startCamera]);

  const handleComplete = useCallback(() => {
    if (frontImage && sideImage) {
      onComplete(frontImage, sideImage);
      // Reset state after completing
      setPhase('front');
      setFrontImage(null);
      setSideImage(null);
      setShowReview(false);
    }
  }, [frontImage, sideImage, onComplete]);

  const handleClose = useCallback(() => {
    stopCamera();
    setPhase('front');
    setFrontImage(null);
    setSideImage(null);
    setShowReview(false);
    setError(null);
    onClose();
  }, [stopCamera, onClose]);

  // Start camera when opened
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        startCamera();
      }, 100);
      return () => clearTimeout(timer);
    } else {
      stopCamera();
    }
  }, [isOpen, startCamera, stopCamera]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  if (!isOpen) return null;

  // Show captured image review
  const currentImage = phase === 'front' ? frontImage : sideImage;
  
  if (showReview && currentImage) {
    return (
      <div className="fixed inset-0 z-[100] bg-black flex flex-col overflow-hidden">
        {/* Header - Fixed at top */}
        <div className="flex-shrink-0 px-4 py-4 pt-safe flex items-center justify-between bg-black/90 z-10">
          <button 
            onClick={handleClose}
            className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center"
          >
            <X className="text-white" size={24} />
          </button>
          <h1 className="text-white font-semibold text-lg">
            {phase === 'front' ? 'Foto Frontal' : 'Foto Lateral'}
          </h1>
          <div className="w-10" />
        </div>

        {/* Image Container - Scrollable area */}
        <div className="flex-1 overflow-auto flex items-center justify-center p-4 min-h-0">
          <img 
            src={currentImage} 
            alt={phase === 'front' ? 'Frontal' : 'Lateral'} 
            className="max-h-full max-w-full object-contain rounded-2xl"
          />
        </div>

        {/* Buttons - Fixed at bottom, always visible */}
        <div className="flex-shrink-0 px-4 py-4 pb-safe bg-black border-t border-white/10">
          <div className="flex gap-4 max-w-md mx-auto">
            <Button 
              onClick={handleRetake}
              variant="outline"
              className="flex-1 h-14 rounded-2xl border-white/30 text-white hover:bg-white/10 bg-white/5"
            >
              <RotateCcw size={18} className="mr-2" />
              Repetir
            </Button>
            {phase === 'front' ? (
              <Button 
                onClick={handleNextPhase}
                className="flex-1 h-14 rounded-2xl bg-primary hover:bg-primary/90 text-white font-semibold"
              >
                Continuar
                <ArrowRight size={18} className="ml-2" />
              </Button>
            ) : (
              <Button 
                onClick={handleComplete}
                className="flex-1 h-14 rounded-2xl bg-primary hover:bg-primary/90 text-white font-semibold"
              >
                <Check size={18} className="mr-2" />
                Analizar
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-10 px-4 py-4 pt-safe flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent">
        <button 
          onClick={handleClose}
          className="w-10 h-10 rounded-full bg-black/50 flex items-center justify-center"
        >
          <X className="text-white" size={24} />
        </button>
        <div className="text-center">
          <h1 className="text-white font-semibold">Body Scan</h1>
          <p className="text-white/60 text-xs">
            Paso {phase === 'front' ? '1' : '2'} de 2
          </p>
        </div>
        <button 
          onClick={switchCamera}
          className="w-10 h-10 rounded-full bg-black/50 flex items-center justify-center active:scale-90 transition-transform"
          title="Cambiar cámara"
        >
          <RefreshCw className="text-white" size={20} />
        </button>
      </div>

      {/* Progress dots */}
      <div className="absolute top-20 left-0 right-0 flex justify-center gap-2 z-10">
        <div className={cn(
          "w-2 h-2 rounded-full transition-colors",
          phase === 'front' || frontImage ? "bg-primary" : "bg-white/30"
        )} />
        <div className={cn(
          "w-2 h-2 rounded-full transition-colors",
          phase === 'side' && sideImage ? "bg-primary" : "bg-white/30"
        )} />
      </div>

      {/* Camera View */}
      <div className="flex-1 relative flex items-center justify-center overflow-hidden">
        {error ? (
          <div className="text-center px-8">
            <AlertCircle className="text-destructive mx-auto mb-4" size={48} />
            <p className="text-white mb-4">{error}</p>
            <Button onClick={startCamera} className="bg-primary">
              Reintentar
            </Button>
          </div>
        ) : (
          <>
            <video 
              ref={videoRef}
              autoPlay 
              playsInline 
              muted
              className="absolute inset-0 w-full h-full object-cover"
              style={{ transform: facingMode === 'user' ? 'scaleX(-1)' : 'none' }}
            />
            {/* Body silhouette guide */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-64 h-[24rem] border-2 border-dashed border-white/40 rounded-3xl flex items-center justify-center">
                {phase === 'front' ? (
                  <User className="text-white/20" size={180} strokeWidth={0.5} />
                ) : (
                  <div className="w-16 h-[22rem] border border-white/20 rounded-full" />
                )}
              </div>
            </div>
            <div className="absolute bottom-40 left-0 right-0 text-center px-4">
              <div className="inline-flex items-center gap-2 bg-black/60 px-4 py-2 rounded-full">
                {phase === 'front' ? (
                  <>
                    <User className="text-primary" size={18} />
                    <span className="text-white text-sm">Foto frontal - De frente a la cámara</span>
                  </>
                ) : (
                  <>
                    <UserRoundCheck className="text-progress" size={18} />
                    <span className="text-white text-sm">Foto lateral - Gira 90° a tu derecha</span>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Camera Controls */}
      <div className="px-4 py-8 pb-10 bg-gradient-to-t from-black via-black/90 to-transparent">
        <div className="flex items-center justify-center gap-8">
          {/* Empty space for alignment */}
          <div className="w-14 h-14" />
          
          {/* Capture Button */}
          <button
            onClick={capturePhoto}
            disabled={isCapturing || !!error || !cameraActive}
            className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center disabled:opacity-50 active:scale-95 transition-transform"
          >
            <div className={cn(
              "w-16 h-16 rounded-full bg-white transition-transform",
              isCapturing && "scale-90"
            )} />
          </button>
          
          {/* Switch Camera Button - visible like native camera apps */}
          <button
            onClick={switchCamera}
            className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center active:scale-90 transition-transform border border-white/30"
            title="Cambiar cámara"
          >
            <RefreshCw className="text-white" size={24} />
          </button>
        </div>
        <p className="text-center text-white/50 text-xs mt-4">
          {cameraActive ? 'Toca para capturar' : 'Iniciando cámara...'}
        </p>
      </div>
    </div>
  );
};
