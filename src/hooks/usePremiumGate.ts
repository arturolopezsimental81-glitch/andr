import { useApp } from '@/context/AppContext';
import { usePremiumStatus } from '@/hooks/usePremiumStatus';
import { toast } from 'sonner';

/**
 * Hook to check premium status and show upgrade prompts
 * Uses the new usePremiumStatus hook for accurate 30-day expiry calculation
 * @returns Object with isPremium boolean and requirePremium function
 */
export const usePremiumGate = () => {
  const { userProfile, navigate } = useApp();
  const { isPremium, daysRemaining, isLoading } = usePremiumStatus(userProfile?.id || null);
  
  /**
   * Check if user is premium. If not, show toast and navigate to subscription page.
   * @param featureName - Name of the feature being accessed (for toast message)
   * @returns true if user is premium, false otherwise
   */
  const requirePremium = (featureName: string = 'esta función'): boolean => {
    if (isLoading) return false; // Don't allow access while checking
    if (isPremium) return true;
    
    toast.error(`${featureName} es exclusiva para Premium`, {
      description: 'Actualiza tu suscripción para desbloquear todas las funciones',
      action: {
        label: 'Ver planes',
        onClick: () => navigate('profile-subscription'),
      },
    });
    
    return false;
  };
  
  /**
   * Navigate to subscription page with a prompt
   */
  const showUpgradePrompt = () => {
    navigate('profile-subscription');
  };
  
  /**
   * Show warning if premium is about to expire
   */
  const showExpiryWarning = () => {
    if (isPremium && daysRemaining <= 7 && daysRemaining > 0) {
      toast.warning(`Tu Premium expira en ${daysRemaining} días`, {
        description: 'Renueva para mantener acceso a todas las funciones',
        action: {
          label: 'Renovar',
          onClick: () => navigate('profile-subscription'),
        },
      });
    }
  };
  
  return {
    isPremium,
    isLoading,
    daysRemaining,
    requirePremium,
    showUpgradePrompt,
    showExpiryWarning,
  };
};
