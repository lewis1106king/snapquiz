import { describe, expect, it } from "vitest";
import { selectDemoQuiz } from "@/lib/ai/demo";
import { QuizSchema } from "@/lib/ai/schema";
import { decideGeneration } from "@/lib/ai/decide";
import { normalizeModelQuiz } from "@/lib/ai/normalize";

describe("selectDemoQuiz", () => {
  it("요청한 개수와 유형만 골라요", () => {
    const quiz = selectDemoQuiz({
      sampleId: "math",
      count: 5,
      types: ["multiple_choice", "ox", "fill_blank"],
    });
    expect(quiz.questions).toHaveLength(5);
    expect(quiz.title).toBe("집합의 연산");
    expect(new Set(quiz.questions.map((question) => question.type)).size).toBeGreaterThan(1);
    expect(QuizSchema.parse(quiz).readable).toBe(true);
  });

  it("없는 유형은 건너뛰고 있는 문제만 돌려줘요", () => {
    const quiz = selectDemoQuiz({ sampleId: "science", count: 10, types: ["ox"] });
    expect(quiz.questions.every((question) => question.type === "ox")).toBe(true);
    expect(quiz.questions.length).toBeLessThanOrEqual(10);
    expect(quiz.questions.length).toBeGreaterThan(0);
    expect(quiz.subject).toBe("통합과학");
  });

  it("시드에 따라 예시 세트를 골라도 스키마를 지켜요", () => {
    const even = selectDemoQuiz({ count: 5, types: ["multiple_choice"], seed: 2 });
    const odd = selectDemoQuiz({ count: 5, types: ["multiple_choice"], seed: 3 });
    expect(even.title).not.toBe(odd.title);
  });
});

describe("decideGeneration", () => {
  it("키가 없거나 예시거나 한도를 넘으면 데모로 가요", () => {
    expect(
      decideGeneration({
        validBody: true,
        mimeOk: true,
        sizeOk: true,
        sampleId: "math",
        hasKey: true,
        rateLimitOk: true,
      }).type,
    ).toBe("demo");
    expect(
      decideGeneration({
        validBody: true,
        mimeOk: true,
        sizeOk: true,
        hasKey: false,
        rateLimitOk: true,
      }),
    ).toEqual({ type: "demo", reason: "no_key" });
    expect(
      decideGeneration({
        validBody: true,
        mimeOk: true,
        sizeOk: true,
        hasKey: true,
        rateLimitOk: false,
      }),
    ).toEqual({ type: "demo", reason: "rate_limit" });
    expect(
      decideGeneration({
        validBody: true,
        mimeOk: false,
        sizeOk: true,
        hasKey: true,
        rateLimitOk: true,
      }),
    ).toEqual({ type: "error", error: "unsupported" });
  });
});

describe("normalizeModelQuiz", () => {
  it("평평한 모델 응답을 퀴즈로 바꿔요", () => {
    const quiz = normalizeModelQuiz({
      readable: true,
      title: "집합의 연산",
      subject: "공통수학2",
      questions: [
        {
          id: "m1",
          type: "fill_blank",
          question: "공통 원소의 집합을 __이라고 한다.",
          explanation: "교집합이에요.",
          sourceExcerpt: "교집합",
          difficulty: "easy",
          choices: [],
          answerIndex: 0,
          answerBool: false,
          answerText: "교집합",
          acceptableAnswers: ["교집합"],
        },
      ],
    });
    expect(quiz.questions[0]?.type).toBe("fill_blank");
    if (quiz.questions[0]?.type === "fill_blank") {
      expect(quiz.questions[0].question).toContain("____");
    }
  });

  it("글자가 없으면 빈 문제 목록이에요", () => {
    const quiz = normalizeModelQuiz({
      readable: false,
      title: "",
      subject: "",
      questions: [],
    });
    expect(quiz.readable).toBe(false);
    expect(quiz.questions).toEqual([]);
  });
});
