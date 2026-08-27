import { describe, it, expect } from "vitest";
import { validateLevel } from "../game/levels/LevelValidator.ts";
import type { LevelData } from "../game/levels/LevelData.ts";

function makeValidLevel(): LevelData {
  return {
    levelId: "test-01",
    world: "addition",
    difficulty: 1,
    mathSkill: "addition_to_10",
    maxTotal: 10,
    levelWidth: 1700,
    levelHeight: 480,
    groundY: 448,
    platforms: [
      { x: 300, y: 340, tiles: 3 },
      { x: 600, y: 260, tiles: 2 },
    ],
    groundGap: { startX: 1280, endX: 1504 },
    gapAnswerChallenge: { x: 880, y: 376 },
    finish: { x: 1600, y: 384 },
  };
}

describe("validateLevel", () => {
  it("passes a valid level with no issues", () => {
    const result = validateLevel(makeValidLevel());
    expect(result.valid).toBe(true);
    expect(result.issues.filter((i) => i.level === "error")).toHaveLength(0);
  });

  it("fails when levelId is missing", () => {
    const data = makeValidLevel();
    data.levelId = "";
    const result = validateLevel(data);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.message.includes("levelId"))).toBe(true);
  });

  it("fails when finish is out of bounds", () => {
    const data = makeValidLevel();
    data.finish = { x: 9999, y: 384 };
    const result = validateLevel(data);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.message.includes("finish.x"))).toBe(true);
  });

  it("fails when groundY is out of bounds", () => {
    const data = makeValidLevel();
    data.groundY = 9999;
    const result = validateLevel(data);
    expect(result.valid).toBe(false);
  });

  it("warns when spawn is at or past finish", () => {
    const data = makeValidLevel();
    data.spawn = { x: 1650, y: 400 };
    const result = validateLevel(data);
    expect(result.issues.some((i) => i.level === "warning" && i.message.includes("spawn"))).toBe(true);
  });

  it("warns when ground gap overlaps finish", () => {
    const data = makeValidLevel();
    data.groundGap = { startX: 1500, endX: 1700 };
    const result = validateLevel(data);
    expect(result.issues.some((i) => i.message.includes("overlaps the finish"))).toBe(true);
  });

  it("warns when ground gap exists but no math challenge", () => {
    const data = makeValidLevel();
    data.gapAnswerChallenge = undefined;
    const result = validateLevel(data);
    expect(result.issues.some((i) => i.message.includes("no gapAnswerChallenge"))).toBe(true);
  });

  it("fails when platform has tiles < 1", () => {
    const data = makeValidLevel();
    data.platforms = [{ x: 300, y: 340, tiles: 0 }];
    const result = validateLevel(data);
    expect(result.valid).toBe(false);
  });

  it("fails when moving platform has no moving config", () => {
    const data = makeValidLevel();
    data.platforms = [{ x: 300, y: 340, tiles: 2, type: "moving" }];
    const result = validateLevel(data);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.message.includes("moving"))).toBe(true);
  });

  it("passes when moving platform has config", () => {
    const data = makeValidLevel();
    data.platforms = [{ x: 300, y: 340, tiles: 2, type: "moving", moving: { axis: "horizontal", distance: 200, durationMs: 2000 } }];
    const result = validateLevel(data);
    expect(result.issues.some((i) => i.level === "error" && i.message.includes("moving"))).toBe(false);
  });

  it("warns when checkpoints are not ordered", () => {
    const data = makeValidLevel();
    data.checkpoints = [{ x: 800, y: 400 }, { x: 500, y: 400 }];
    const result = validateLevel(data);
    expect(result.issues.some((i) => i.message.includes("not ordered"))).toBe(true);
  });

  it("fails when boss arena is out of bounds", () => {
    const data = makeValidLevel();
    data.boss = { type: "sand_golem", x: 1000, y: 400, arena: { x: -100, y: 0, width: 500, height: 400 }, mathSkill: "addition_to_10", maxTotal: 10 };
    const result = validateLevel(data);
    expect(result.valid).toBe(false);
  });

  it("fails when boss has no mathSkill", () => {
    const data = makeValidLevel();
    data.boss = { type: "sand_golem", x: 1000, y: 400, arena: { x: 900, y: 0, width: 500, height: 400 }, mathSkill: "", maxTotal: 10 };
    const result = validateLevel(data);
    expect(result.valid).toBe(false);
  });

  it("warns when camera zones overlap", () => {
    const data = makeValidLevel();
    data.cameraZones = [
      { trigger: { x: 100, y: 100, width: 200, height: 200 } },
      { trigger: { x: 150, y: 150, width: 200, height: 200 } },
    ];
    const result = validateLevel(data);
    expect(result.issues.some((i) => i.message.includes("overlapping triggers"))).toBe(true);
  });

  it("fails when hazard has non-positive dimensions", () => {
    const data = makeValidLevel();
    data.hazards = [{ type: "spikes", x: 500, y: 400, width: 0, height: 20 }];
    const result = validateLevel(data);
    expect(result.valid).toBe(false);
  });
});
