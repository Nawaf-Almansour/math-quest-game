import type { SaveService } from "./SaveService.ts";
import type { Profile } from "./types.ts";
import { createDefaultProfile } from "./types.ts";

const STORAGE_KEY = "mathquest:profile:v1";

/**
 * A `SaveService` backed by `window.localStorage`. Suitable for Phase 1.
 * Tolerates corrupted data by falling back to a fresh profile.
 */
export class LocalStorageSaveService implements SaveService {
  private storage: Storage | null;

  constructor() {
    this.storage = this.getStorage();
  }

  private getStorage(): Storage | null {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        return window.localStorage;
      }
    } catch {
      // localStorage may be unavailable (private mode, sandboxed iframe).
    }
    return null;
  }

  load(): Profile | null {
    if (!this.storage) return null;
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Profile;
      // Basic shape validation.
      if (!parsed.id || !parsed.settings || !parsed.stats) {
        return null;
      }
      return parsed;
    } catch {
      // Corrupted JSON — treat as no profile.
      return null;
    }
  }

  save(profile: Profile): void {
    if (!this.storage) return;
    profile.updatedAt = Date.now();
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Quota exceeded or storage disabled — silently ignore.
    }
  }

  clear(): void {
    if (!this.storage) return;
    try {
      this.storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore.
    }
  }

  hasProfile(): boolean {
    if (!this.storage) return false;
    try {
      return this.storage.getItem(STORAGE_KEY) !== null;
    } catch {
      return false;
    }
  }

  /** Load an existing profile or create a fresh default. */
  loadOrCreate(): Profile {
    return this.load() ?? createDefaultProfile();
  }
}
