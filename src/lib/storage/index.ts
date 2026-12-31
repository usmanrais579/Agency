/**
 * Local-First Storage Module Index
 * Central access point for all business data repositories, storage adapters,
 * and browser persistence mechanisms.
 */

export * from './keys';
export * from './localStorageAdapter';
export * from './indexedDBAdapter';
export * from './repositories';

import { STORAGE_KEYS, CURRENT_STORAGE_VERSION } from './keys';
import { LocalStorageAdapter } from './localStorageAdapter';

/**
 * Validates local storage readiness and performs non-destructive schema checks
 */
export function initializeStorage(): { status: 'ready' | 'error'; version: string } {
  try {
    const existingVersion = LocalStorageAdapter.getItem<string | null>(STORAGE_KEYS.STORAGE_VERSION, null);
    if (!existingVersion) {
      LocalStorageAdapter.setItem(STORAGE_KEYS.STORAGE_VERSION, CURRENT_STORAGE_VERSION);
    }
    return { status: 'ready', version: CURRENT_STORAGE_VERSION };
  } catch (error) {
    console.error('[Storage] Failed to initialize storage:', error);
    return { status: 'error', version: CURRENT_STORAGE_VERSION };
  }
}
