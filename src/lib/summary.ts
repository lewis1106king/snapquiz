import type { AnswerRecord, Question, QuestionType } from "@/lib/ai/schema";

export function summarizeAttempt(input: {
  questions: Question[];
  records: AnswerRecord[];
  startedAt: number;
  finishedAt: number | null;
  now: number;
}): {
  correct: number;
  total: number;
  elapsedMs: number;
  byType: Array<{ type: QuestionType; correct: number; total: number }>;
} {
  const order: QuestionType[] = ["multiple_choice", "ox", "fill_blank"];
  const byType = order
    .map((type) => {
      const ids = new Set(
        input.questions.filter((question) => question.type === type).map((question) => question.id),
      );
      const relevant = input.records.filter((record) => ids.has(record.questionId));
      return {
        type,
        correct: relevant.filter((record) => record.correct).length,
        total: relevant.length,
      };
    })
    .filter((item) => item.total > 0);

  return {
    correct: input.records.filter((record) => record.correct).length,
    total: input.records.length,
    elapsedMs: Math.max(0, (input.finishedAt ?? input.now) - input.startedAt),
    byType,
  };
}
