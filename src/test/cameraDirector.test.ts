import { describe, it, expect } from "vitest";
import {
  computeLookAheadX,
  computeVerticalOffset,
  computeDeadZoneExcess,
  DEFAULT_CAMERA_SETTINGS,
  type CameraDirectorSettings,
} from "../game/systems/cameraMath.ts";

const settings: CameraDirectorSettings = { ...DEFAULT_CAMERA_SETTINGS };

describe("computeLookAheadX", () => {
  it("returns 0 when velocity is 0", () => {
    expect(computeLookAheadX(0, 250, settings, false)).toBe(0);
  });

  it("returns positive offset when moving right at max speed", () => {
    const result = computeLookAheadX(250, 250, settings, false);
    expect(result).toBeCloseTo(settings.lookAheadX, 1);
  });

  it("returns negative offset when moving left at max speed", () => {
    const result = computeLookAheadX(-250, 250, settings, false);
    expect(result).toBeCloseTo(-settings.lookAheadX, 1);
  });

  it("applies dash multiplier when dashing", () => {
    const normal = computeLookAheadX(250, 250, settings, false);
    const dashing = computeLookAheadX(250, 250, settings, true);
    expect(Math.abs(dashing)).toBeGreaterThan(Math.abs(normal));
    expect(dashing / normal).toBeCloseTo(settings.dashLookAheadMultiplier, 2);
  });

  it("clamps velocity beyond max speed", () => {
    const atMax = computeLookAheadX(250, 250, settings, false);
    const beyond = computeLookAheadX(9999, 250, settings, false);
    expect(beyond).toBeCloseTo(atMax, 1);
  });

  it("returns 0 when maxSpeed is 0 (avoids NaN)", () => {
    expect(computeLookAheadX(100, 0, settings, false)).toBe(0);
  });
});

describe("computeVerticalOffset", () => {
  it("returns resting fall bias when velocity is near zero", () => {
    expect(computeVerticalOffset(0, settings)).toBe(settings.fallBias);
  });

  it("returns fast-fall bias when falling above threshold", () => {
    const result = computeVerticalOffset(500, settings);
    expect(result).toBe(settings.fallBias + settings.fastFallBias);
  });

  it("returns upward offset when rising", () => {
    const result = computeVerticalOffset(-100, settings);
    expect(result).toBe(settings.fallBias - settings.upwardLookOffset);
  });
});

describe("computeDeadZoneExcess", () => {
  it("returns 0 when player is within the dead zone", () => {
    expect(computeDeadZoneExcess(100, 100, settings)).toBe(0);
    expect(computeDeadZoneExcess(100 + settings.verticalDeadZone, 100, settings)).toBe(0);
    expect(computeDeadZoneExcess(100 - settings.verticalDeadZone, 100, settings)).toBe(0);
  });

  it("returns positive excess when player is below the dead zone", () => {
    const delta = 200;
    const result = computeDeadZoneExcess(100 + delta, 100, settings);
    expect(result).toBe(delta - settings.verticalDeadZone);
  });

  it("returns negative excess when player is above the dead zone", () => {
    const delta = 200;
    const result = computeDeadZoneExcess(100 - delta, 100, settings);
    expect(result).toBe(-(delta - settings.verticalDeadZone));
  });
});
