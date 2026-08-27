import type { Profile } from "./types.ts";

/**
 * Storage-agnostic save service interface. Implementations can use
 * localStorage (Phase 1), IndexedDB (Phase 2), or a cloud backend
 * (Phase 3) without changing calling code.
 */
export interface SaveService {
  /** Load the saved profile, or null if none exists. */
  load(): Profile | null;

  /** Save the given profile. */
  save(profile: Profile): void;

  /** Delete the saved profile. */
  clear(): void;

  /** Whether a saved profile exists. */
  hasProfile(): boolean;
}
