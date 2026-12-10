"use client";

import { Button } from "@/components/ui/button";
import { formatDuration, scoreMessage, typeShortLabel } from "@/lib/format";
import { summarizeAttempt } from "@/lib/summary";
import type { AttemptState, Quiz } from "@/lib/ai/schema";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

function useCountUp(target: number, reduce: boolean): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (reduce) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 600);
      const eased = 1 - (1 - progress) ** 3;
      setValue(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, reduce]);
  return reduce ? target : value;
}

export function ResultScreen({
  quiz,
  attempt,
  onRetryWrong,
  onReview,
  onRestart,
}: {
  quiz: Quiz;
  attempt: AttemptState;
  onRetryWrong: () => void;
  onReview: () => void;
  onRestart: () => void;
}) {
  const reduce = useReducedMotion() ?? false;
  const summary = summarizeAttempt({
    questions: attempt.questions,
    records: attempt.records,
    startedAt: attempt.startedAt,
    finishedAt: attempt.finishedAt,
    now: attempt.finishedAt ?? attempt.startedAt,
  });
  const shown = useCountUp(summary.correct, reduce);
  const message = scoreMessage(summary.correct, summary.total);
  const ratio = summary.total === 0 ? 0 : summary.correct / summary.total;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const wrongCount = summary.total - summary.correct;
  const percent = Math.round(ratio * 100);

  return (
    <div className="flex h-full min-h-0 flex-col bg-page">
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-[max(28px,env(safe-area-inset-top))] pb-4">
        <p className="text-t7 text-tertiary">{quiz.title}</p>
        <div className="mt-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-display text-ink">
              {shown}
              <span className="text-t3 font-semibold text-tertiary"> / {summary.total}</span>
            </h1>
            <p className="mt-2 text-t4 text-ink">{message}</p>
          </div>
          <svg
            width="128"
            height="128"
            viewBox="0 0 128 128"
            role="img"
            aria-label={`정답률 ${percent}%`}
          >
            <circle cx="64" cy="64" r={radius} fill="none" stroke="#E5E8EB" strokeWidth="10" />
            <motion.circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke="#0A6B40"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: reduce ? circumference * (1 - ratio) : circumference }}
              animate={{ strokeDashoffset: circumference * (1 - ratio) }}
              transition={
                reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 24 }
              }
              transform="rotate(-90 64 64)"
            />
            <text x="64" y="69" textAnchor="middle" fontSize="18" fontWeight="700" fill="#191F28">
              {percent}%
            </text>
          </svg>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3">
          <article className="rounded-lg border border-line bg-page p-4 shadow-card">
            <p className="text-t7 text-tertiary">걸린 시간</p>
            <p className="mt-2 text-t4 text-ink">{formatDuration(summary.elapsedMs)}</p>
          </article>
          <article className="rounded-lg border border-line bg-page p-4 shadow-card">
            <p className="text-t7 text-tertiary">정답률</p>
            <p className="mt-2 text-t4 text-ink">{percent}%</p>
          </article>
        </div>
        <h2 className="mt-8 text-t4 text-ink">유형별 정답</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {summary.byType.map((item) => (
            <li
              key={item.type}
              className="flex min-h-12 items-center justify-between rounded-md bg-subtle px-4 text-t6"
            >
              <span className="text-secondary">{typeShortLabel(item.type)}</span>
              <span className="font-semibold text-ink">
                {item.correct}/{item.total}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-2 border-t border-line px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
        {wrongCount > 0 ? (
          <Button onClick={onRetryWrong}>틀린 문제 다시 풀기</Button>
        ) : (
          <Button onClick={onRestart}>새로 찍기</Button>
        )}
        {wrongCount > 0 ? (
          <Button variant="secondary" onClick={onReview}>
            오답 노트 보기
          </Button>
        ) : null}
        {wrongCount > 0 ? (
          <Button variant="text" onClick={onRestart}>
            새로 찍기
          </Button>
        ) : null}
      </div>
    </div>
  );
}
