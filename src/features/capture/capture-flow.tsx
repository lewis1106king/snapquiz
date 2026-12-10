"use client";

import { NoticeSheet } from "@/components/ui/notice-sheet";
import { GeneratingScreen } from "@/features/generation/generating-screen";
import { delay, GenerateError, requestQuiz } from "@/features/generation/request-quiz";
import { HomeScreen } from "@/features/home/home-screen";
import { useSession } from "@/features/session/session-provider";
import { CropScreen, initialCrop } from "@/features/upload/crop-screen";
import { PreviewScreen } from "@/features/quiz/preview-screen";
import type { Question, QuestionType, Quiz } from "@/lib/ai/schema";
import type { RelCrop } from "@/lib/crop";
import { encodeImage, ImagePrepareError, inspectImage } from "@/lib/image";
import type { StoredAttempt } from "@/lib/storage";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type View = "home" | "crop" | "generating" | "preview";

type Draft = {
  file: File;
  previewUrl: string;
  width: number;
  height: number;
  blurry: boolean;
  sampleId?: "math" | "science";
};

type Prepared = {
  base64: string;
  mediaType: "image/jpeg" | "image/webp";
  dataUrl: string;
  sampleId?: "math" | "science";
};

type FlowError = {
  title: string;
  message: string;
  actionLabel: string;
  action: "retry" | "retake";
};

export function CaptureFlow() {
  const router = useRouter();
  const session = useSession();
  const cameraRef = useRef<HTMLInputElement>(null);
  const albumRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<View>("home");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [crop, setCrop] = useState<RelCrop>(initialCrop());
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [kept, setKept] = useState<Question[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [flowError, setFlowError] = useState<FlowError | null>(null);
  const [busy, setBusy] = useState(false);
  const [job, setJob] = useState(0);
  const jobRef = useRef(0);
  const preparedRef = useRef<Prepared | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      if (draft?.previewUrl.startsWith("blob:")) URL.revokeObjectURL(draft.previewUrl);
    };
  }, [draft]);

  useEffect(() => {
    const payload = preparedRef.current;
    if (job === 0 || !payload) return;
    const controller = new AbortController();
    abortRef.current = controller;
    const currentJob = job;
    const started = performance.now();
    const options = session.options;
    void (async () => {
      try {
        const result = await requestQuiz(
          {
            imageBase64: payload.base64,
            mediaType: payload.mediaType,
            count: options.count,
            types: options.types,
            sampleId: payload.sampleId,
          },
          controller.signal,
        );
        if (result.mode === "demo") {
          const remain = 1500 - (performance.now() - started);
          if (remain > 0) await delay(remain, controller.signal);
        }
        if (jobRef.current !== currentJob) return;
        if (!result.quiz.readable || result.quiz.questions.length === 0) {
          setFlowError({
            title: "글자를 찾지 못했어요",
            message: "글자가 잘 보이게 다시 찍어 주세요",
            actionLabel: "다시 찍기",
            action: "retake",
          });
          setView("crop");
          return;
        }
        if (result.mode === "demo") session.showToast("지금은 예시 문제로 보여 드려요");
        session.setQuiz(result.quiz);
        session.setMode(result.mode);
        session.setThumbnail(payload.dataUrl);
        setKept(result.quiz.questions);
        setView("preview");
      } catch (error) {
        if (jobRef.current !== currentJob) return;
        if (error instanceof GenerateError && error.code === "aborted") return;
        const code = error instanceof GenerateError ? error.code : "network";
        if (code === "network") {
          setFlowError({
            title: "연결을 확인해야 해요",
            message: "인터넷 연결을 확인하고 다시 시도해 주세요",
            actionLabel: "다시 시도",
            action: "retry",
          });
        } else if (code === "unsupported") {
          setFlowError({
            title: "이 파일은 쓸 수 없어요",
            message: "JPG, PNG, WEBP 사진을 올려 주세요",
            actionLabel: "다시 고르기",
            action: "retake",
          });
        } else {
          setFlowError({
            title: "사진을 열 수 없어요",
            message: "이 사진은 열 수 없어요. 다른 사진을 골라 주세요",
            actionLabel: "다시 고르기",
            action: "retake",
          });
        }
        setView("crop");
      }
    })();
    return () => controller.abort();
    // job이 바뀔 때만 요청해요. 세션이 갱신될 때마다 다시 부르면 요청이 끊겨요.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job]);

  async function acceptFile(file: File | undefined, sampleId?: "math" | "science") {
    if (!file) return;
    setNotice(null);
    try {
      const inspected = await inspectImage(file);
      setDraft({ file, sampleId, ...inspected });
      setCrop(initialCrop());
      setView("crop");
    } catch (error) {
      const code = error instanceof ImagePrepareError ? error.code : "decode";
      setNotice(
        code === "unsupported"
          ? "JPG, PNG, WEBP 사진을 올려 주세요"
          : "이 사진은 열 수 없어요. 다른 사진을 골라 주세요",
      );
      setView("home");
    }
  }

  async function openSample(id: "math" | "science") {
    setNotice(null);
    try {
      const response = await fetch(
        id === "math" ? "/samples/sets.png" : "/samples/photosynthesis.png",
      );
      if (!response.ok) throw new Error("sample");
      const blob = await response.blob();
      await acceptFile(new File([blob], `${id}.png`, { type: "image/png" }), id);
    } catch {
      setNotice("예시 페이지를 열지 못했어요. 잠시 후 다시 시도해 주세요");
    }
  }

  function toggleType(type: QuestionType) {
    const current = session.options.types;
    if (current.includes(type) && current.length === 1) return;
    const types = current.includes(type)
      ? current.filter((item) => item !== type)
      : [...current, type];
    session.setOptions({ ...session.options, types });
  }

  async function createQuestions() {
    if (!draft || busy) return;
    setBusy(true);
    setFlowError(null);
    try {
      const encoded = await encodeImage(draft.file, crop);
      const next = { ...encoded, sampleId: draft.sampleId };
      preparedRef.current = next;
      setPrepared(next);
      setView("generating");
      const nextJob = jobRef.current + 1;
      jobRef.current = nextJob;
      setJob(nextJob);
    } catch {
      setFlowError({
        title: "사진을 열 수 없어요",
        message: "이 사진은 열 수 없어요. 다른 사진을 골라 주세요",
        actionLabel: "다시 고르기",
        action: "retake",
      });
    } finally {
      setBusy(false);
    }
  }

  function cancelGenerate() {
    jobRef.current += 1;
    abortRef.current?.abort();
    setView("crop");
  }

  function openHistory(item: StoredAttempt) {
    const quiz: Quiz = {
      readable: true,
      title: item.title,
      subject: item.subject,
      questions: item.questions,
    };
    session.restoreFinished(quiz, {
      questions: item.questions,
      index: Math.max(0, item.questions.length - 1),
      phase: "done",
      selected: null,
      records: item.records,
      startedAt: item.createdAt,
      finishedAt: item.createdAt + item.elapsedMs,
    });
    router.push("/review");
  }

  return (
    <div className="relative h-full min-h-0">
      <input
        ref={cameraRef}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/*"
        capture="environment"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          void acceptFile(file);
        }}
      />
      <input
        ref={albumRef}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          void acceptFile(file);
        }}
      />
      {view === "home" ? (
        <HomeScreen
          notice={notice}
          onCamera={() => cameraRef.current?.click()}
          onAlbum={() => albumRef.current?.click()}
          onSample={(id) => void openSample(id)}
          onHistory={openHistory}
        />
      ) : null}
      {view === "crop" && draft ? (
        <CropScreen
          previewUrl={draft.previewUrl}
          width={draft.width}
          height={draft.height}
          crop={crop}
          onCrop={setCrop}
          count={session.options.count}
          types={session.options.types}
          onCount={(count) => session.setOptions({ ...session.options, count })}
          onToggleType={toggleType}
          blurry={draft.blurry}
          busy={busy}
          onClose={() => setView("home")}
          onRetake={() => albumRef.current?.click()}
          onCreate={() => void createQuestions()}
        />
      ) : null}
      {view === "generating" && prepared ? (
        <GeneratingScreen thumbnail={prepared.dataUrl} onCancel={cancelGenerate} />
      ) : null}
      {view === "preview" && session.quiz ? (
        <PreviewScreen
          quiz={session.quiz}
          questions={kept}
          onDelete={(id) => setKept((current) => current.filter((question) => question.id !== id))}
          onStart={() => {
            if (!session.quiz || kept.length === 0) return;
            const next = { ...session.quiz, questions: kept };
            session.dismissToast();
            session.setQuiz(next);
            session.startAttempt(kept);
            router.push("/quiz");
          }}
        />
      ) : null}
      {flowError ? (
        <NoticeSheet
          title={flowError.title}
          message={flowError.message}
          actionLabel={flowError.actionLabel}
          onAction={() => {
            const action = flowError.action;
            setFlowError(null);
            if (action === "retry") void createQuestions();
            else albumRef.current?.click();
          }}
        />
      ) : null}
    </div>
  );
}
