import React, { useEffect, useRef, useState, useCallback } from 'react';
import { X, FlipHorizontal, AlertCircle, Loader2, Zap, Camera, ScanLine, Keyboard, Search, Flashlight, ImagePlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BrowserMultiFormatReader, BarcodeFormat, DecodeHintType } from '@zxing/library';
import { toast } from 'sonner';
import { requestCameraPermission, isNativeApp } from '@/utils/cameraPermissions';

interface BarcodeScannerProps {
  isOpen: boolean;
  onClose: () => void;
  onScan: (barcode: string) => void;
}

interface NutritionData {
  name: string;
  brand: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  servingSize: string;
  image: string | null;
  barcode: string;
  hasIncompleteData?: boolean;
}

// Extract nutrition from Open Food Facts product
const extractNutritionFromOFF = (product: any, barcode: string): NutritionData => {
  const nutriments = product.nutriments || {};
  
  // Try multiple fields for calories
  let calories = 0;
  if (nutriments['energy-kcal_100g']) {
    calories = Math.round(nutriments['energy-kcal_100g']);
  } else if (nutriments['energy-kcal']) {
    calories = Math.round(nutriments['energy-kcal']);
  } else if (nutriments['energy-kcal_serving']) {
    calories = Math.round(nutriments['energy-kcal_serving']);
  } else if (nutriments['energy_100g']) {
    calories = Math.round(nutriments['energy_100g'] / 4.184);
  } else if (nutriments['energy']) {
    calories = Math.round(nutriments['energy'] / 4.184);
  } else if (nutriments['energy_value']) {
    // Some products have energy_value in kcal
    calories = Math.round(nutriments['energy_value']);
  }
  
  // Extract macros with more fallbacks
  const protein = Math.round((
    nutriments.proteins_100g || 
    nutriments.proteins || 
    nutriments.proteins_serving || 
    nutriments['proteins_value'] || 
    0
  ) * 10) / 10;
  
  const carbs = Math.round((
    nutriments.carbohydrates_100g || 
    nutriments.carbohydrates || 
    nutriments.carbohydrates_serving ||
    nutriments['carbohydrates_value'] || 
    0
  ) * 10) / 10;
  
  const fat = Math.round((
    nutriments.fat_100g || 
    nutriments.fat || 
    nutriments.fat_serving ||
    nutriments['fat_value'] || 
    0
  ) * 10) / 10;
  
  // Get serving size with better parsing
  let servingSize = product.serving_size || product.quantity || '100g';
  // Clean up weird serving sizes like "0.01 kg"
  if (servingSize.includes('kg') && parseFloat(servingSize) < 1) {
    const grams = parseFloat(servingSize) * 1000;
    servingSize = `${Math.round(grams)}g`;
  }
  
  return {
    name: product.product_name || product.product_name_es || product.product_name_en || 'Producto encontrado',
    brand: product.brands || '',
    calories,
    protein,
    carbs,
    fat,
    fiber: Math.round((nutriments.fiber_100g || nutriments.fiber || 0) * 10) / 10,
    sugar: Math.round((nutriments.sugars_100g || nutriments.sugars || 0) * 10) / 10,
    sodium: Math.round((nutriments.sodium_100g || nutriments.sodium || 0) * 1000),
    servingSize,
    image: product.image_url || product.image_front_url || null,
    barcode,
    hasIncompleteData: calories === 0 && protein === 0 && carbs === 0 && fat === 0,
  };
};

// Check if nutrition data is complete
const hasValidNutrition = (data: NutritionData): boolean => {
  return data.calories > 0 || data.protein > 0 || data.carbs > 0 || data.fat > 0;
};

// Estimate nutrition for known product categories based on name
const estimateNutritionByName = (name: string, brand: string): Partial<NutritionData> | null => {
  const lowerName = (name + ' ' + brand).toLowerCase();
  
  // Cheetos and similar cheese snacks (per 100g)
  if (lowerName.includes('cheetos') || lowerName.includes('cheese puff')) {
    return { calories: 550, protein: 6, carbs: 56, fat: 34 };
  }
  // Doritos and corn chips
  if (lowerName.includes('doritos') || lowerName.includes('nacho')) {
    return { calories: 500, protein: 7, carbs: 60, fat: 25 };
  }
  // Lays and potato chips
  if (lowerName.includes('lays') || lowerName.includes('potato chip') || lowerName.includes('papas')) {
    return { calories: 536, protein: 7, carbs: 52, fat: 35 };
  }
  // Coca-Cola and sodas
  if (lowerName.includes('coca') || lowerName.includes('pepsi') || lowerName.includes('cola')) {
    return { calories: 42, protein: 0, carbs: 11, fat: 0 };
  }
  
  // Energy drinks
  if (lowerName.includes('monster') || lowerName.includes('red bull') || lowerName.includes('rockstar') || lowerName.includes('energy')) {
    return { calories: 45, protein: 0, carbs: 11, fat: 0 };
  }
  if (lowerName.includes('reign') || lowerName.includes('bang') || lowerName.includes('celsius')) {
    return { calories: 10, protein: 0, carbs: 0, fat: 0 }; // Sugar-free versions
  }
  if (lowerName.includes('gatorade') || lowerName.includes('powerade')) {
    return { calories: 25, protein: 0, carbs: 6, fat: 0 };
  }
  
  // Chocolates
  if (lowerName.includes('snickers')) {
    return { calories: 488, protein: 8, carbs: 60, fat: 24 };
  }
  if (lowerName.includes('kitkat') || lowerName.includes('kit kat')) {
    return { calories: 518, protein: 7, carbs: 65, fat: 26 };
  }
  if (lowerName.includes('m&m') || lowerName.includes('m&ms')) {
    return { calories: 479, protein: 4, carbs: 71, fat: 21 };
  }
  if (lowerName.includes('twix')) {
    return { calories: 495, protein: 5, carbs: 64, fat: 25 };
  }
  if (lowerName.includes('milky way')) {
    return { calories: 456, protein: 4, carbs: 71, fat: 17 };
  }
  if (lowerName.includes('hershey') || lowerName.includes('chocolate')) {
    return { calories: 535, protein: 8, carbs: 60, fat: 30 };
  }
  if (lowerName.includes('nutella')) {
    return { calories: 539, protein: 6, carbs: 57, fat: 31 };
  }
  if (lowerName.includes('ferrero') || lowerName.includes('rocher')) {
    return { calories: 576, protein: 7, carbs: 49, fat: 40 };
  }
  
  // Cookies and biscuits
  if (lowerName.includes('oreo')) {
    return { calories: 480, protein: 4, carbs: 70, fat: 21 };
  }
  if (lowerName.includes('chips ahoy')) {
    return { calories: 490, protein: 5, carbs: 68, fat: 23 };
  }
  if (lowerName.includes('galleta') || lowerName.includes('cookie') || lowerName.includes('biscuit')) {
    return { calories: 450, protein: 5, carbs: 65, fat: 20 };
  }
  if (lowerName.includes('maria') || lowerName.includes('digestive')) {
    return { calories: 435, protein: 7, carbs: 75, fat: 12 };
  }
  
  // Protein bars
  if (lowerName.includes('quest bar') || lowerName.includes('quest protein')) {
    return { calories: 190, protein: 21, carbs: 22, fat: 8 };
  }
  if (lowerName.includes('rxbar') || lowerName.includes('rx bar')) {
    return { calories: 210, protein: 12, carbs: 24, fat: 9 };
  }
  if (lowerName.includes('clif bar') || lowerName.includes('cliff bar')) {
    return { calories: 250, protein: 10, carbs: 44, fat: 6 };
  }
  if (lowerName.includes('kind bar') || lowerName.includes('kind nut')) {
    return { calories: 200, protein: 6, carbs: 17, fat: 15 };
  }
  if (lowerName.includes('protein bar') || lowerName.includes('barra proteina')) {
    return { calories: 200, protein: 20, carbs: 20, fat: 8 };
  }
  if (lowerName.includes('one bar') || lowerName.includes('oh yeah')) {
    return { calories: 220, protein: 20, carbs: 23, fat: 8 };
  }
  
  // Cereal bars
  if (lowerName.includes('nature valley') || lowerName.includes('granola bar')) {
    return { calories: 450, protein: 6, carbs: 68, fat: 18 };
  }
  if (lowerName.includes('nutri-grain') || lowerName.includes('nutrigrain')) {
    return { calories: 370, protein: 4, carbs: 76, fat: 8 };
  }
  
  // Pringles and similar
  if (lowerName.includes('pringles')) {
    return { calories: 536, protein: 4, carbs: 52, fat: 35 };
  }
  if (lowerName.includes('ruffles')) {
    return { calories: 540, protein: 6, carbs: 52, fat: 35 };
  }
  
  // Candy
  if (lowerName.includes('skittles') || lowerName.includes('starburst')) {
    return { calories: 400, protein: 0, carbs: 91, fat: 4 };
  }
  if (lowerName.includes('gummy') || lowerName.includes('gomita') || lowerName.includes('haribo')) {
    return { calories: 343, protein: 7, carbs: 77, fat: 0 };
  }
  
  return null;
};

const fetchNutritionData = async (barcode: string): Promise<NutritionData | null> => {
  try {
    console.log('Fetching nutrition data for barcode:', barcode);
    
    // Try Open Food Facts first
    const response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}.json`);
    const data = await response.json();
    
    if (data.status === 1 && data.product) {
      const product = data.product;
      let nutritionData = extractNutritionFromOFF(product, barcode);
      
      // If data is incomplete, try to estimate based on product name
      if (!hasValidNutrition(nutritionData)) {
        console.log('Nutrition data incomplete, attempting estimation...');
        const estimated = estimateNutritionByName(nutritionData.name, nutritionData.brand);
        if (estimated) {
          nutritionData = {
            ...nutritionData,
            calories: estimated.calories || 0,
            protein: estimated.protein || 0,
            carbs: estimated.carbs || 0,
            fat: estimated.fat || 0,
            hasIncompleteData: true, // Still mark as estimated
          };
          console.log('Applied estimated nutrition:', estimated);
        }
      }
      
      return nutritionData;
    }
    return null;
  } catch (error) {
    console.error('Error fetching nutrition data:', error);
    return null;
  }
};

export const BarcodeScanner: React.FC<BarcodeScannerProps> = ({ isOpen, onClose, onScan }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const readerRef = useRef<BrowserMultiFormatReader | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [detected, setDetected] = useState(false);
  const [lastDetectedCode, setLastDetectedCode] = useState<string | null>(null);
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [processingImage, setProcessingImage] = useState(false);
  
  const lastScannedRef = useRef<string | null>(null);
  const processingRef = useRef(false);

  const stopScanner = useCallback(() => {
    try {
      if (readerRef.current) {
        readerRef.current.reset();
        readerRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
    } catch (e) {
      console.error('Error stopping scanner:', e);
    }
    setScanning(false);
    setDetected(false);
    setLastDetectedCode(null);
  }, []);

  const processBarcode = useCallback(async (code: string) => {
    if (processingRef.current) return;
    
    processingRef.current = true;
    lastScannedRef.current = code;
    setProcessing(true);
    setDetected(true);
    setLastDetectedCode(code);
    
    if ('vibrate' in navigator) {
      navigator.vibrate([50, 30, 100]);
    }
    
    toast.info(`Código: ${code}`, { duration: 2000 });
    
    const nutritionData = await fetchNutritionData(code);
    
    if (nutritionData) {
      toast.success(`¡${nutritionData.name}!`);
      stopScanner();
      onScan(JSON.stringify(nutritionData));
    } else {
      toast.error('Producto no encontrado en la base de datos');
      setProcessing(false);
      setDetected(false);
      setLastDetectedCode(null);
      processingRef.current = false;
      setTimeout(() => { 
        lastScannedRef.current = null;
      }, 1500);
    }
  }, [stopScanner, onScan]);

  const handleManualSearch = useCallback(async () => {
    const code = manualCode.trim();
    if (!code || code.length < 8) {
      toast.error('Ingresa un código válido (mínimo 8 dígitos)');
      return;
    }
    await processBarcode(code);
  }, [manualCode, processBarcode]);

  // Function to scan barcode from image/photo
  const handleImageScan = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProcessingImage(true);
    setError(null);

    try {
      // Create image element from file
      const imageUrl = URL.createObjectURL(file);
      const img = new Image();
      
      img.onload = async () => {
        try {
          // Configure hints for better detection
          const hints = new Map();
          hints.set(DecodeHintType.POSSIBLE_FORMATS, [
            BarcodeFormat.EAN_13,
            BarcodeFormat.EAN_8,
            BarcodeFormat.UPC_A,
            BarcodeFormat.UPC_E,
            BarcodeFormat.CODE_128,
            BarcodeFormat.CODE_39,
          ]);
          hints.set(DecodeHintType.TRY_HARDER, true);

          const reader = new BrowserMultiFormatReader(hints);
          
          // Create canvas to process the image
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            
            // Try to decode the barcode from the image
            try {
              const result = await reader.decodeFromImageElement(img);
              if (result) {
                const code = result.getText();
                console.log('Barcode detected from image:', code);
                toast.success(`Código detectado: ${code}`);
                await processBarcode(code);
              }
            } catch (decodeError) {
              console.log('Could not decode barcode from image:', decodeError);
              toast.error('No se pudo detectar un código de barras en la imagen. Intenta con otra foto o usa el escáner en vivo.');
            }
          }

          URL.revokeObjectURL(imageUrl);
        } catch (err) {
          console.error('Error processing image:', err);
          toast.error('Error al procesar la imagen');
        } finally {
          setProcessingImage(false);
        }
      };

      img.onerror = () => {
        toast.error('Error al cargar la imagen');
        setProcessingImage(false);
        URL.revokeObjectURL(imageUrl);
      };

      img.src = imageUrl;
    } catch (err) {
      console.error('Error reading image file:', err);
      toast.error('Error al leer el archivo de imagen');
      setProcessingImage(false);
    }

    // Reset input to allow scanning the same image again
    e.target.value = '';
  }, [processBarcode]);

  const initScanner = useCallback(async () => {
    if (!videoRef.current || processing) return;
    
    setError(null);
    lastScannedRef.current = null;
    processingRef.current = false;
    setShowManualInput(false);

    try {
      stopScanner();
      await new Promise(resolve => setTimeout(resolve, 100));

      // Request camera permission using cross-platform utility
      const { granted, isNative } = await requestCameraPermission();
      
      if (!granted) {
        const message = isNative
          ? 'Permite el acceso a la cámara en Ajustes > Aplicaciones > [App] > Permisos > Cámara'
          : 'Permite el acceso a la cámara para escanear';
        setError(message);
        return;
      }

      // Configure ZXing with optimal hints for fast scanning
      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [
        BarcodeFormat.EAN_13,
        BarcodeFormat.EAN_8,
        BarcodeFormat.UPC_A,
        BarcodeFormat.UPC_E,
        BarcodeFormat.CODE_128,
        BarcodeFormat.CODE_39,
      ]);
      hints.set(DecodeHintType.TRY_HARDER, true);

      // Create reader with hints and 100ms delay between scans for ultra-fast detection
      const reader = new BrowserMultiFormatReader(hints, 100);
      readerRef.current = reader;

      // Get video devices
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(d => d.kind === 'videoinput');
      
      // Find back camera on mobile
      let selectedDevice = videoDevices[0]?.deviceId;
      if (facingMode === 'environment') {
        const backCamera = videoDevices.find(d => 
          d.label.toLowerCase().includes('back') || 
          d.label.toLowerCase().includes('rear') ||
          d.label.toLowerCase().includes('trasera')
        );
        if (backCamera) selectedDevice = backCamera.deviceId;
      } else {
        const frontCamera = videoDevices.find(d => 
          d.label.toLowerCase().includes('front') || 
          d.label.toLowerCase().includes('frontal')
        );
        if (frontCamera) selectedDevice = frontCamera.deviceId;
      }

      // Start continuous scanning
      await reader.decodeFromVideoDevice(
        selectedDevice || undefined,
        videoRef.current,
        async (result, error) => {
          if (processingRef.current) return;
          
          if (result) {
            const code = result.getText();
            console.log('ZXing detected:', code);
            
            if (code && code.length >= 8 && code !== lastScannedRef.current) {
              await processBarcode(code);
            }
          }
          // Silently ignore decode errors - they happen constantly when no barcode is in view
        }
      );

      // Store stream reference for cleanup
      if (videoRef.current.srcObject instanceof MediaStream) {
        streamRef.current = videoRef.current.srcObject;
      }

      setScanning(true);

    } catch (err: any) {
      console.error('Camera error:', err);
      const isNative = isNativeApp();
      
      if (err.name === 'NotAllowedError') {
        setError(isNative 
          ? 'Permite el acceso a la cámara en Ajustes > Aplicaciones > [App] > Permisos > Cámara'
          : 'Permite el acceso a la cámara para escanear');
      } else if (err.name === 'NotFoundError') {
        setError('No se encontró cámara en este dispositivo');
      } else {
        setError('Error al iniciar la cámara. Usa la entrada manual.');
      }
    }
  }, [facingMode, stopScanner, processing, processBarcode]);

  const switchCamera = useCallback(() => {
    stopScanner();
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  }, [stopScanner]);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => initScanner(), 200);
      return () => clearTimeout(timer);
    } else {
      stopScanner();
      setProcessing(false);
      setShowManualInput(false);
      setManualCode('');
      lastScannedRef.current = null;
      processingRef.current = false;
    }
    return () => stopScanner();
  }, [isOpen, facingMode, initScanner, stopScanner]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col" style={{ touchAction: 'none' }}>
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-20 px-4 py-4 pt-safe flex items-center justify-between bg-gradient-to-b from-black/90 via-black/50 to-transparent">
        <button 
          onClick={() => { stopScanner(); onClose(); }} 
          className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center active:scale-90 transition-transform border border-white/20"
        >
          <X className="text-white" size={22} />
        </button>
        <div className="flex items-center gap-2">
          <ScanLine className="text-primary" size={20} />
          <h1 className="text-white font-semibold">Escanear Producto</h1>
        </div>
        <button 
          onClick={switchCamera} 
          className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center active:scale-90 transition-transform border border-white/20"
        >
          <FlipHorizontal className="text-white" size={20} />
        </button>
      </div>

      {/* Camera View */}
      <div className="flex-1 relative overflow-hidden">
        {error ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center px-8">
              <AlertCircle className="text-destructive mx-auto mb-4" size={64} />
              <p className="text-white mb-6 text-lg font-medium">{error}</p>
              <div className="flex flex-col gap-3">
                <Button onClick={initScanner} size="lg" className="rounded-full px-8">
                  <Camera className="mr-2" size={18} />
                  Reintentar Cámara
                </Button>
                <Button 
                  onClick={() => setShowManualInput(true)} 
                  variant="outline" 
                  size="lg" 
                  className="rounded-full px-8 bg-white/10 border-white/20 text-white hover:bg-white/20"
                >
                  <Keyboard className="mr-2" size={18} />
                  Ingresar Manualmente
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Video element for ZXing */}
            <video 
              ref={videoRef}
              className="absolute inset-0 w-full h-full object-cover"
              playsInline
              muted
              autoPlay
            />
            
            {/* Overlay */}
            <div className="absolute inset-0 pointer-events-none">
              {/* Dark edges */}
              <div className="absolute inset-0">
                <div className="absolute top-0 left-0 right-0 h-[20%] bg-gradient-to-b from-black/80 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 h-[30%] bg-gradient-to-t from-black/90 to-transparent" />
                <div className="absolute top-[20%] left-0 w-[5%] h-[50%] bg-black/40" />
                <div className="absolute top-[20%] right-0 w-[5%] h-[50%] bg-black/40" />
              </div>
              
              {/* Scan frame */}
              <div className="absolute top-[35%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-sm h-52">
                {/* Success glow */}
                {detected && (
                  <div className="absolute -inset-6 rounded-3xl bg-green-500/40 animate-pulse" />
                )}
                
                {/* Corner brackets */}
                <div className={`absolute -top-1 -left-1 w-20 h-20 border-t-[6px] border-l-[6px] rounded-tl-3xl transition-all duration-150 ${
                  detected ? 'border-green-400 scale-110' : 'border-primary'
                }`} />
                <div className={`absolute -top-1 -right-1 w-20 h-20 border-t-[6px] border-r-[6px] rounded-tr-3xl transition-all duration-150 ${
                  detected ? 'border-green-400 scale-110' : 'border-primary'
                }`} />
                <div className={`absolute -bottom-1 -left-1 w-20 h-20 border-b-[6px] border-l-[6px] rounded-bl-3xl transition-all duration-150 ${
                  detected ? 'border-green-400 scale-110' : 'border-primary'
                }`} />
                <div className={`absolute -bottom-1 -right-1 w-20 h-20 border-b-[6px] border-r-[6px] rounded-br-3xl transition-all duration-150 ${
                  detected ? 'border-green-400 scale-110' : 'border-primary'
                }`} />
                
                {/* Scanning animation - laser line */}
                {scanning && !processing && !detected && (
                  <div className="absolute inset-x-2 overflow-hidden h-full">
                    <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent shadow-[0_0_15px_3px_hsl(var(--primary))] animate-scanner-beam rounded-full" />
                  </div>
                )}
                
                {/* Center crosshair */}
                {scanning && !processing && !detected && (
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                    <div className="w-8 h-0.5 bg-primary/60" />
                    <div className="w-0.5 h-8 bg-primary/60 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                  </div>
                )}

                {/* Code display */}
                {lastDetectedCode && (
                  <div className={`absolute -bottom-14 left-1/2 -translate-x-1/2 backdrop-blur-md rounded-2xl px-6 py-3 animate-fade-in shadow-xl ${
                    detected ? 'bg-green-500/95' : 'bg-primary/95'
                  }`}>
                    <span className="text-white text-lg font-mono font-bold tracking-wider">{lastDetectedCode}</span>
                  </div>
                )}
              </div>
              
              {/* Hint text */}
              {scanning && !processing && !detected && (
                <div className="absolute top-[58%] left-1/2 -translate-x-1/2 text-center">
                  <p className="text-white/80 text-sm font-medium animate-pulse">
                    Centra el código de barras en el recuadro
                  </p>
                </div>
              )}
            </div>

            {/* Processing overlay */}
            {processing && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/70 z-30 animate-fade-in">
                <div className="bg-card/95 backdrop-blur-xl rounded-3xl p-8 flex flex-col items-center gap-4 shadow-2xl border border-border">
                  <div className="relative">
                    <Loader2 className="text-primary animate-spin" size={48} />
                  </div>
                  <p className="text-foreground font-semibold text-lg">Buscando producto...</p>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Manual Input Modal */}
      {showManualInput && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 animate-fade-in p-4">
          <div className="bg-card rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-border">
            <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
              <Keyboard size={20} className="text-primary" />
              Ingreso Manual
            </h2>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-muted-foreground mb-2 block">
                  Código de barras (EAN/UPC)
                </label>
                <Input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="Ej: 7501055363131"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value.replace(/\D/g, ''))}
                  className="text-lg font-mono text-center h-14"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && manualCode.length >= 8) {
                      handleManualSearch();
                    }
                  }}
                />
              </div>
              <div className="flex gap-3">
                <Button 
                  variant="outline" 
                  onClick={() => setShowManualInput(false)}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button 
                  onClick={handleManualSearch}
                  disabled={processing || manualCode.length < 8}
                  className="flex-1"
                >
                  {processing ? (
                    <Loader2 className="animate-spin mr-2" size={18} />
                  ) : (
                    <Search className="mr-2" size={18} />
                  )}
                  Buscar
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hidden file input for taking photo */}
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleImageScan}
        className="hidden"
      />
      
      {/* Hidden file input for gallery selection */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageScan}
        className="hidden"
      />

      {/* Footer */}
      <div className="px-4 py-4 pb-safe bg-gradient-to-t from-black via-black/95 to-transparent">
        {/* Action buttons */}
        {!showManualInput && !error && (
          <div className="flex gap-2 mb-3">
            {/* Take Photo button - uses camera capture */}
            <button
              onClick={() => photoInputRef.current?.click()}
              disabled={processingImage}
              className="flex-1 bg-primary/80 backdrop-blur-md rounded-2xl p-3.5 border border-primary/30 flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-50"
            >
              {processingImage ? (
                <Loader2 className="text-white animate-spin" size={20} />
              ) : (
                <Camera className="text-white" size={20} />
              )}
              <span className="text-white font-medium text-sm">
                {processingImage ? 'Analizando...' : 'Tomar foto'}
              </span>
            </button>
            {/* Gallery button - opens file picker without capture */}
            <button
              onClick={() => galleryInputRef.current?.click()}
              disabled={processingImage}
              className="flex-1 bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/20 flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-50"
            >
              <ImagePlus className="text-white" size={20} />
              <span className="text-white font-medium text-sm">Galería</span>
            </button>
          </div>
        )}
        
        {/* Manual code button - shown as secondary option */}
        {!showManualInput && !error && (
          <div className="mb-3">
            <button
              onClick={() => setShowManualInput(true)}
              className="w-full bg-white/5 backdrop-blur-md rounded-2xl p-3 border border-white/10 flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              <Keyboard className="text-white/70" size={18} />
              <span className="text-white/70 font-medium text-sm">Ingresar código manualmente</span>
            </button>
          </div>
        )}
        
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10">
          {scanning && !processing && !processingImage ? (
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-green-500/30 flex items-center justify-center flex-shrink-0">
                <div className="w-8 h-8 rounded-full bg-green-500/50 flex items-center justify-center animate-pulse">
                  <Zap className="text-green-400" size={18} />
                </div>
              </div>
              <div>
                <p className="text-white font-semibold">Escáner listo</p>
                <p className="text-white/60 text-sm mt-0.5">
                  Apunta al código • Detección instantánea
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2 text-white/70 py-2">
              <Loader2 className="animate-spin" size={18} />
              <span>{processing || processingImage ? 'Procesando...' : 'Iniciando cámara...'}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BarcodeScanner;
