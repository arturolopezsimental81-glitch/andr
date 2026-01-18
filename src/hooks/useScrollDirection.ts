import { useState, useEffect, useCallback } from 'react';

export function useScrollDirection(threshold = 10) {
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  const handleScroll = useCallback(() => {
    const currentScrollY = window.scrollY;
    const scrollDiff = currentScrollY - lastScrollY;

    // Only trigger if scroll difference exceeds threshold
    if (Math.abs(scrollDiff) < threshold) {
      return;
    }

    // Show nav when scrolling up or at top
    if (currentScrollY < 10 || scrollDiff < 0) {
      setIsVisible(true);
    } else {
      // Hide nav when scrolling down
      setIsVisible(false);
    }

    setLastScrollY(currentScrollY);
  }, [lastScrollY, threshold]);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  return isVisible;
}
