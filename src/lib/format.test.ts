import { describe, expect, it } from "vitest";
import { feedbackTitle, formatDuration, formatWhen, scoreMessage, withCopula } from "@/lib/format";
import { summarizeAttempt } from "@/lib/summary";
import { mathQuiz } from "@/data/demo/quizzes";

describe("format", () => {
  it("시간을 읽기 쉽게 바꿔요", () => {
    expect(formatDuration(800)).toBe("1초");
    expect(formatDuration(48_000)).toBe("48초");
    expect(formatDuration(72_000)).toBe("1분 12초");
  });

  it("최근 시각을 상대 표현으로 바꿔요", () => {
    const now = Date.parse("2026-12-10T12:00:00Z");
    expect(formatWhen(now - 10_000, now)).toBe("방금");
    expect(formatWhen(now - 5 * 60_000, now)).toBe("5분 전");
    expect(formatWhen(now - 3 * 3_600_000, now)).toBe("3시간 전");
  });

  it("점수 문구를 나눠요", () => {
    expect(scoreMessage(5, 5)).toBe("완벽해요!");
    expect(scoreMessage(4, 5)).toBe("거의 다 맞혔어요");
    expect(scoreMessage(2, 5)).toBe("틀린 문제만 다시 볼까요?");
  });

  it("받침에 맞춰 조사를 붙여요", () => {
    expect(withCopula("교집합")).toBe("교집합이에요");
    expect(withCopula("산소")).toBe("산소예요");
    expect(feedbackTitle(true, "교집합")).toBe("정답이에요!");
    expect(feedbackTitle(false, "교집합")).toBe("아쉬워요, 정답은 교집합이에요");
  });
});

describe("summarizeAttempt", () => {
  it("유형별 정답 수를 모아요", () => {
    const questions = mathQuiz.questions.slice(0, 3);
    const summary = summarizeAttempt({
      questions,
      records: [
        {
          questionId: questions[0]!.id,
          answer: { type: "multiple_choice", index: 1 },
          correct: true,
        },
        { questionId: questions[1]!.id, answer: { type: "ox", value: false }, correct: false },
        {
          questionId: questions[2]!.id,
          answer: { type: "fill_blank", text: "교집합" },
          correct: true,
        },
      ],
      startedAt: 1_000,
      finishedAt: 46_000,
      now: 99_000,
    });
    expect(summary.correct).toBe(2);
    expect(summary.total).toBe(3);
    expect(summary.elapsedMs).toBe(45_000);
    expect(summary.byType.map((item) => item.type)).toEqual([
      "multiple_choice",
      "ox",
      "fill_blank",
    ]);
  });
});
