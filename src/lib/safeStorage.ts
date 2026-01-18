/**
 * Safe Storage Helper
 * 
 * Provides localStorage-like API with fallback to in-memory storage
 * when localStorage is unavailable (private browsing, embedded webviews, etc.)
 */

// In-memory fallback storage
const memoryStorage = new Map<string, string>();

// Track if we've shown the storage warning
let hasWarnedAboutStorage = false;

/**
 * Check if localStorage is available and writable
 */
export const isStorageAvailable = (): boolean => {
  try {
    const testKey = '__storage_test__';
    localStorage.setItem(testKey, 'test');
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
};

// Cache the result to avoid repeated checks
const storageAvailable = isStorageAvailable();

/**
 * Get whether we're using fallback memory storage
 */
export const isUsingMemoryFallback = (): boolean => !storageAvailable;

/**
 * Safe getItem - returns null if key doesn't exist or storage fails
 */
export const safeGetItem = (key: string): string | null => {
  try {
    if (storageAvailable) {
      return localStorage.getItem(key);
    }
    return memoryStorage.get(key) ?? null;
  } catch (error) {
    console.debug('[safeStorage] getItem failed:', key, error);
    return memoryStorage.get(key) ?? null;
  }
};

/**
 * Safe setItem - silently falls back to memory storage on failure
 */
export const safeSetItem = (key: string, value: string): void => {
  try {
    if (storageAvailable) {
      localStorage.setItem(key, value);
    } else {
      memoryStorage.set(key, value);
    }
  } catch (error) {
    // Fallback to memory storage
    console.debug('[safeStorage] setItem failed, using memory:', key, error);
    memoryStorage.set(key, value);
  }
};

/**
 * Safe removeItem - silently handles failures
 */
export const safeRemoveItem = (key: string): void => {
  try {
    if (storageAvailable) {
      localStorage.removeItem(key);
    }
    memoryStorage.delete(key);
  } catch (error) {
    console.debug('[safeStorage] removeItem failed:', key, error);
    memoryStorage.delete(key);
  }
};

/**
 * Show storage warning once (non-blocking)
 * Only shows if storage is truly unavailable
 */
export const showStorageWarningOnce = (toast: (msg: string) => void): void => {
  if (!storageAvailable && !hasWarnedAboutStorage) {
    hasWarnedAboutStorage = true;
    toast('Tu sesión no se guardará en este navegador. Si cierras la app, tendrás que volver a iniciar sesión.');
  }
};

/**
 * Safe storage object that implements Storage interface
 * Can be used as a drop-in replacement for localStorage
 */
export const safeStorage: Storage = {
  get length(): number {
    try {
      if (storageAvailable) {
        return localStorage.length;
      }
      return memoryStorage.size;
    } catch {
      return memoryStorage.size;
    }
  },
  
  key(index: number): string | null {
    try {
      if (storageAvailable) {
        return localStorage.key(index);
      }
      const keys = Array.from(memoryStorage.keys());
      return keys[index] ?? null;
    } catch {
      const keys = Array.from(memoryStorage.keys());
      return keys[index] ?? null;
    }
  },
  
  getItem(key: string): string | null {
    return safeGetItem(key);
  },
  
  setItem(key: string, value: string): void {
    safeSetItem(key, value);
  },
  
  removeItem(key: string): void {
    safeRemoveItem(key);
  },
  
  clear(): void {
    try {
      if (storageAvailable) {
        localStorage.clear();
      }
      memoryStorage.clear();
    } catch {
      memoryStorage.clear();
    }
  },
};

/**
 * Parse JSON from safe storage with fallback
 */
export const safeParseStorage = <T>(key: string, fallback: T): T => {
  try {
    const saved = safeGetItem(key);
    if (!saved) return fallback;
    return JSON.parse(saved) as T;
  } catch (error) {
    console.warn(`[safeStorage] Failed to parse key "${key}", using fallback`);
    safeRemoveItem(key); // Clear corrupted data
    return fallback;
  }
};

/**
 * Stringify and save to safe storage
 */
export const safeSaveStorage = (key: string, value: unknown): void => {
  try {
    safeSetItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`[safeStorage] Failed to save key "${key}":`, error);
  }
};

export default safeStorage;
