import { Injectable } from "@angular/core";
import { ReplaySubject } from "rxjs";

export interface StorageChange {
  key: string;
  value: string;
  storageArea: "localStorage" | "sessionStorage";
}

export interface StorageGetItem {
  key: string;
  storageArea: "localStorage" | "sessionStorage";
}

@Injectable({ providedIn: "root" })
export class StorageService {
  public storageChange$: ReplaySubject<StorageChange> = new ReplaySubject();

  constructor() {}

  public setStorageItem(change: StorageChange): void {
    const storage = window[change.storageArea];
    try {
      storage.setItem(change.key, change.value);
    } catch {
      this.pruneOversizedCache(storage, change.key);
      try {
        storage.setItem(change.key, change.value);
      } catch {
        // Ignore remaining storage quota errors so auth navigation never aborts
      }
    }
    this.storageChange$.next(change);
  }

  private pruneOversizedCache(storage: Storage, protectedKey: string): void {
    const protectedKeys = new Set(['accessToken', 'hospitalAccessToken', 'refreshToken', 'userRole', 'isLoggedIn', protectedKey]);
    const cachePrefixes = ['doctor_profile_', 'hospital_profile_', 'pending_doctor_registrations'];
    const keysToRemove: string[] = [];

    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (!k || protectedKeys.has(k)) continue;
      const val = storage.getItem(k) || '';
      if (cachePrefixes.some(prefix => k.startsWith(prefix)) || val.length > 16384) {
        keysToRemove.push(k);
      }
    }

    keysToRemove.forEach(k => {
      try {
        storage.removeItem(k);
      } catch {}
    });
  }

  public getStorageItem(getItem: StorageGetItem): void  {
    return window[getItem.storageArea].getItem(getItem.key) as any;      
  }
}
