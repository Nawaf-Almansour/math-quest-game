import type { LevelData } from "../levels/LevelData.ts";

export interface ValidationIssue {
  level: LevelErrorLevel;
  message: string;
  field?: string;
}

export type LevelErrorLevel = "error" | "warning";

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
}

/**
 * Validates a `LevelData` object for common authoring mistakes.
 *
 * Checks:
 *  - Required metadata fields present.
 *  - Finish point within level bounds.
 *  - Spawn point within level bounds.
 *  - Checkpoints within level bounds and ordered left-to-right.
 *  - Platforms within level bounds.
 *  - Enemies within level bounds.
 *  - Hazards within level bounds.
 *  - Ground gap (if present) within level bounds and doesn't swallow the finish.
 *  - Camera zones don't conflict.
 *  - Boss arena within bounds.
 *  - Math challenge has an answer path (gapAnswerChallenge present when groundGap exists).
 */
export function validateLevel(data: LevelData): ValidationResult {
  const issues: ValidationIssue[] = [];

  // --- Required metadata --------------------------------------------------
  if (!data.levelId) issues.push({ level: "error", message: "Missing levelId", field: "levelId" });
  if (!data.world) issues.push({ level: "error", message: "Missing world", field: "world" });
  if (!data.mathSkill) issues.push({ level: "error", message: "Missing mathSkill", field: "mathSkill" });
  if (data.maxTotal <= 0) issues.push({ level: "error", message: "maxTotal must be > 0", field: "maxTotal" });
  if (data.difficulty < 1) issues.push({ level: "warning", message: "difficulty should be >= 1", field: "difficulty" });

  // --- Layout bounds ------------------------------------------------------
  if (data.levelWidth <= 0) issues.push({ level: "error", message: "levelWidth must be > 0", field: "levelWidth" });
  if (data.levelHeight <= 0) issues.push({ level: "error", message: "levelHeight must be > 0", field: "levelHeight" });
  if (data.groundY < 0 || data.groundY > data.levelHeight) {
    issues.push({ level: "error", message: "groundY out of bounds", field: "groundY" });
  }

  // --- Finish -------------------------------------------------------------
  if (!data.finish) {
    issues.push({ level: "error", message: "Missing finish point", field: "finish" });
  } else {
    if (data.finish.x < 0 || data.finish.x > data.levelWidth) {
      issues.push({ level: "error", message: "finish.x out of bounds", field: "finish.x" });
    }
    if (data.finish.y < 0 || data.finish.y > data.levelHeight) {
      issues.push({ level: "error", message: "finish.y out of bounds", field: "finish.y" });
    }
  }

  // --- Spawn --------------------------------------------------------------
  const spawn = data.spawn ?? { x: 80, y: data.groundY - 48 };
  if (spawn.x < 0 || spawn.x > data.levelWidth) {
    issues.push({ level: "error", message: "spawn.x out of bounds", field: "spawn.x" });
  }
  if (spawn.y < 0 || spawn.y > data.levelHeight) {
    issues.push({ level: "error", message: "spawn.y out of bounds", field: "spawn.y" });
  }
  // Spawn should not be at or past the finish.
  if (data.finish && spawn.x >= data.finish.x) {
    issues.push({ level: "warning", message: "spawn is at or past the finish — level may be trivial", field: "spawn" });
  }

  // --- Ground gaps --------------------------------------------------------
  const gaps: { startX: number; endX: number }[] = [];
  if (data.groundGap) gaps.push(data.groundGap);
  if (data.groundGaps) gaps.push(...data.groundGaps);

  for (let i = 0; i < gaps.length; i++) {
    const g = gaps[i];
    if (g.startX < 0 || g.endX > data.levelWidth) {
      issues.push({ level: "error", message: `ground gap ${i} out of bounds`, field: `groundGap[${i}]` });
    }
    if (g.startX >= g.endX) {
      issues.push({ level: "error", message: `ground gap ${i} has startX >= endX`, field: `groundGap[${i}]` });
    }
    // Gap shouldn't swallow the finish.
    if (data.finish && data.finish.x >= g.startX && data.finish.x <= g.endX) {
      issues.push({ level: "warning", message: `ground gap ${i} overlaps the finish — ensure a bridge exists`, field: `groundGap[${i}]` });
    }
  }

  // If there's a ground gap, there should be a math challenge to bridge it.
  if (gaps.length > 0 && !data.gapAnswerChallenge && !data.mathDoors) {
    issues.push({ level: "warning", message: "ground gap exists but no gapAnswerChallenge or mathDoors — player may be stuck", field: "gapAnswerChallenge" });
  }

  // --- Platforms ----------------------------------------------------------
  for (let i = 0; i < data.platforms.length; i++) {
    const p = data.platforms[i];
    if (p.x < 0 || p.x + p.tiles * 64 > data.levelWidth) {
      issues.push({ level: "warning", message: `platform ${i} extends past level width`, field: `platforms[${i}]` });
    }
    if (p.y < 0 || p.y > data.levelHeight) {
      issues.push({ level: "warning", message: `platform ${i} y out of bounds`, field: `platforms[${i}]` });
    }
    if (p.tiles < 1) {
      issues.push({ level: "error", message: `platform ${i} has tiles < 1`, field: `platforms[${i}]` });
    }
    if (p.type === "moving" && !p.moving) {
      issues.push({ level: "error", message: `platform ${i} type=moving but no moving config`, field: `platforms[${i}]` });
    }
    if (p.type === "falling" && p.falling && p.falling.teeterDelayMs !== undefined && p.falling.teeterDelayMs < 0) {
      issues.push({ level: "warning", message: `platform ${i} falling teeterDelayMs is negative`, field: `platforms[${i}]` });
    }
  }

  // --- Checkpoints --------------------------------------------------------
  if (data.checkpoints) {
    let prevX = -Infinity;
    for (let i = 0; i < data.checkpoints.length; i++) {
      const cp = data.checkpoints[i];
      if (cp.x < 0 || cp.x > data.levelWidth) {
        issues.push({ level: "warning", message: `checkpoint ${i} x out of bounds`, field: `checkpoints[${i}]` });
      }
      if (cp.x <= prevX) {
        issues.push({ level: "warning", message: `checkpoint ${i} not ordered left-to-right`, field: `checkpoints[${i}]` });
      }
      prevX = cp.x;
    }
  }

  // --- Enemies ------------------------------------------------------------
  if (data.enemies) {
    for (let i = 0; i < data.enemies.length; i++) {
      const e = data.enemies[i];
      if (e.x < 0 || e.x > data.levelWidth) {
        issues.push({ level: "warning", message: `enemy ${i} x out of bounds`, field: `enemies[${i}]` });
      }
    }
  }

  // --- Hazards ------------------------------------------------------------
  if (data.hazards) {
    for (let i = 0; i < data.hazards.length; i++) {
      const h = data.hazards[i];
      if (h.x < 0 || h.x + h.width > data.levelWidth) {
        issues.push({ level: "warning", message: `hazard ${i} extends past level width`, field: `hazards[${i}]` });
      }
      if (h.width <= 0 || h.height <= 0) {
        issues.push({ level: "error", message: `hazard ${i} has non-positive dimensions`, field: `hazards[${i}]` });
      }
    }
  }

  // --- Camera zones -------------------------------------------------------
  if (data.cameraZones) {
    for (let i = 0; i < data.cameraZones.length; i++) {
      const z = data.cameraZones[i];
      // Check for overlapping triggers.
      for (let j = i + 1; j < data.cameraZones.length; j++) {
        const z2 = data.cameraZones[j];
        if (rectsOverlap(z.trigger, z2.trigger)) {
          issues.push({ level: "warning", message: `camera zones ${i} and ${j} have overlapping triggers`, field: `cameraZones[${i}]` });
        }
      }
    }
  }

  // --- Boss ---------------------------------------------------------------
  if (data.boss) {
    const a = data.boss.arena;
    if (a.x < 0 || a.x + a.width > data.levelWidth || a.y < 0 || a.y + a.height > data.levelHeight) {
      issues.push({ level: "error", message: "boss arena out of level bounds", field: "boss.arena" });
    }
    if (!data.boss.mathSkill) {
      issues.push({ level: "error", message: "boss missing mathSkill", field: "boss.mathSkill" });
    }
  }

  const valid = !issues.some((i) => i.level === "error");
  return { valid, issues };
}

function rectsOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}
