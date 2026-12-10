"use client";

import { QuizScreen } from "@/features/quiz/quiz-screen";
import { ResultScreen } from "@/features/result/result-screen";
import { useSession } from "@/features/session/session-provider";
import { refreshHistory } from "@/features/home/use-history";
import { writeHistory } from "@/lib/storage";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function QuizPage() {
  const router = useRouter();
  const session = useSession();

  useEffect(() => {
    if (!session.hydrated) return;
    if (!session.quiz || !session.attempt) router.replace("/");
  }, [session.hydrated, session.quiz, session.attempt, router]);

  if (!session.hydrated || !session.quiz || !session.attempt) {
    return <div className="h-full bg-page" />;
  }

  if (session.attempt.phase === "done") {
    return (
      <ResultScreen
        quiz={session.quiz}
        attempt={session.attempt}
        onRetryWrong={() => session.dispatch({ type: "retry", now: Date.now() })}
        onReview={() => router.push("/review")}
        onRestart={() => {
          session.reset();
          router.push("/");
        }}
      />
    );
  }

  return (
    <QuizScreen
      attempt={session.attempt}
      onSelect={(answer) => session.dispatch({ type: "select", answer })}
      onConfirm={() => session.dispatch({ type: "confirm" })}
      onContinue={() => {
        const attempt = session.attempt;
        const quiz = session.quiz;
        if (
          attempt &&
          quiz &&
          attempt.phase === "feedback" &&
          attempt.index >= attempt.questions.length - 1
        ) {
          writeHistory(window.localStorage, {
            id: `${attempt.startedAt}-${quiz.title || "quiz"}`,
            title: quiz.title || "퀴즈",
            subject: quiz.subject,
            createdAt: attempt.startedAt,
            elapsedMs: Math.max(0, Date.now() - attempt.startedAt),
            questions: attempt.questions,
            records: attempt.records,
          });
          refreshHistory();
        }
        session.dispatch({ type: "next", now: Date.now() });
      }}
      onQuit={() => {
        session.reset();
        router.push("/");
      }}
    />
  );
}
