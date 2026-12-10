import type { Question, UserAnswer } from "@/lib/ai/schema";

/** 앞뒤 공백, 연속 공백, 대소문자, 끝 문장부호, 한국어 띄어쓰기 차이를 같은 답으로 본다. */
export function normalizeBlank(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, "")
    .replace(/[.?!,。？！，]+$/g, "")
    .toLowerCase();
}

export function blanksMatch(input: string, expected: string): boolean {
  if (!expected) return false;
  return normalizeBlank(input) === normalizeBlank(expected);
}

export function isCorrect(question: Question, answer: UserAnswer): boolean {
  if (question.type === "multiple_choice" && answer.type === "multiple_choice") {
    return answer.index === question.answerIndex;
  }
  if (question.type === "ox" && answer.type === "ox") {
    return answer.value === question.answer;
  }
  if (question.type === "fill_blank" && answer.type === "fill_blank") {
    const candidates = [question.answer, ...question.acceptableAnswers];
    return candidates.some((candidate) => blanksMatch(answer.text, candidate));
  }
  return false;
}

export function correctAnswerText(question: Question): string {
  if (question.type === "multiple_choice") {
    return question.choices[question.answerIndex] ?? "";
  }
  if (question.type === "ox") {
    return question.answer ? "O" : "X";
  }
  return question.answer;
}

export function userAnswerText(question: Question, answer: UserAnswer): string {
  if (question.type === "multiple_choice" && answer.type === "multiple_choice") {
    return question.choices[answer.index] ?? "선택한 보기";
  }
  if (question.type === "ox" && answer.type === "ox") {
    return answer.value ? "O" : "X";
  }
  if (answer.type === "fill_blank") {
    const text = answer.text.trim();
    return text.length > 0 ? text : "빈칸을 비워 둠";
  }
  return "선택한 답";
}
