import "server-only";

import { google, type GoogleLanguageModelOptions } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { ModelQuizSchema } from "@/lib/ai/model-schema";
import { normalizeModelQuiz } from "@/lib/ai/normalize";
import { SYSTEM_PROMPT, buildUserPrompt } from "@/lib/ai/prompt";
import type { ImageMediaType } from "@/lib/bytes";
import type { QuestionType, Quiz } from "@/lib/ai/schema";

const DEFAULT_MODEL = "gemini-3.8-flash";

export function hasApiKey(): boolean {
  return Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim());
}

async function requestQuiz(input: {
  bytes: Uint8Array;
  mediaType: ImageMediaType;
  count: 5 | 10;
  types: QuestionType[];
  structured: boolean;
}): Promise<Quiz> {
  const modelId = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const { output } = await generateText({
    model: google(modelId),
    system: SYSTEM_PROMPT,
    temperature: 0.4,
    maxOutputTokens: 4000,
    abortSignal: AbortSignal.timeout(50_000),
    providerOptions: {
      google: {
        structuredOutputs: input.structured,
      } satisfies GoogleLanguageModelOptions,
    },
    output: Output.object({ schema: ModelQuizSchema }),
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: buildUserPrompt(input.count, input.types) },
          { type: "file", mediaType: input.mediaType, data: input.bytes },
        ],
      },
    ],
  });
  if (!output) {
    throw new Error("empty output");
  }
  return normalizeModelQuiz(output);
}

export async function generateQuizFromImage(input: {
  bytes: Uint8Array;
  mediaType: ImageMediaType;
  count: 5 | 10;
  types: QuestionType[];
}): Promise<Quiz> {
  try {
    return await requestQuiz({ ...input, structured: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const schemaProblem = /schema|invalid argument|response did not match/i.test(message);
    if (!schemaProblem) throw error;
    return requestQuiz({ ...input, structured: false });
  }
}
