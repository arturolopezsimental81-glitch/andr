/**
 * Unit Conversion Hook
 * 
 * Provides weight and height conversion based on user preferences.
 * Supports metric (kg/cm) and imperial (lb/in) systems.
 */

import { useCallback, useMemo } from 'react';
import { useUserSettings } from './useUserSettings';
import { useApp } from '@/context/AppContext';

// Conversion constants
const KG_TO_LB = 2.20462;
const LB_TO_KG = 0.453592;
const CM_TO_IN = 0.393701;
const IN_TO_CM = 2.54;

export type UnitSystem = 'metric' | 'imperial';

interface UnitConversion {
  // Current unit system
  units: UnitSystem;
  
  // Weight conversions
  formatWeight: (kg: number, decimals?: number) => string;
  parseWeight: (value: number) => number; // Always returns kg for storage
  weightUnit: string;
  
  // Height conversions
  formatHeight: (cm: number, decimals?: number) => string;
  parseHeight: (value: number) => number; // Always returns cm for storage
  heightUnit: string;
  
  // Convert for display
  toDisplayWeight: (kg: number) => number;
  toDisplayHeight: (cm: number) => number;
  
  // Convert from display input back to metric for storage
  fromDisplayWeight: (displayValue: number) => number;
  fromDisplayHeight: (displayValue: number) => number;
}

export const useUnits = (): UnitConversion => {
  const { userProfile } = useApp();
  const { units } = useUserSettings(userProfile?.id || null);
  
  const isImperial = units === 'imperial';
  
  // Convert kg to display unit
  const toDisplayWeight = useCallback((kg: number): number => {
    if (isImperial) {
      return kg * KG_TO_LB;
    }
    return kg;
  }, [isImperial]);
  
  // Convert display unit back to kg for storage
  const fromDisplayWeight = useCallback((displayValue: number): number => {
    if (isImperial) {
      return displayValue * LB_TO_KG;
    }
    return displayValue;
  }, [isImperial]);
  
  // Convert cm to display unit
  const toDisplayHeight = useCallback((cm: number): number => {
    if (isImperial) {
      return cm * CM_TO_IN;
    }
    return cm;
  }, [isImperial]);
  
  // Convert display unit back to cm for storage
  const fromDisplayHeight = useCallback((displayValue: number): number => {
    if (isImperial) {
      return displayValue * IN_TO_CM;
    }
    return displayValue;
  }, [isImperial]);
  
  // Format weight with unit label
  const formatWeight = useCallback((kg: number, decimals: number = 1): string => {
    if (kg === 0) return isImperial ? '0 lb' : '0 kg';
    
    const displayValue = toDisplayWeight(kg);
    const rounded = decimals === 0 
      ? Math.round(displayValue)
      : Number(displayValue.toFixed(decimals));
    
    return `${rounded} ${isImperial ? 'lb' : 'kg'}`;
  }, [isImperial, toDisplayWeight]);
  
  // Format height with unit label
  const formatHeight = useCallback((cm: number, decimals: number = 1): string => {
    if (cm === 0) return isImperial ? '0 in' : '0 cm';
    
    const displayValue = toDisplayHeight(cm);
    const rounded = decimals === 0 
      ? Math.round(displayValue)
      : Number(displayValue.toFixed(decimals));
    
    return `${rounded} ${isImperial ? 'in' : 'cm'}`;
  }, [isImperial, toDisplayHeight]);
  
  // Parse weight input (convert from display to kg for storage)
  const parseWeight = useCallback((value: number): number => {
    return fromDisplayWeight(value);
  }, [fromDisplayWeight]);
  
  // Parse height input (convert from display to cm for storage)
  const parseHeight = useCallback((value: number): number => {
    return fromDisplayHeight(value);
  }, [fromDisplayHeight]);
  
  return useMemo(() => ({
    units: units as UnitSystem,
    formatWeight,
    parseWeight,
    weightUnit: isImperial ? 'lb' : 'kg',
    formatHeight,
    parseHeight,
    heightUnit: isImperial ? 'in' : 'cm',
    toDisplayWeight,
    toDisplayHeight,
    fromDisplayWeight,
    fromDisplayHeight,
  }), [
    units,
    formatWeight,
    parseWeight,
    formatHeight,
    parseHeight,
    isImperial,
    toDisplayWeight,
    toDisplayHeight,
    fromDisplayWeight,
    fromDisplayHeight,
  ]);
};
