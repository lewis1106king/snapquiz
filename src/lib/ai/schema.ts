import { z } from "zod";

export const questionTypes = ["multiple_choice", "ox", "fill_blank"] as const;

export const QuestionTypeSchema = z.enum(questionTypes);
export type QuestionType = z.infer<typeof QuestionTypeSchema>;

const Base = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  explanation: z.string().min(1),
  sourceExcerpt: z.string().optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
});

export const MultipleChoiceSchema = Base.extend({
  type: z.literal("multiple_choice"),
  choices: z.array(z.string().min(1)).length(4),
  answerIndex: z.number().int().min(0).max(3),
});

export const OxSchema = Base.extend({
  type: z.literal("ox"),
  answer: z.boolean(),
});

export const FillBlankSchema = Base.extend({
  type: z.literal("fill_blank"),
  answer: z.string().min(1),
  acceptableAnswers: z.array(z.string()).default([]),
});

export const QuestionSchema = z.discriminatedUnion("type", [
  MultipleChoiceSchema,
  OxSchema,
  FillBlankSchema,
]);

export const QuizSchema = z.object({
  readable: z.boolean(),
  title: z.string(),
  subject: z.string().optional(),
  questions: z.array(QuestionSchema),
});

export type Question = z.infer<typeof QuestionSchema>;
export type Quiz = z.infer<typeof QuizSchema>;

export const UserAnswerSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("multiple_choice"),
    index: z.number().int().min(0).max(3),
  }),
  z.object({
    type: z.literal("ox"),
    value: z.boolean(),
  }),
  z.object({
    type: z.literal("fill_blank"),
    text: z.string(),
  }),
]);

export type UserAnswer = z.infer<typeof UserAnswerSchema>;

export const AnswerRecordSchema = z.object({
  questionId: z.string(),
  answer: UserAnswerSchema,
  correct: z.boolean(),
});

export type AnswerRecord = z.infer<typeof AnswerRecordSchema>;

export const AttemptSchema = z.object({
  questions: z.array(QuestionSchema),
  index: z.number().int().min(0),
  phase: z.enum(["answering", "feedback", "done"]),
  selected: UserAnswerSchema.nullable(),
  records: z.array(AnswerRecordSchema),
  startedAt: z.number(),
  finishedAt: z.number().nullable(),
});

export type AttemptState = z.infer<typeof AttemptSchema>;

export const GenerateBodySchema = z.object({
  imageBase64: z.string().min(1),
  mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  count: z.union([z.literal(5), z.literal(10)]),
  types: z.array(QuestionTypeSchema).min(1).max(3),
  sampleId: z.enum(["math", "science"]).optional(),
});

export type GenerateBody = z.infer<typeof GenerateBodySchema>;

export const GenerateResponseSchema = z.discriminatedUnion("ok", [
  z.object({
    ok: z.literal(true),
    mode: z.enum(["live", "demo"]),
    reason: z.enum(["sample", "no_key", "rate_limit", "failed"]).optional(),
    quiz: QuizSchema,
  }),
  z.object({
    ok: z.literal(false),
    error: z.enum(["invalid", "unsupported", "too_large"]),
  }),
]);

export type GenerateResponse = z.infer<typeof GenerateResponseSchema>;
