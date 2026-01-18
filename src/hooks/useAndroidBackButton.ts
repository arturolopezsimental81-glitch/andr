import { useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { isNativeApp } from '@/utils/cameraPermissions';

/**
 * Hook to handle Android hardware back button in Capacitor apps.
 * Navigates back in the app instead of closing it.
 */
export const useAndroidBackButton = () => {
  const { goBack, currentView } = useApp();

  useEffect(() => {
    // Only set up listener in native Capacitor environment
    if (!isNativeApp()) return;

    let App: any = null;
    let backButtonHandler: any = null;

    const setupListener = async () => {
      try {
        // Dynamically import to avoid bundling issues on web
        const capacitorApp = await import('@capacitor/app');
        App = capacitorApp.App;

        backButtonHandler = App.addListener('backButton', ({ canGoBack }: { canGoBack: boolean }) => {
          // If we're on the main views (dashboard, auth), let the default behavior happen
          // Otherwise, navigate back within the app
          const mainViews = ['dashboard', 'auth', 'onboarding'];
          
          if (mainViews.includes(currentView)) {
            // On main views, minimize the app instead of closing
            App.minimizeApp();
          } else {
            // Navigate back within the app
            goBack();
          }
        });

        console.log('Android back button listener set up');
      } catch (err) {
        // Not in Capacitor or plugin not available
        console.log('Capacitor App plugin not available:', err);
      }
    };

    setupListener();

    return () => {
      if (backButtonHandler) {
        backButtonHandler.remove();
      }
    };
  }, [goBack, currentView]);
};

