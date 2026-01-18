import { useState, useCallback, useRef } from 'react';

interface MealSuggestion {
  name: string;
  description: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  ingredients: string[];
}

interface CacheEntry {
  suggestions: MealSuggestion[];
  timestamp: number;
  key: string;
}

interface RemainingMacros {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

// Cache duration: 30 minutes
const CACHE_DURATION = 30 * 60 * 1000;

// How similar macros need to be to use cached result (within 15%)
const MACRO_TOLERANCE = 0.15;

// Generate a cache key based on meal type and approximate macros
const generateCacheKey = (mealType: string, macros: RemainingMacros): string => {
  // Round macros to nearest 50/10 for better cache hits
  const roundedCalories = Math.round(macros.calories / 50) * 50;
  const roundedProtein = Math.round(macros.protein / 10) * 10;
  const roundedCarbs = Math.round(macros.carbs / 10) * 10;
  const roundedFat = Math.round(macros.fat / 10) * 10;
  
  return `${mealType}-${roundedCalories}-${roundedProtein}-${roundedCarbs}-${roundedFat}`;
};

// Check if two macro profiles are similar enough
const areMacrosSimilar = (a: RemainingMacros, b: RemainingMacros): boolean => {
  const tolerance = MACRO_TOLERANCE;
  
  const caloriesDiff = Math.abs(a.calories - b.calories) / Math.max(a.calories, 1);
  const proteinDiff = Math.abs(a.protein - b.protein) / Math.max(a.protein, 1);
  const carbsDiff = Math.abs(a.carbs - b.carbs) / Math.max(a.carbs, 1);
  const fatDiff = Math.abs(a.fat - b.fat) / Math.max(a.fat, 1);
  
  return caloriesDiff <= tolerance && proteinDiff <= tolerance && 
         carbsDiff <= tolerance && fatDiff <= tolerance;
};

// Parse macros from cache key
const parseMacrosFromKey = (key: string): RemainingMacros | null => {
  const parts = key.split('-');
  if (parts.length !== 5) return null;
  
  return {
    calories: parseInt(parts[1]) || 0,
    protein: parseInt(parts[2]) || 0,
    carbs: parseInt(parts[3]) || 0,
    fat: parseInt(parts[4]) || 0,
  };
};

export const useMealSuggestionsCache = () => {
  const cacheRef = useRef<Map<string, CacheEntry>>(new Map());
  const [lastCacheHit, setLastCacheHit] = useState<boolean>(false);

  // Get cached suggestions if available and valid
  const getCached = useCallback((mealType: string, macros: RemainingMacros): MealSuggestion[] | null => {
    const now = Date.now();
    const exactKey = generateCacheKey(mealType, macros);
    
    // Try exact match first
    const exactEntry = cacheRef.current.get(exactKey);
    if (exactEntry && (now - exactEntry.timestamp) < CACHE_DURATION) {
      console.log('Cache hit (exact):', exactKey);
      setLastCacheHit(true);
      return exactEntry.suggestions;
    }
    
    // Try fuzzy match with similar macros
    for (const [key, entry] of cacheRef.current.entries()) {
      if (!key.startsWith(mealType)) continue;
      if ((now - entry.timestamp) >= CACHE_DURATION) continue;
      
      const cachedMacros = parseMacrosFromKey(key);
      if (cachedMacros && areMacrosSimilar(macros, cachedMacros)) {
        console.log('Cache hit (fuzzy):', key, 'for', exactKey);
        setLastCacheHit(true);
        return entry.suggestions;
      }
    }
    
    setLastCacheHit(false);
    return null;
  }, []);

  // Set cache entry
  const setCache = useCallback((mealType: string, macros: RemainingMacros, suggestions: MealSuggestion[]) => {
    const key = generateCacheKey(mealType, macros);
    cacheRef.current.set(key, {
      suggestions,
      timestamp: Date.now(),
      key,
    });
    
    // Clean old entries (keep max 20)
    if (cacheRef.current.size > 20) {
      const now = Date.now();
      const entries = Array.from(cacheRef.current.entries());
      
      // Remove expired entries first
      for (const [k, v] of entries) {
        if ((now - v.timestamp) >= CACHE_DURATION) {
          cacheRef.current.delete(k);
        }
      }
      
      // If still too many, remove oldest
      if (cacheRef.current.size > 20) {
        const sorted = Array.from(cacheRef.current.entries())
          .sort((a, b) => a[1].timestamp - b[1].timestamp);
        
        for (let i = 0; i < sorted.length - 15; i++) {
          cacheRef.current.delete(sorted[i][0]);
        }
      }
    }
    
    console.log('Cache set:', key, 'Total entries:', cacheRef.current.size);
  }, []);

  // Clear all cache
  const clearCache = useCallback(() => {
    cacheRef.current.clear();
    console.log('Cache cleared');
  }, []);

  // Get cache stats
  const getCacheStats = useCallback(() => {
    const now = Date.now();
    let validEntries = 0;
    let expiredEntries = 0;
    
    for (const entry of cacheRef.current.values()) {
      if ((now - entry.timestamp) < CACHE_DURATION) {
        validEntries++;
      } else {
        expiredEntries++;
      }
    }
    
    return { validEntries, expiredEntries, total: cacheRef.current.size };
  }, []);

  return {
    getCached,
    setCache,
    clearCache,
    getCacheStats,
    lastCacheHit,
  };
};
