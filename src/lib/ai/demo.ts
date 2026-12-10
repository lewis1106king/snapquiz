import { demoBanks, type SampleId } from "@/data/demo/quizzes";
import { QuizSchema, type Question, type QuestionType, type Quiz } from "@/lib/ai/schema";

export function pickSampleId(seed: number): SampleId {
  return seed % 2 === 0 ? "math" : "science";
}

export function selectDemoQuiz(input: {
  sampleId?: SampleId;
  count: 5 | 10;
  types: QuestionType[];
  seed?: number;
}): Quiz {
  const sampleId = input.sampleId ?? pickSampleId(input.seed ?? 0);
  const bank = demoBanks[sampleId];
  const requested = input.types.length > 0 ? input.types : (["multiple_choice"] as const);
  const buckets = new Map<QuestionType, Question[]>();
  for (const type of requested) {
    if (buckets.has(type)) continue;
    buckets.set(
      type,
      bank.questions.filter((question) => question.type === type),
    );
  }

  const picked: Question[] = [];
  const lists = [...buckets.values()].map((list) => [...list]);
  while (picked.length < input.count && lists.some((list) => list.length > 0)) {
    for (const list of lists) {
      if (picked.length >= input.count) break;
      const next = list.shift();
      if (next) picked.push(next);
    }
  }

  return QuizSchema.parse({
    readable: true,
    title: bank.title,
    subject: bank.subject,
    questions: picked,
  });
}
