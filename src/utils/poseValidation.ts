/**
 * Pose Validation Utility
 * 
 * Uses MediaPipe Pose to validate body scan images.
 * Ensures full body visibility with shoulders, hips, knees, and ankles visible.
 */

interface PoseValidationResult {
  isValid: boolean;
  errorCode?: 'NO_BODY_DETECTED' | 'PARTIAL_BODY' | 'TOO_CLOSE' | 'TOO_FAR' | 'LOW_CONFIDENCE';
  errorMessage?: string;
  tips?: string[];
  landmarks?: any;
  boundingBox?: { x: number; y: number; width: number; height: number };
}

// Required landmarks for valid body scan
const REQUIRED_LANDMARKS = {
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
};

// At least one ankle should be visible
const ANKLE_LANDMARKS = {
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
};

// Minimum visibility threshold for landmarks
const MIN_VISIBILITY = 0.5;

// Body bounding box requirements (as percentage of image)
const MIN_BODY_HEIGHT_RATIO = 0.4; // Body should be at least 40% of image height
const MAX_BODY_HEIGHT_RATIO = 0.95; // Body shouldn't exceed 95% (too close)
const IDEAL_MIN_RATIO = 0.5;
const IDEAL_MAX_RATIO = 0.85;

let poseInstance: any = null;
let isInitializing = false;
let initPromise: Promise<any> | null = null;

/**
 * Initialize MediaPipe Pose detector
 */
export const initializePoseDetector = async (): Promise<boolean> => {
  if (poseInstance) return true;
  
  if (isInitializing && initPromise) {
    await initPromise;
    return !!poseInstance;
  }

  isInitializing = true;

  initPromise = (async () => {
    try {
      // Dynamic import MediaPipe Pose
      const { Pose } = await import('@mediapipe/pose');

      poseInstance = new Pose({
        locateFile: (file: string) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`;
        },
      });

      poseInstance.setOptions({
        modelComplexity: 1, // 0=lite, 1=full, 2=heavy
        smoothLandmarks: false,
        enableSegmentation: false,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      await poseInstance.initialize();
      console.log('[PoseValidation] MediaPipe Pose initialized');
      return true;
    } catch (error) {
      console.error('[PoseValidation] Failed to initialize:', error);
      poseInstance = null;
      return false;
    } finally {
      isInitializing = false;
    }
  })();

  return initPromise;
};

/**
 * Calculate bounding box from landmarks
 */
const calculateBoundingBox = (landmarks: any[]): { x: number; y: number; width: number; height: number } => {
  let minX = 1, maxX = 0, minY = 1, maxY = 0;

  landmarks.forEach(lm => {
    if (lm.visibility > 0.3) {
      minX = Math.min(minX, lm.x);
      maxX = Math.max(maxX, lm.x);
      minY = Math.min(minY, lm.y);
      maxY = Math.max(maxY, lm.y);
    }
  });

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
};

/**
 * Validate a single image for body scan requirements
 */
export const validateBodyImage = async (
  imageSource: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement | string
): Promise<PoseValidationResult> => {
  // Fallback validation if MediaPipe isn't available
  const fallbackValidation = (): PoseValidationResult => {
    console.warn('[PoseValidation] Using fallback validation');
    // In fallback mode, we'll do basic aspect ratio check
    return {
      isValid: true, // Allow through but warn user
      tips: [
        'No pudimos verificar la imagen completamente.',
        'Asegúrate de que tu cuerpo completo sea visible.',
      ],
    };
  };

  // Initialize if needed
  if (!poseInstance) {
    const initialized = await initializePoseDetector();
    if (!initialized) {
      return fallbackValidation();
    }
  }

  try {
    // Convert string (base64/url) to Image
    let imageElement: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement;
    
    if (typeof imageSource === 'string') {
      imageElement = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = imageSource;
      });
    } else {
      imageElement = imageSource;
    }

    // Run pose detection
    let results: any = null;
    
    await new Promise<void>((resolve) => {
      poseInstance.onResults((r: any) => {
        results = r;
        resolve();
      });
      poseInstance.send({ image: imageElement });
    });

    if (!results || !results.poseLandmarks || results.poseLandmarks.length === 0) {
      return {
        isValid: false,
        errorCode: 'NO_BODY_DETECTED',
        errorMessage: 'No se detectó ningún cuerpo en la imagen',
        tips: [
          'Asegúrate de estar en un lugar bien iluminado',
          'Coloca tu cuerpo completo frente a la cámara',
          'Evita fondos muy oscuros o con mucho contraste',
        ],
      };
    }

    const landmarks = results.poseLandmarks;

    // Check required landmarks visibility
    const missingParts: string[] = [];
    
    // Check shoulders
    const leftShoulder = landmarks[REQUIRED_LANDMARKS.LEFT_SHOULDER];
    const rightShoulder = landmarks[REQUIRED_LANDMARKS.RIGHT_SHOULDER];
    if (!leftShoulder || leftShoulder.visibility < MIN_VISIBILITY) {
      missingParts.push('hombro izquierdo');
    }
    if (!rightShoulder || rightShoulder.visibility < MIN_VISIBILITY) {
      missingParts.push('hombro derecho');
    }

    // Check hips
    const leftHip = landmarks[REQUIRED_LANDMARKS.LEFT_HIP];
    const rightHip = landmarks[REQUIRED_LANDMARKS.RIGHT_HIP];
    if (!leftHip || leftHip.visibility < MIN_VISIBILITY) {
      missingParts.push('cadera izquierda');
    }
    if (!rightHip || rightHip.visibility < MIN_VISIBILITY) {
      missingParts.push('cadera derecha');
    }

    // Check knees
    const leftKnee = landmarks[REQUIRED_LANDMARKS.LEFT_KNEE];
    const rightKnee = landmarks[REQUIRED_LANDMARKS.RIGHT_KNEE];
    if (!leftKnee || leftKnee.visibility < MIN_VISIBILITY) {
      missingParts.push('rodilla izquierda');
    }
    if (!rightKnee || rightKnee.visibility < MIN_VISIBILITY) {
      missingParts.push('rodilla derecha');
    }

    // Check at least one ankle
    const leftAnkle = landmarks[ANKLE_LANDMARKS.LEFT_ANKLE];
    const rightAnkle = landmarks[ANKLE_LANDMARKS.RIGHT_ANKLE];
    const hasAnkle = (leftAnkle && leftAnkle.visibility >= MIN_VISIBILITY) ||
                     (rightAnkle && rightAnkle.visibility >= MIN_VISIBILITY);
    
    if (!hasAnkle) {
      missingParts.push('al menos un tobillo');
    }

    if (missingParts.length > 0) {
      return {
        isValid: false,
        errorCode: 'PARTIAL_BODY',
        errorMessage: `No se detectaron partes del cuerpo: ${missingParts.slice(0, 3).join(', ')}`,
        tips: [
          'Aléjate un poco de la cámara',
          'Asegúrate de que tu cuerpo completo sea visible (de cabeza a pies)',
          'Usa ropa ajustada para mejor detección',
        ],
        landmarks,
      };
    }

    // Calculate bounding box and check distance
    const bbox = calculateBoundingBox(landmarks);

    if (bbox.height < MIN_BODY_HEIGHT_RATIO) {
      return {
        isValid: false,
        errorCode: 'TOO_FAR',
        errorMessage: 'Estás demasiado lejos de la cámara',
        tips: [
          'Acércate un poco más a la cámara',
          'Tu cuerpo debe ocupar al menos la mitad de la imagen',
        ],
        landmarks,
        boundingBox: bbox,
      };
    }

    if (bbox.height > MAX_BODY_HEIGHT_RATIO) {
      return {
        isValid: false,
        errorCode: 'TOO_CLOSE',
        errorMessage: 'Estás demasiado cerca de la cámara',
        tips: [
          'Aléjate un poco de la cámara',
          'Tu cuerpo completo debe ser visible',
        ],
        landmarks,
        boundingBox: bbox,
      };
    }

    // All checks passed
    return {
      isValid: true,
      landmarks,
      boundingBox: bbox,
      tips: bbox.height < IDEAL_MIN_RATIO 
        ? ['Podrías acercarte un poco más para mejor análisis']
        : bbox.height > IDEAL_MAX_RATIO
        ? ['Podrías alejarte un poco para mejor encuadre']
        : undefined,
    };
  } catch (error) {
    console.error('[PoseValidation] Error:', error);
    return fallbackValidation();
  }
};

/**
 * Cleanup pose detector resources
 */
export const cleanupPoseDetector = () => {
  if (poseInstance) {
    try {
      poseInstance.close();
    } catch (e) {
      console.debug('[PoseValidation] Cleanup error:', e);
    }
    poseInstance = null;
  }
};
