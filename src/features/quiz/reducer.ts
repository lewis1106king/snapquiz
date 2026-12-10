import { isCorrect } from "@/lib/grading";
import type { AttemptState, Question, UserAnswer } from "@/lib/ai/schema";

export type AttemptAction =
  | { type: "select"; answer: UserAnswer }
  | { type: "confirm" }
  | { type: "next"; now: number }
  | { type: "retry"; now: number };

export function createAttempt(questions: Question[], now: number): AttemptState {
  return {
    questions,
    index: 0,
    phase: questions.length === 0 ? "done" : "answering",
    selected: null,
    records: [],
    startedAt: now,
    finishedAt: questions.length === 0 ? now : null,
  };
}

export function reduceAttempt(state: AttemptState, action: AttemptAction): AttemptState {
  if (action.type === "select") {
    if (state.phase !== "answering") return state;
    const current = state.questions[state.index];
    if (!current || action.answer.type !== current.type) return state;
    return { ...state, selected: action.answer };
  }

  if (action.type === "confirm") {
    if (state.phase !== "answering" || !state.selected) return state;
    const current = state.questions[state.index];
    if (!current || state.selected.type !== current.type) return state;
    return {
      ...state,
      phase: "feedback",
      records: [
        ...state.records,
        {
          questionId: current.id,
          answer: state.selected,
          correct: isCorrect(current, state.selected),
        },
      ],
    };
  }

  if (action.type === "next") {
    if (state.phase !== "feedback") return state;
    const nextIndex = state.index + 1;
    if (nextIndex >= state.questions.length) {
      return { ...state, phase: "done", finishedAt: action.now, selected: null };
    }
    return { ...state, index: nextIndex, phase: "answering", selected: null };
  }

  const wrongIds = new Set(
    state.records.filter((record) => !record.correct).map((record) => record.questionId),
  );
  const questions = state.questions.filter((question) => wrongIds.has(question.id));
  return createAttempt(questions, action.now);
}
