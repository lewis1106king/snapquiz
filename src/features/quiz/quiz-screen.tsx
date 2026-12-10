"use client";

import { Button, IconButton } from "@/components/ui/button";
import { NoticeSheet } from "@/components/ui/notice-sheet";
import { ProgressBar } from "@/components/ui/progress-bar";
import { feedbackTitle, typeLabel } from "@/lib/format";
import { correctAnswerText } from "@/lib/grading";
import type { AttemptState, Question, UserAnswer } from "@/lib/ai/schema";
import { cn } from "@/lib/cn";
import { Check, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

function QuestionBody({ text }: { text: string }) {
  const parts = text.split("____");
  if (parts.length === 1) return <>{text}</>;
  return (
    <>
      {parts.map((part, index) => (
        <span key={`${index}-${part.slice(0, 12)}`}>
          {part}
          {index < parts.length - 1 ? (
            <span className="mx-1 inline-block min-w-16 border-b-2 border-ink align-baseline" />
          ) : null}
        </span>
      ))}
    </>
  );
}

export function QuizScreen({
  attempt,
  onSelect,
  onConfirm,
  onContinue,
  onQuit,
}: {
  attempt: AttemptState;
  onSelect: (answer: UserAnswer) => void;
  onConfirm: () => void;
  onContinue: () => void;
  onQuit: () => void;
}) {
  const reduce = useReducedMotion();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [quitOpen, setQuitOpen] = useState(false);
  const question = attempt.questions[attempt.index];
  const feedback = attempt.phase === "feedback" ? attempt.records.at(-1) : undefined;

  useEffect(() => {
    headingRef.current?.focus();
  }, [question?.id]);

  useEffect(() => {
    if (!question) return;
    function onKey(event: KeyboardEvent) {
      if (event.isComposing || event.metaKey || event.ctrlKey || event.altKey) return;
      const typing =
        event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
      if (attempt.phase === "feedback") {
        if (event.key === "Enter") {
          event.preventDefault();
          onContinue();
        }
        return;
      }
      if (typing) {
        if (event.key === "Enter") {
          event.preventDefault();
          onConfirm();
        }
        return;
      }
      if (question.type === "multiple_choice" && ["1", "2", "3", "4"].includes(event.key)) {
        event.preventDefault();
        onSelect({ type: "multiple_choice", index: Number(event.key) - 1 });
        return;
      }
      if (question.type === "ox" && (event.key === "1" || event.key === "2")) {
        event.preventDefault();
        onSelect({ type: "ox", value: event.key === "1" });
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        onConfirm();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [attempt.phase, question, onConfirm, onContinue, onSelect]);

  if (!question) return null;

  const selected = attempt.selected;
  const blankText = selected?.type === "fill_blank" ? selected.text : "";
  const canConfirm =
    question.type === "fill_blank"
      ? blankText.trim().length > 0
      : selected !== null && selected.type === question.type;
  const total = attempt.questions.length;
  const position = attempt.index + 1;

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-page">
      <header className="px-3 pt-[max(8px,env(safe-area-inset-top))]">
        <div className="flex items-center gap-2">
          <IconButton label="퀴즈 닫기" onClick={() => setQuitOpen(true)}>
            <X aria-hidden="true" size={24} strokeWidth={2} />
          </IconButton>
          <p className="flex-1 text-center text-t7 text-secondary">
            {position} / {total}
          </p>
          <span className="size-12" aria-hidden="true" />
        </div>
        <div className="px-2 pb-3">
          <ProgressBar value={position} max={total} label={`문제 ${position} / ${total}`} />
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
        <motion.div
          key={question.id}
          initial={reduce ? { opacity: 0 } : { opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: reduce ? 0.15 : 0.24, ease: [0.04, 0.04, 0.12, 0.96] }}
        >
          <p className="text-t7 text-tertiary">{typeLabel(question.type)}</p>
          <h1 ref={headingRef} tabIndex={-1} className="mt-3 text-t3 text-ink outline-none">
            <QuestionBody text={question.question} />
          </h1>
          <p className="mt-2 hidden text-t7 text-tertiary md:block">
            {question.type === "fill_blank"
              ? "답을 입력하고 Enter로 확인해요"
              : "숫자 키로 고르고 Enter로 확인해요"}
          </p>
          <AnswerArea
            question={question}
            selected={selected}
            onSelect={onSelect}
            blankText={blankText}
          />
        </motion.div>
      </div>
      {feedback ? (
        <motion.div
          role="status"
          aria-live="polite"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduce ? 0.15 : 0.24, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            "rounded-t-xl px-5 pt-4 shadow-sheet pb-[max(16px,env(safe-area-inset-bottom))]",
            feedback.correct ? "bg-correct-tint" : "bg-wrong-tint",
          )}
        >
          <p
            className={cn(
              "flex items-start gap-2 text-t4",
              feedback.correct ? "text-correct" : "text-wrong",
            )}
          >
            {feedback.correct ? (
              <Check aria-hidden="true" className="mt-1 shrink-0" size={22} strokeWidth={2.4} />
            ) : (
              <X aria-hidden="true" className="mt-1 shrink-0" size={22} strokeWidth={2.4} />
            )}
            <span>{feedbackTitle(feedback.correct, correctAnswerText(question))}</span>
          </p>
          <p className="mt-2 text-t6 text-ink">{question.explanation}</p>
          <Button className="mt-4" onClick={onContinue}>
            계속하기
          </Button>
        </motion.div>
      ) : (
        <div className="border-t border-line px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
          <Button onClick={onConfirm} disabled={!canConfirm}>
            확인하기
          </Button>
        </div>
      )}
      {quitOpen ? (
        <NoticeSheet
          title="퀴즈를 그만둘까요?"
          message="지금까지 고른 답은 저장되지 않아요."
          actionLabel="계속 풀기"
          onAction={() => setQuitOpen(false)}
          secondaryLabel="그만두기"
          onSecondary={onQuit}
        />
      ) : null}
    </div>
  );
}

function AnswerArea({
  question,
  selected,
  onSelect,
  blankText,
}: {
  question: Question;
  selected: UserAnswer | null;
  onSelect: (answer: UserAnswer) => void;
  blankText: string;
}) {
  if (question.type === "multiple_choice") {
    return (
      <div role="radiogroup" aria-label="보기" className="mt-6 flex flex-col gap-3">
        {question.choices.map((choice, index) => {
          const checked = selected?.type === "multiple_choice" && selected.index === index;
          return (
            <button
              key={`${index}-${choice}`}
              type="button"
              role="radio"
              aria-checked={checked}
              onClick={() => onSelect({ type: "multiple_choice", index })}
              className={cn(
                "pressable min-h-14 rounded-md border px-4 text-left text-t5",
                checked
                  ? "border-brand-strong bg-brand-tint text-ink"
                  : "border-line bg-page text-ink",
              )}
            >
              <span className="mr-2 text-tertiary">{index + 1}</span>
              {choice}
            </button>
          );
        })}
      </div>
    );
  }

  if (question.type === "ox") {
    return (
      <div role="radiogroup" aria-label="OX" className="mt-6 grid grid-cols-2 gap-3">
        {[
          { value: true, label: "O" },
          { value: false, label: "X" },
        ].map((item) => {
          const checked = selected?.type === "ox" && selected.value === item.value;
          return (
            <button
              key={item.label}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={item.value ? "O, 맞아요" : "X, 아니에요"}
              onClick={() => onSelect({ type: "ox", value: item.value })}
              className={cn(
                "pressable min-h-28 rounded-lg border text-display",
                checked
                  ? "border-brand-strong bg-brand-tint text-ink"
                  : "border-line bg-page text-ink",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="mt-6">
      <label htmlFor="blank-answer" className="text-t7 text-secondary">
        빈칸에 들어갈 말
      </label>
      <input
        id="blank-answer"
        value={blankText}
        onChange={(event) => onSelect({ type: "fill_blank", text: event.target.value })}
        autoComplete="off"
        enterKeyHint="done"
        className="mt-2 min-h-12 w-full rounded-md border border-line-strong bg-page px-4 text-t5 text-ink outline-none focus:border-brand-strong"
      />
    </div>
  );
}
