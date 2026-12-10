import { describe, expect, it } from "vitest";
import {
  blanksMatch,
  correctAnswerText,
  isCorrect,
  normalizeBlank,
  userAnswerText,
} from "@/lib/grading";
import { mathQuiz } from "@/data/demo/quizzes";

const choice = mathQuiz.questions[0]!;
const blank = mathQuiz.questions[2]!;
const ox = mathQuiz.questions[1]!;

describe("normalizeBlank", () => {
  it("공백과 대소문자, 끝 문장부호를 지워요", () => {
    expect(normalizeBlank("  교 집합. ")).toBe("교집합");
    expect(normalizeBlank("Photosynthesis")).toBe("photosynthesis");
  });
});

describe("isCorrect", () => {
  it("객관식 인덱스를 비교해요", () => {
    if (choice.type !== "multiple_choice") throw new Error("fixture");
    expect(isCorrect(choice, { type: "multiple_choice", index: choice.answerIndex })).toBe(true);
    expect(isCorrect(choice, { type: "multiple_choice", index: 0 })).toBe(false);
  });

  it("OX를 비교해요", () => {
    if (ox.type !== "ox") throw new Error("fixture");
    expect(isCorrect(ox, { type: "ox", value: true })).toBe(ox.answer);
    expect(isCorrect(ox, { type: "ox", value: false })).toBe(!ox.answer);
  });

  it("빈칸은 띄어쓰기와 동의 표현을 허용해요", () => {
    if (blank.type !== "fill_blank") throw new Error("fixture");
    expect(isCorrect(blank, { type: "fill_blank", text: "  교 집합 " })).toBe(true);
    expect(isCorrect(blank, { type: "fill_blank", text: "A ∩ B" })).toBe(true);
    expect(blanksMatch("교집합.", "교집합")).toBe(true);
    expect(isCorrect(blank, { type: "fill_blank", text: "합집합" })).toBe(false);
  });

  it("유형이 다르면 오답이에요", () => {
    expect(isCorrect(choice, { type: "ox", value: true })).toBe(false);
  });
});

describe("answer text", () => {
  it("정답과 내가 고른 답을 문장으로 돌려줘요", () => {
    if (choice.type !== "multiple_choice") throw new Error("fixture");
    expect(correctAnswerText(choice)).toBe(choice.choices[choice.answerIndex]);
    expect(userAnswerText(choice, { type: "multiple_choice", index: 0 })).toBe(choice.choices[0]);
    expect(userAnswerText(ox, { type: "ox", value: true })).toBe("O");
  });
});
