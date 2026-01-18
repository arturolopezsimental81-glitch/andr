/**
 * Cross-platform camera permission utilities for web and Capacitor (Android/iOS)
 * Note: For Capacitor native apps, permissions are handled via AndroidManifest.xml
 * and the standard getUserMedia API works after the native app has camera permissions.
 */

// Check if running in Capacitor native environment
export const isNativeApp = (): boolean => {
  return typeof (window as any).Capacitor !== 'undefined' && 
         (window as any).Capacitor.isNativePlatform?.() === true;
};

// Request camera permission - works for both web and native
// In native apps, this triggers the OS permission dialog if not already granted
export const requestCameraPermission = async (): Promise<{ granted: boolean; isNative: boolean }> => {
  const native = isNativeApp();
  
  try {
    // Check permission API if available (web only)
    if (!native && navigator.permissions && navigator.permissions.query) {
      try {
        const status = await navigator.permissions.query({ name: 'camera' as PermissionName });
        if (status.state === 'denied') {
          return { granted: false, isNative: native };
        }
      } catch {
        // Permission query not supported for camera, proceed to getUserMedia
      }
    }
    
    // Request access directly - this triggers the permission prompt on both web and native
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    // Stop the stream immediately, we just wanted to trigger the permission prompt
    stream.getTracks().forEach(track => track.stop());
    return { granted: true, isNative: native };
  } catch (err) {
    console.error('Error requesting camera permission:', err);
    return { granted: false, isNative: native };
  }
};

// Get user media stream with fallbacks for different environments
export const getCameraStream = async (
  facingMode: 'user' | 'environment' = 'environment'
): Promise<MediaStream> => {
  const constraints = {
    video: {
      facingMode: facingMode,
      width: { ideal: 1080 },
      height: { ideal: 1920 },
    },
    audio: false,
  };

  try {
    return await navigator.mediaDevices.getUserMedia(constraints);
  } catch (err) {
    console.log('Falling back to basic video constraints');
    // Fallback to basic constraints
    return await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
  }
};
