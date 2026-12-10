"use client";

import { Toast } from "@/components/ui/toast";
import { createAttempt, reduceAttempt, type AttemptAction } from "@/features/quiz/reducer";
import {
  AttemptSchema,
  QuestionTypeSchema,
  QuizSchema,
  type AttemptState,
  type Question,
  type Quiz,
} from "@/lib/ai/schema";
import { SESSION_KEY } from "@/lib/storage";
import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import { z } from "zod";

export type GenerateOptions = {
  count: 5 | 10;
  types: Array<"multiple_choice" | "ox" | "fill_blank">;
};

const defaultOptions: GenerateOptions = {
  count: 5,
  types: ["multiple_choice", "ox", "fill_blank"],
};

const PersistedSchema = z.object({
  quiz: QuizSchema.nullable(),
  attempt: AttemptSchema.nullable(),
  mode: z.enum(["live", "demo"]).nullable(),
  options: z.object({
    count: z.union([z.literal(5), z.literal(10)]),
    types: z.array(QuestionTypeSchema).min(1),
  }),
});

type SessionData = {
  hydrated: boolean;
  options: GenerateOptions;
  quiz: Quiz | null;
  mode: "live" | "demo" | null;
  attempt: AttemptState | null;
  thumbnail: string | null;
  toast: string | null;
};

const serverData: SessionData = {
  hydrated: false,
  options: defaultOptions,
  quiz: null,
  mode: null,
  attempt: null,
  thumbnail: null,
  toast: null,
};

let current: SessionData = serverData;
let hydrated = false;
const listeners = new Set<() => void>();
let toastTimer = 0;

function persist(data: SessionData) {
  sessionStorage.setItem(
    SESSION_KEY,
    JSON.stringify({
      quiz: data.quiz,
      attempt: data.attempt,
      mode: data.mode,
      options: data.options,
    }),
  );
}

function commit(patch: Partial<SessionData>) {
  current = { ...current, ...patch };
  if (hydrated) persist(current);
  for (const listener of listeners) listener();
}

function hydrateFromStorage() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = PersistedSchema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        current = {
          ...current,
          ...parsed.data,
          hydrated: true,
          thumbnail: null,
          toast: null,
        };
        return;
      }
    }
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
  }
  current = { ...serverData, hydrated: true };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!hydrated && typeof window !== "undefined") {
    queueMicrotask(() => {
      hydrateFromStorage();
      listener();
    });
  }
  return () => listeners.delete(listener);
}

function getSnapshot(): SessionData {
  return current;
}

function dispatch(action: AttemptAction) {
  if (!current.attempt) return;
  commit({ attempt: reduceAttempt(current.attempt, action) });
}

function showToast(message: string) {
  commit({ toast: message });
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    commit({ toast: null });
  }, 3200);
}

function dismissToast() {
  window.clearTimeout(toastTimer);
  if (current.toast) commit({ toast: null });
}

type SessionValue = SessionData & {
  setOptions: (options: GenerateOptions) => void;
  setQuiz: (quiz: Quiz | null) => void;
  setMode: (mode: "live" | "demo" | null) => void;
  setThumbnail: (thumbnail: string | null) => void;
  dispatch: (action: AttemptAction) => void;
  startAttempt: (questions: Question[]) => void;
  restoreFinished: (quiz: Quiz, attempt: AttemptState) => void;
  reset: () => void;
  showToast: (message: string) => void;
  dismissToast: () => void;
};

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => serverData);
  const value = useMemo<SessionValue>(
    () => ({
      ...snapshot,
      setOptions: (options) => commit({ options }),
      setQuiz: (quiz) => commit({ quiz }),
      setMode: (mode) => commit({ mode }),
      setThumbnail: (thumbnail) => commit({ thumbnail }),
      dispatch,
      startAttempt: (questions) => commit({ attempt: createAttempt(questions, Date.now()) }),
      restoreFinished: (quiz, attempt) => commit({ quiz, attempt, mode: "demo" }),
      reset: () => commit({ quiz: null, attempt: null, mode: null, thumbnail: null }),
      showToast,
      dismissToast,
    }),
    [snapshot],
  );

  return (
    <SessionContext.Provider value={value}>
      <div className="relative mx-auto flex h-dvh w-full max-w-[480px] flex-col overflow-hidden bg-page md:my-6 md:h-[calc(100dvh-48px)] md:rounded-[28px] md:shadow-[0_12px_40px_rgba(25,31,40,0.08)]">
        {children}
        <Toast message={snapshot.toast} />
      </div>
    </SessionContext.Provider>
  );
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error("세션을 찾을 수 없어요");
  return value;
}
