export interface PlatformSpec {
  x: number;
  y: number;
  tiles: number;
}

export interface LevelData {
  levelId: string;
  world: string;
  difficulty: number;
  mathSkill: string;
  maxTotal: number;
  levelWidth: number;
  levelHeight: number;
  groundY: number;
  /** Horizontal range with no ground tiles, forcing the player to cross it. */
  groundGap: { startX: number; endX: number };
  platforms: PlatformSpec[];
  gapAnswerChallenge: { x: number; y: number };
  finish: { x: number; y: number };
}
