/**
 * Returns the appropriate redirect URL for OAuth flows.
 * - Native Capacitor apps: returns deep link scheme
 * - Web: returns current origin
 */
export const getAuthRedirectUrl = (): string => {
  // Check if running on native Capacitor platform
  const isNative = typeof window !== 'undefined' && 
    (window as any).Capacitor?.isNativePlatform?.();
  
  if (isNative) {
    return 'bodestat://auth/callback';
  }
  
  return typeof window !== 'undefined' ? window.location.origin : '';
};
