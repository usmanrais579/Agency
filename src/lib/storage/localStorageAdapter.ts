/**
 * Local Storage Safe Adapter
 * Provides robust JSON serialization, corrupted data recovery, quota guards,
 * and seamless in-memory fallback for non-browser/test environments.
 */

export class LocalStorageAdapter {
  private static memoryStore = new Map<string, string>();

  private static isAvailable(): boolean {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return false;
      }
      const testKey = '__agencypro_test__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Retrieves and parses data from local storage with graceful recovery from corrupted data
   */
  static getItem<T>(key: string, defaultValue: T): T {
    try {
      let raw: string | null = null;
      if (this.isAvailable()) {
        raw = window.localStorage.getItem(key);
      } else {
        raw = this.memoryStore.has(key) ? (this.memoryStore.get(key) || null) : null;
      }

      if (raw === null || raw === undefined) {
        return defaultValue;
      }

      // Safe JSON parsing
      const parsed = JSON.parse(raw);
      
      // Basic sanity check: if defaultValue is an array, ensure parsed is an array
      if (Array.isArray(defaultValue) && !Array.isArray(parsed)) {
        console.warn(`[Storage] Corrupted data for key "${key}": expected array, got ${typeof parsed}. Resetting to default.`);
        return defaultValue;
      }

      return parsed as T;
    } catch (error) {
      console.warn(`[Storage] Failed to parse JSON for key "${key}". Gracefully recovering with default value.`, error);
      return defaultValue;
    }
  }

  /**
   * Serializes and writes data to local storage with quota error handling
   */
  static setItem<T>(key: string, value: T): boolean {
    try {
      const serialized = JSON.stringify(value);
      if (this.isAvailable()) {
        window.localStorage.setItem(key, serialized);
      } else {
        this.memoryStore.set(key, serialized);
      }
      return true;
    } catch (error: any) {
      if (error?.name === 'QuotaExceededError' || error?.code === 22) {
        console.error(`[Storage] Local storage quota exceeded while saving key "${key}".`);
      } else {
        console.error(`[Storage] Error saving key "${key}" to local storage:`, error);
      }
      return false;
    }
  }

  /**
   * Removes a key from storage
   */
  static removeItem(key: string): void {
    try {
      if (this.isAvailable()) {
        window.localStorage.removeItem(key);
      } else {
        this.memoryStore.delete(key);
      }
    } catch (error) {
      console.error(`[Storage] Error removing key "${key}":`, error);
    }
  }

  /**
   * Clears all agencypro-related keys
   */
  static clearAgencyData(): void {
    try {
      if (this.isAvailable()) {
        const keysToRemove: string[] = [];
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i);
          if (k && k.startsWith('agencypro_')) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach(k => window.localStorage.removeItem(k));
      } else {
        for (const k of Array.from(this.memoryStore.keys())) {
          if (k.startsWith('agencypro_')) {
            this.memoryStore.delete(k);
          }
        }
      }
    } catch (error) {
      console.error('[Storage] Error clearing agency data:', error);
    }
  }
}
