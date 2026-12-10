import { z } from "zod";

/** Gemini에 보내는 평평한 스키마. 유니온은 제공자 스키마 한도에 걸리기 쉬워서 분리했다. */
export const ModelQuizSchema = z.object({
  readable: z.boolean(),
  title: z.string(),
  subject: z.string(),
  questions: z.array(
    z.object({
      id: z.string(),
      type: z.enum(["multiple_choice", "ox", "fill_blank"]),
      question: z.string(),
      explanation: z.string(),
      sourceExcerpt: z.string(),
      difficulty: z.enum(["easy", "medium", "hard"]),
      choices: z.array(z.string()),
      answerIndex: z.number(),
      answerBool: z.boolean(),
      answerText: z.string(),
      acceptableAnswers: z.array(z.string()),
    }),
  ),
});

export type ModelQuiz = z.infer<typeof ModelQuizSchema>;
