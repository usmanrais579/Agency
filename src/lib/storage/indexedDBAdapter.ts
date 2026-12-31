/**
 * IndexedDB Adapter for Binary Media / File Storage
 * Separates heavy binary files from localStorage to prevent quota exhaustion
 * and ensure uploaded files survive page refresh without requiring cloud storage.
 */

const DB_NAME = 'agencypro_media_db';
const STORE_NAME = 'media_files';
const DB_VERSION = 1;

export class IndexedDBAdapter {
  private static dbPromise: Promise<IDBDatabase> | null = null;

  private static isSupported(): boolean {
    return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
  }

  private static getDB(): Promise<IDBDatabase> {
    if (!this.isSupported()) {
      return Promise.reject(new Error('IndexedDB is not supported in this environment'));
    }

    if (!this.dbPromise) {
      this.dbPromise = new Promise((resolve, reject) => {
        try {
          const request = window.indexedDB.open(DB_NAME, DB_VERSION);

          request.onupgradeneeded = (event) => {
            const db = (event.target as IDBOpenDBRequest).result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
              db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
          };

          request.onsuccess = (event) => {
            resolve((event.target as IDBOpenDBRequest).result);
          };

          request.onerror = (event) => {
            reject((event.target as IDBOpenDBRequest).error);
          };
        } catch (e) {
          reject(e);
        }
      });
    }

    return this.dbPromise;
  }

  /**
   * Saves a binary file/blob to IndexedDB
   */
  static async saveFile(id: string, file: Blob | File): Promise<string> {
    if (!this.isSupported()) {
      return URL.createObjectURL(file);
    }

    try {
      const db = await this.getDB();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);

        const record = {
          id,
          blob: file,
          name: (file as File).name || 'file',
          type: file.type,
          size: file.size,
          updatedAt: new Date().toISOString(),
        };

        const request = store.put(record);

        request.onsuccess = () => {
          const url = URL.createObjectURL(file);
          resolve(url);
        };

        request.onerror = () => {
          reject(request.error);
        };
      });
    } catch (error) {
      console.warn('[IndexedDB] Falling back to memory object URL:', error);
      return URL.createObjectURL(file);
    }
  }

  /**
   * Retrieves a file blob from IndexedDB and returns a valid object URL
   */
  static async getFileUrl(id: string): Promise<string | null> {
    if (!this.isSupported()) return null;

    try {
      const db = await this.getDB();
      return new Promise((resolve) => {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(id);

        request.onsuccess = () => {
          if (request.result && request.result.blob) {
            const url = URL.createObjectURL(request.result.blob);
            resolve(url);
          } else {
            resolve(null);
          }
        };

        request.onerror = () => {
          resolve(null);
        };
      });
    } catch (e) {
      return null;
    }
  }

  /**
   * Deletes a file from IndexedDB
   */
  static async deleteFile(id: string): Promise<boolean> {
    if (!this.isSupported()) return true;

    try {
      const db = await this.getDB();
      return new Promise((resolve) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.delete(id);

        request.onsuccess = () => resolve(true);
        request.onerror = () => resolve(false);
      });
    } catch {
      return false;
    }
  }
}
