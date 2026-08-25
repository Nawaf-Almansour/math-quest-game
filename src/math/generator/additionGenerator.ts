import type { MathQuestion } from "../types.ts";
import { createRng, randomInt } from "./random.ts";

export interface AdditionOptions {
  /** Maximum total the sum may reach (e.g. 5, 10, 20). */
  maxTotal: number;
  /** Number of answer choices to generate, including the correct one. */
  choiceCount?: number;
  difficulty?: number;
  seed?: number;
}

let questionCounter = 0;

/**
 * Generates an addition question where operandA + operandB <= maxTotal,
 * with a set of unique, plausible incorrect answer choices.
 */
export function generateAdditionQuestion(options: AdditionOptions): MathQuestion {
  const { maxTotal, choiceCount = 3, difficulty = 1 } = options;
  const rng = options.seed !== undefined ? createRng(options.seed + questionCounter) : Math.random;

  const operandA = randomInt(rng, 0, maxTotal);
  const operandB = randomInt(rng, 0, maxTotal - operandA);
  const answer = operandA + operandB;

  const choices = new Set<number>([answer]);
  let guardCount = 0;
  while (choices.size < choiceCount && guardCount < 100) {
    guardCount++;
    const spread = Math.max(2, Math.floor(maxTotal * 0.3));
    const candidate = answer + randomInt(rng, -spread, spread);
    if (candidate >= 0 && candidate <= maxTotal) {
      choices.add(candidate);
    }
  }
  // Fallback in case we couldn't find enough unique nearby distractors.
  let fallback = 0;
  while (choices.size < choiceCount && fallback <= maxTotal) {
    choices.add(fallback);
    fallback++;
  }

  questionCounter++;

  return {
    id: `addition-${Date.now()}-${questionCounter}`,
    operation: "addition",
    operandA,
    operandB,
    answer,
    choices: shuffle(Array.from(choices).slice(0, choiceCount), rng),
    difficulty,
  };
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
