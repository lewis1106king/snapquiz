import {
  AnswerRecordSchema,
  QuestionSchema,
  type AnswerRecord,
  type Question,
} from "@/lib/ai/schema";
import { z } from "zod";

export const HISTORY_KEY = "snapquiz.history.v1";
export const SESSION_KEY = "snapquiz.session.v1";
const HISTORY_LIMIT = 8;

export const StoredAttemptSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  subject: z.string().optional(),
  createdAt: z.number(),
  elapsedMs: z.number().min(0),
  questions: z.array(QuestionSchema),
  records: z.array(AnswerRecordSchema),
});

export type StoredAttempt = z.infer<typeof StoredAttemptSchema>;

type KeyValueStore = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
};

export function readHistory(store: KeyValueStore): StoredAttempt[] {
  const raw = store.getItem(HISTORY_KEY);
  if (!raw) return [];
  try {
    const parsed = z.array(StoredAttemptSchema).safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export function writeHistory(store: KeyValueStore, item: StoredAttempt): StoredAttempt[] {
  const checked = StoredAttemptSchema.parse(item);
  const next = [checked, ...readHistory(store).filter((entry) => entry.id !== checked.id)].slice(
    0,
    HISTORY_LIMIT,
  );
  store.setItem(HISTORY_KEY, JSON.stringify(next));
  return next;
}

export function historyScore(item: Pick<StoredAttempt, "records">): {
  correct: number;
  total: number;
} {
  const total = item.records.length;
  const correct = item.records.filter((record) => record.correct).length;
  return { correct, total };
}

export function wrongQuestions(questions: Question[], records: AnswerRecord[]): Question[] {
  const wrongIds = new Set(
    records.filter((record) => !record.correct).map((record) => record.questionId),
  );
  return questions.filter((question) => wrongIds.has(question.id));
}
