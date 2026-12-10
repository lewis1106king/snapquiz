import { describe, expect, it } from "vitest";
import { mathQuiz } from "@/data/demo/quizzes";
import { createAttempt, reduceAttempt } from "@/features/quiz/reducer";

const questions = mathQuiz.questions.slice(0, 2);

describe("reduceAttempt", () => {
  it("고르기 전에는 확인이 아무 일도 하지 않아요", () => {
    const state = createAttempt(questions, 10);
    expect(reduceAttempt(state, { type: "confirm" })).toBe(state);
  });

  it("확인은 한 번만 채점하고 다음은 넘어가요", () => {
    const first = questions[0];
    if (!first || first.type !== "multiple_choice") throw new Error("fixture");
    let state = createAttempt(questions, 10);
    state = reduceAttempt(state, { type: "select", answer: { type: "multiple_choice", index: 0 } });
    state = reduceAttempt(state, { type: "confirm" });
    const confirmed = reduceAttempt(state, { type: "confirm" });
    expect(confirmed.records).toHaveLength(1);
    expect(confirmed.records[0]?.correct).toBe(false);
    state = reduceAttempt(state, { type: "next", now: 40 });
    expect(state.phase).toBe("answering");
    expect(state.index).toBe(1);
    expect(state.selected).toBeNull();
  });

  it("마지막 문제 다음은 결과로 가고, 오답만 다시 풀 수 있어요", () => {
    const only = questions[0];
    if (!only || only.type !== "multiple_choice") throw new Error("fixture");
    let state = createAttempt([only], 10);
    state = reduceAttempt(state, {
      type: "select",
      answer: { type: "multiple_choice", index: 0 },
    });
    state = reduceAttempt(state, { type: "confirm" });
    state = reduceAttempt(state, { type: "next", now: 80 });
    expect(state.phase).toBe("done");
    expect(state.finishedAt).toBe(80);
    const retry = reduceAttempt(state, { type: "retry", now: 90 });
    expect(retry.questions).toHaveLength(1);
    expect(retry.phase).toBe("answering");
    expect(retry.records).toHaveLength(0);
  });

  it("피드백 중에는 선택을 바꾸지 않아요", () => {
    const only = questions[0];
    if (!only || only.type !== "multiple_choice") throw new Error("fixture");
    let state = createAttempt([only], 10);
    state = reduceAttempt(state, { type: "select", answer: { type: "multiple_choice", index: 0 } });
    state = reduceAttempt(state, { type: "confirm" });
    const next = reduceAttempt(state, {
      type: "select",
      answer: { type: "multiple_choice", index: 1 },
    });
    expect(next.selected?.type === "multiple_choice" && next.selected.index).toBe(0);
  });
});
