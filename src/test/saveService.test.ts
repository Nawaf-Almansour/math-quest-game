import { describe, it, expect, beforeEach } from "vitest";
import { LocalStorageSaveService } from "../save/LocalStorageSaveService.ts";
import { createDefaultProfile, type Profile } from "../save/types.ts";

// Minimal localStorage mock for Node environment.
class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length(): number {
    return this.data.size;
  }
  clear(): void {
    this.data.clear();
  }
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

describe("LocalStorageSaveService", () => {
  let storage: MemoryStorage;
  let service: LocalStorageSaveService;

  beforeEach(() => {
    storage = new MemoryStorage();
    // Inject the mock into the service by overriding the private field.
    service = new LocalStorageSaveService();
    // Access the private storage field for testing.
    (service as unknown as { storage: Storage }).storage = storage;
  });

  it("starts with no profile", () => {
    expect(service.hasProfile()).toBe(false);
    expect(service.load()).toBe(null);
  });

  it("saves and loads a profile round-trip", () => {
    const profile = createDefaultProfile("test-player");
    service.save(profile);
    expect(service.hasProfile()).toBe(true);
    const loaded = service.load();
    expect(loaded).not.toBe(null);
    expect(loaded!.id).toBe("test-player");
    expect(loaded!.settings.muted).toBe(false);
  });

  it("loadOrCreate returns existing profile when present", () => {
    const profile = createDefaultProfile("existing");
    profile.stats.totalSessions = 5;
    service.save(profile);
    const loaded = service.loadOrCreate();
    expect(loaded.stats.totalSessions).toBe(5);
  });

  it("loadOrCreate creates a default when no profile exists", () => {
    const loaded = service.loadOrCreate();
    expect(loaded.id).toBe("player-1");
    expect(loaded.stats.totalSessions).toBe(0);
  });

  it("clear removes the profile", () => {
    service.save(createDefaultProfile());
    expect(service.hasProfile()).toBe(true);
    service.clear();
    expect(service.hasProfile()).toBe(false);
    expect(service.load()).toBe(null);
  });

  it("handles corrupted JSON gracefully", () => {
    storage.setItem("mathquest:profile:v1", "{not valid json}");
    expect(service.load()).toBe(null);
  });

  it("rejects profiles with missing required fields", () => {
    storage.setItem("mathquest:profile:v1", JSON.stringify({ id: "x" }));
    expect(service.load()).toBe(null);
  });

  it("preserves settings modifications through save/load", () => {
    const profile: Profile = createDefaultProfile();
    profile.settings.muted = true;
    profile.settings.reducedMotion = true;
    profile.settings.language = "ar";
    service.save(profile);
    const loaded = service.load();
    expect(loaded!.settings.muted).toBe(true);
    expect(loaded!.settings.reducedMotion).toBe(true);
    expect(loaded!.settings.language).toBe("ar");
  });

  it("updates updatedAt on save", () => {
    const profile = createDefaultProfile();
    const originalUpdatedAt = profile.updatedAt;
    service.save(profile);
    const loaded = service.load();
    expect(loaded!.updatedAt).toBeGreaterThanOrEqual(originalUpdatedAt);
  });
});
