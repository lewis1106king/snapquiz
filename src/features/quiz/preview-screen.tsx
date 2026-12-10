"use client";

import { Button } from "@/components/ui/button";
import { correctAnswerText } from "@/lib/grading";
import { typeShortLabel } from "@/lib/format";
import type { Question, Quiz } from "@/lib/ai/schema";
import { Trash } from "lucide-react";
import { useState } from "react";

export function PreviewScreen({
  quiz,
  questions,
  onDelete,
  onStart,
}: {
  quiz: Quiz;
  questions: Question[];
  onDelete: (id: string) => void;
  onStart: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const chip = [quiz.subject, quiz.title].filter(Boolean).join(" · ");

  return (
    <div className="flex h-full min-h-0 flex-col bg-page">
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-[max(20px,env(safe-area-inset-top))] pb-4">
        <p className="text-t7 text-tertiary">문제 미리보기</p>
        <h1 className="mt-2 text-t3 text-ink">{quiz.title || "오늘의 퀴즈"}</h1>
        {chip ? (
          <p className="mt-3 inline-flex min-h-8 items-center rounded-full bg-subtle px-3 text-t7 text-secondary">
            {chip}
          </p>
        ) : null}
        <p className="mt-4 text-t6 text-secondary">
          어색한 문제는 빼고 시작해도 돼요. 정답은 카드를 누르면 보여요.
        </p>
        <ul className="mt-4 flex flex-col gap-3">
          {questions.map((question, index) => {
            const open = openId === question.id;
            return (
              <li key={question.id} className="rounded-lg border border-line bg-page shadow-card">
                <div className="flex items-start gap-2 p-4">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenId(open ? null : question.id)}
                    className="min-h-12 flex-1 text-left"
                  >
                    <span className="text-t7 text-tertiary">
                      {index + 1}. {typeShortLabel(question.type)}
                    </span>
                    <span className="mt-1 block text-t5 font-medium text-ink">
                      {question.question}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label="이 문제 빼기"
                    onClick={() => onDelete(question.id)}
                    className="pressable inline-flex size-12 items-center justify-center rounded-full text-secondary"
                  >
                    <Trash aria-hidden="true" size={20} strokeWidth={2} />
                  </button>
                </div>
                {open ? (
                  <div className="border-t border-line px-4 py-3">
                    <p className="text-t7 text-tertiary">정답</p>
                    <p className="mt-1 text-t6 text-ink">{correctAnswerText(question)}</p>
                    <p className="mt-3 text-t7 text-tertiary">해설</p>
                    <p className="mt-1 text-t6 text-secondary">{question.explanation}</p>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
        {questions.length === 0 ? (
          <p className="mt-6 text-t6 text-secondary">문제를 하나 이상 남겨 주세요</p>
        ) : null}
      </div>
      <div className="border-t border-line px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
        <Button onClick={onStart} disabled={questions.length === 0}>
          시작하기
        </Button>
      </div>
    </div>
  );
}
