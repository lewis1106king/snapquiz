"use client";

import { IconButton } from "@/components/ui/button";
import { X } from "lucide-react";
import { useEffect, useState } from "react";

const STAGES = ["사진을 읽고 있어요", "중요한 내용을 찾고 있어요", "문제를 만들고 있어요"] as const;

export function GeneratingScreen({
  thumbnail,
  onCancel,
}: {
  thumbnail: string;
  onCancel: () => void;
}) {
  const [stage, setStage] = useState(0);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timers = [
      window.setTimeout(() => setStage(1), 1800),
      window.setTimeout(() => setStage(2), 3600),
      window.setTimeout(() => setSlow(true), 8000),
    ];
    return () => {
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, []);

  return (
    <div className="relative flex h-full flex-col bg-page">
      <header className="flex justify-end px-3 pt-[max(8px,env(safe-area-inset-top))]">
        <IconButton label="만들기 취소" onClick={onCancel}>
          <X aria-hidden="true" size={24} strokeWidth={2} />
        </IconButton>
      </header>
      <div className="flex flex-1 flex-col items-center justify-center px-6 pb-16">
        <div className="relative h-48 w-36 overflow-hidden rounded-lg border border-line shadow-card">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thumbnail} alt="" className="h-full w-full object-cover" />
          <div className="scan-line pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-transparent via-brand/50 to-transparent" />
        </div>
        <p
          key={STAGES[stage]}
          aria-live="polite"
          className="stage-line mt-8 text-center text-t4 text-ink"
        >
          {STAGES[stage]}
        </p>
        {slow ? (
          <p className="mt-3 text-center text-t6 text-secondary">
            조금만 기다려 주세요. 손글씨는 조금 더 걸릴 수 있어요
          </p>
        ) : (
          <p className="mt-3 text-center text-t6 text-tertiary">사진을 저장하지 않아요</p>
        )}
      </div>
    </div>
  );
}
