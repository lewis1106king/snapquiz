"use client";

import { ReviewScreen } from "@/features/review/review-screen";
import { useSession } from "@/features/session/session-provider";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function ReviewPage() {
  const router = useRouter();
  const session = useSession();

  useEffect(() => {
    if (!session.hydrated) return;
    if (!session.quiz || !session.attempt) router.replace("/");
  }, [session.hydrated, session.quiz, session.attempt, router]);

  if (!session.hydrated || !session.quiz || !session.attempt) {
    return <div className="h-full bg-page" />;
  }

  return (
    <ReviewScreen
      quiz={session.quiz}
      questions={session.attempt.questions}
      records={session.attempt.records}
      thumbnail={session.thumbnail}
      onClose={() => router.push(session.attempt?.phase === "done" ? "/quiz" : "/")}
      onRetryWrong={() => {
        session.dispatch({ type: "retry", now: Date.now() });
        router.push("/quiz");
      }}
      onRetryAll={() => {
        if (!session.quiz) return;
        session.startAttempt(session.quiz.questions);
        router.push("/quiz");
      }}
    />
  );
}
