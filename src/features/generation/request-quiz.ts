import { GenerateResponseSchema, type GenerateBody, type GenerateResponse } from "@/lib/ai/schema";

export class GenerateError extends Error {
  readonly code: "network" | "invalid" | "unsupported" | "too_large" | "aborted";

  constructor(code: "network" | "invalid" | "unsupported" | "too_large" | "aborted") {
    super(code);
    this.code = code;
  }
}

export async function requestQuiz(
  body: GenerateBody,
  signal: AbortSignal,
): Promise<Extract<GenerateResponse, { ok: true }>> {
  let response: Response;
  try {
    response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch {
    throw new GenerateError(signal.aborted ? "aborted" : "network");
  }

  const payload: unknown = await response.json().catch(() => null);
  const parsed = GenerateResponseSchema.safeParse(payload);
  if (!parsed.success || !parsed.data.ok) {
    if (parsed.success && !parsed.data.ok) {
      throw new GenerateError(parsed.data.error);
    }
    throw new GenerateError(response.ok ? "invalid" : "network");
  }
  return parsed.data;
}

export function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new GenerateError("aborted"));
    };
    if (signal.aborted) {
      onAbort();
      return;
    }
    signal.addEventListener("abort", onAbort, { once: true });
  });
}
