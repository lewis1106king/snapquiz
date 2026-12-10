import type { QuestionType } from "@/lib/ai/schema";

export function typeLabel(type: QuestionType): string {
  if (type === "multiple_choice") return "객관식";
  if (type === "ox") return "OX 퀴즈";
  return "빈칸 채우기";
}

export function typeShortLabel(type: QuestionType): string {
  if (type === "multiple_choice") return "객관식";
  if (type === "ox") return "OX";
  return "빈칸";
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  if (minutes === 0) return `${seconds}초`;
  return `${minutes}분 ${seconds}초`;
}

export function formatWhen(timestamp: number, now: number): string {
  const diff = Math.max(0, now - timestamp);
  if (diff < 60_000) return "방금";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}분 전`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}시간 전`;
  const date = new Date(timestamp);
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

export function scoreMessage(correct: number, total: number): string {
  if (total <= 0) return "문제를 아직 풀지 않았어요";
  if (correct >= total) return "완벽해요!";
  if (correct / total >= 0.7) return "거의 다 맞혔어요";
  return "틀린 문제만 다시 볼까요?";
}

function hasBatchim(char: string): boolean {
  const code = char.codePointAt(0);
  if (code === undefined || code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}

/** 정답 문장 뒤에 자연스러운 서술격 조사를 붙인다. */
export function withCopula(phrase: string): string {
  const trimmed = phrase.trim();
  if (!trimmed) return "정답";
  const last = [...trimmed].at(-1) ?? "";
  return `${trimmed}${hasBatchim(last) ? "이에요" : "예요"}`;
}

export function feedbackTitle(correct: boolean, answerText: string): string {
  if (correct) return "정답이에요!";
  return `아쉬워요, 정답은 ${withCopula(answerText)}`;
}
