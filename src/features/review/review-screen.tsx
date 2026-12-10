"use client";

import { Button, IconButton } from "@/components/ui/button";
import { typeShortLabel } from "@/lib/format";
import { correctAnswerText, userAnswerText } from "@/lib/grading";
import { wrongQuestions } from "@/lib/storage";
import type { AnswerRecord, Question, QuestionType, Quiz } from "@/lib/ai/schema";
import { cn } from "@/lib/cn";
import { X } from "lucide-react";
import { useMemo, useState } from "react";

const FILTERS: Array<{ id: "all" | QuestionType; label: string }> = [
  { id: "all", label: "전체" },
  { id: "multiple_choice", label: "객관식" },
  { id: "ox", label: "OX" },
  { id: "fill_blank", label: "빈칸" },
];

export function ReviewScreen({
  quiz,
  questions,
  records,
  thumbnail,
  onClose,
  onRetryWrong,
  onRetryAll,
}: {
  quiz: Quiz;
  questions: Question[];
  records: AnswerRecord[];
  thumbnail: string | null;
  onClose: () => void;
  onRetryWrong: () => void;
  onRetryAll: () => void;
}) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const wrongs = useMemo(() => wrongQuestions(questions, records), [questions, records]);
  const visible = wrongs.filter((question) => filter === "all" || question.type === filter);
  const recordById = new Map(records.map((record) => [record.questionId, record]));

  return (
    <div className="flex h-full min-h-0 flex-col bg-page">
      <header className="flex items-center gap-2 px-3 pt-[max(8px,env(safe-area-inset-top))]">
        <IconButton label="닫기" onClick={onClose}>
          <X aria-hidden="true" size={24} strokeWidth={2} />
        </IconButton>
        <h1 className="text-t4 text-ink">오답 노트</h1>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
        <p className="text-t6 text-secondary">{quiz.title}에서 틀린 문제만 모았어요.</p>
        <div className="mt-4 flex gap-2 overflow-x-auto" role="group" aria-label="유형 필터">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
              className={cn(
                "pressable min-h-12 shrink-0 rounded-full px-4 text-t7",
                filter === item.id ? "bg-ink text-white" : "bg-subtle text-secondary",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        {wrongs.length === 0 ? (
          <p className="mt-8 text-t5 text-secondary">
            틀린 문제가 없어요. 전체를 다시 풀어 볼까요?
          </p>
        ) : visible.length === 0 ? (
          <p className="mt-8 text-t6 text-secondary">이 유형에서 틀린 문제는 없어요.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {visible.map((question) => {
              const record = recordById.get(question.id);
              return (
                <li
                  key={question.id}
                  className="rounded-lg border border-line bg-page p-4 shadow-card"
                >
                  <p className="text-t7 text-tertiary">{typeShortLabel(question.type)}</p>
                  <h2 className="mt-2 text-t5 font-semibold text-ink">{question.question}</h2>
                  {record ? (
                    <p className="mt-4 rounded-md bg-wrong-tint px-3 py-3 text-t6 text-wrong line-through decoration-wrong">
                      내가 고른 답 · {userAnswerText(question, record.answer)}
                    </p>
                  ) : null}
                  <p className="mt-2 rounded-md bg-correct-tint px-3 py-3 text-t6 text-correct">
                    정답 · {correctAnswerText(question)}
                  </p>
                  <p className="mt-4 text-t7 text-tertiary">해설</p>
                  <p className="mt-1 text-t6 text-ink">{question.explanation}</p>
                  {question.sourceExcerpt ? (
                    <div className="mt-4">
                      <p className="text-t7 text-tertiary">사진에서 나온 부분</p>
                      <blockquote className="mt-2 border-l-2 border-brand-strong bg-brand-tint px-3 py-3 text-t6 text-ink">
                        {question.sourceExcerpt}
                      </blockquote>
                      {thumbnail ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumbnail}
                          alt="문제를 만든 사진"
                          className="mt-3 h-24 w-full rounded-md object-cover"
                        />
                      ) : null}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div className="border-t border-line px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
        {wrongs.length > 0 ? (
          <Button onClick={onRetryWrong}>오답만 다시 풀기</Button>
        ) : (
          <Button onClick={onRetryAll}>다시 풀기</Button>
        )}
      </div>
    </div>
  );
}
