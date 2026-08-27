import { describe, it, expect } from "vitest";
import { DEFAULT_PLAYER_TUNING, mergePlayerTuning } from "../game/config/PlayerTuning.ts";

describe("DEFAULT_PLAYER_TUNING", () => {
  it("has sensible positive movement values", () => {
    expect(DEFAULT_PLAYER_TUNING.moveSpeed).toBeGreaterThan(0);
    expect(DEFAULT_PLAYER_TUNING.acceleration).toBeGreaterThan(0);
    expect(DEFAULT_PLAYER_TUNING.sprintSpeed).toBeGreaterThan(DEFAULT_PLAYER_TUNING.moveSpeed);
  });

  it("jump velocity is upward (negative)", () => {
    expect(DEFAULT_PLAYER_TUNING.jumpVelocity).toBeLessThan(0);
    expect(DEFAULT_PLAYER_TUNING.airJumpVelocity).toBeLessThan(0);
  });

  it("air acceleration is lower than ground acceleration", () => {
    expect(DEFAULT_PLAYER_TUNING.airAcceleration).toBeLessThan(DEFAULT_PLAYER_TUNING.acceleration);
  });

  it("fall gravity is stronger than apex gravity", () => {
    expect(DEFAULT_PLAYER_TUNING.fallGravityScale).toBeGreaterThan(DEFAULT_PLAYER_TUNING.apexGravityScale);
  });

  it("wall jump/slide are off by default", () => {
    expect(DEFAULT_PLAYER_TUNING.wallJumpEnabled).toBe(false);
    expect(DEFAULT_PLAYER_TUNING.wallSlideEnabled).toBe(false);
  });

  it("dash is enabled by default", () => {
    expect(DEFAULT_PLAYER_TUNING.dashEnabled).toBe(true);
  });
});

describe("mergePlayerTuning", () => {
  it("returns defaults when given an empty override", () => {
    expect(mergePlayerTuning({})).toEqual(DEFAULT_PLAYER_TUNING);
  });

  it("overrides only the supplied fields", () => {
    const merged = mergePlayerTuning({ maxAirJumps: 3, dashEnabled: false });
    expect(merged.maxAirJumps).toBe(3);
    expect(merged.dashEnabled).toBe(false);
    // Untouched fields keep defaults.
    expect(merged.moveSpeed).toBe(DEFAULT_PLAYER_TUNING.moveSpeed);
    expect(merged.jumpVelocity).toBe(DEFAULT_PLAYER_TUNING.jumpVelocity);
  });

  it("does not mutate the defaults", () => {
    const original = { ...DEFAULT_PLAYER_TUNING };
    mergePlayerTuning({ moveSpeed: 999 });
    expect(DEFAULT_PLAYER_TUNING.moveSpeed).toBe(original.moveSpeed);
  });
});
