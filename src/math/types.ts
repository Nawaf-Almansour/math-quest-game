export type MathOperation = "addition" | "subtraction" | "multiplication";

export interface MathQuestion {
  id: string;
  operation: MathOperation;
  operandA: number;
  operandB: number;
  answer: number;
  choices: number[];
  difficulty: number;
}
