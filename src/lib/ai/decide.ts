import type { GenerateBody } from "@/lib/ai/schema";

export type GenerateDecision =
  | { type: "demo"; reason: "sample" | "no_key" | "rate_limit" }
  | { type: "live" }
  | { type: "error"; error: "invalid" | "unsupported" | "too_large" };

export function decideGeneration(input: {
  validBody: boolean;
  mimeOk: boolean;
  sizeOk: boolean;
  sampleId?: GenerateBody["sampleId"];
  hasKey: boolean;
  rateLimitOk: boolean;
}): GenerateDecision {
  if (!input.validBody) return { type: "error", error: "invalid" };
  if (!input.mimeOk) return { type: "error", error: "unsupported" };
  if (!input.sizeOk) return { type: "error", error: "too_large" };
  if (input.sampleId) return { type: "demo", reason: "sample" };
  if (!input.hasKey) return { type: "demo", reason: "no_key" };
  if (!input.rateLimitOk) return { type: "demo", reason: "rate_limit" };
  return { type: "live" };
}
