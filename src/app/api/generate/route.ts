import { NextResponse } from "next/server";
import { decideGeneration } from "@/lib/ai/decide";
import { selectDemoQuiz } from "@/lib/ai/demo";
import { generateQuizFromImage, hasApiKey } from "@/lib/ai/provider";
import { GenerateBodySchema, QuizSchema } from "@/lib/ai/schema";
import { decodeBase64, seedFromBytes, sniffImage } from "@/lib/bytes";
import { allowRequest, type RateBucket } from "@/lib/rate-limit";

export const maxDuration = 60;

const buckets: RateBucket = new Map();
const MAX_BYTES = 4 * 1024 * 1024;

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "local";
}

function demoResponse(
  input: {
    count: 5 | 10;
    types: Array<"multiple_choice" | "ox" | "fill_blank">;
    sampleId?: "math" | "science";
    seed: number;
  },
  reason: "sample" | "no_key" | "rate_limit" | "failed",
) {
  const quiz = QuizSchema.parse(
    selectDemoQuiz({
      sampleId: input.sampleId,
      count: input.count,
      types: input.types,
      seed: input.seed,
    }),
  );
  return NextResponse.json(
    { ok: true as const, mode: "demo" as const, reason, quiz },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
  }

  const parsed = GenerateBodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
  }

  let bytes: Uint8Array;
  try {
    bytes = decodeBase64(parsed.data.imageBase64);
  } catch {
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
  }

  const sniffed = sniffImage(bytes);
  const mimeOk = sniffed === parsed.data.mediaType;
  const sizeOk = bytes.byteLength > 32 && bytes.byteLength <= MAX_BYTES;
  const hasKey = hasApiKey();
  const wouldCallModel = mimeOk && sizeOk && !parsed.data.sampleId && hasKey;
  const decision = decideGeneration({
    validBody: true,
    mimeOk,
    sizeOk,
    sampleId: parsed.data.sampleId,
    hasKey,
    rateLimitOk: wouldCallModel ? allowRequest(buckets, clientKey(request), Date.now()) : true,
  });

  const demoInput = {
    count: parsed.data.count,
    types: parsed.data.types,
    sampleId: parsed.data.sampleId,
    seed: seedFromBytes(bytes),
  };

  if (decision.type === "error") {
    return NextResponse.json({ ok: false, error: decision.error }, { status: 400 });
  }
  if (decision.type === "demo") {
    return demoResponse(demoInput, decision.reason);
  }

  try {
    const quiz = QuizSchema.parse(
      await generateQuizFromImage({
        bytes,
        mediaType: parsed.data.mediaType,
        count: parsed.data.count,
        types: parsed.data.types,
      }),
    );
    return NextResponse.json(
      { ok: true as const, mode: "live" as const, quiz },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("quiz generation failed", error instanceof Error ? error.name : "unknown");
    return demoResponse(demoInput, "failed");
  }
}
