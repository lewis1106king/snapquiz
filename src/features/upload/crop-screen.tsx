"use client";

import { Button, IconButton } from "@/components/ui/button";
import { clampCrop, DEFAULT_CROP, moveCrop, type CropHandle, type RelCrop } from "@/lib/crop";
import { cn } from "@/lib/cn";
import type { QuestionType } from "@/lib/ai/schema";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const HANDLES: Array<{ id: CropHandle; label: string; className: string }> = [
  {
    id: "nw",
    label: "왼쪽 위 모서리",
    className: "left-0 top-0 -translate-x-1/2 -translate-y-1/2",
  },
  {
    id: "ne",
    label: "오른쪽 위 모서리",
    className: "right-0 top-0 translate-x-1/2 -translate-y-1/2",
  },
  {
    id: "sw",
    label: "왼쪽 아래 모서리",
    className: "bottom-0 left-0 -translate-x-1/2 translate-y-1/2",
  },
  {
    id: "se",
    label: "오른쪽 아래 모서리",
    className: "right-0 bottom-0 translate-x-1/2 translate-y-1/2",
  },
];

export function CropScreen({
  previewUrl,
  width,
  height,
  crop,
  onCrop,
  count,
  types,
  onCount,
  onToggleType,
  blurry,
  busy,
  onClose,
  onRetake,
  onCreate,
}: {
  previewUrl: string;
  width: number;
  height: number;
  crop: RelCrop;
  onCrop: (crop: RelCrop) => void;
  count: 5 | 10;
  types: QuestionType[];
  onCount: (count: 5 | 10) => void;
  onToggleType: (type: QuestionType) => void;
  blurry: boolean;
  busy: boolean;
  onClose: () => void;
  onRetake: () => void;
  onCreate: () => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [fitted, setFitted] = useState({ width: 0, height: 0 });
  const drag = useRef<{
    pointerId: number;
    handle: CropHandle;
    x: number;
    y: number;
    crop: RelCrop;
  } | null>(null);

  useEffect(() => {
    const node = frameRef.current;
    if (!node || width === 0 || height === 0) return;
    const measure = () => {
      const bounds = node.getBoundingClientRect();
      const scale = Math.min(bounds.width / width, bounds.height / height);
      setFitted({ width: Math.max(1, width * scale), height: Math.max(1, height * scale) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [width, height]);

  function begin(event: React.PointerEvent, handle: CropHandle) {
    if (fitted.width === 0) return;
    event.preventDefault();
    frameRef.current?.setPointerCapture(event.pointerId);
    drag.current = {
      pointerId: event.pointerId,
      handle,
      x: event.clientX,
      y: event.clientY,
      crop,
    };
  }

  function pointerMove(event: React.PointerEvent) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId || fitted.width === 0) return;
    const dx = (event.clientX - current.x) / fitted.width;
    const dy = (event.clientY - current.y) / fitted.height;
    onCrop(moveCrop(current.crop, current.handle, dx, dy));
  }

  function nudge(handle: CropHandle, key: string) {
    const step = 0.02;
    const dx = key === "ArrowLeft" ? -step : key === "ArrowRight" ? step : 0;
    const dy = key === "ArrowUp" ? -step : key === "ArrowDown" ? step : 0;
    if (!dx && !dy) return;
    onCrop(moveCrop(crop, handle, dx, dy));
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-ink text-white">
      <header className="flex items-center justify-between px-3 pt-[max(8px,env(safe-area-inset-top))]">
        <IconButton label="닫기" onClick={onClose} className="text-white">
          <X aria-hidden="true" size={24} strokeWidth={2} />
        </IconButton>
        <button
          type="button"
          onClick={onRetake}
          className="pressable min-h-12 px-3 text-t5 font-semibold"
        >
          다시 찍기
        </button>
      </header>
      <h1 className="sr-only">사진 확인</h1>
      <div
        className="relative min-h-0 flex-1 overflow-hidden"
        ref={frameRef}
        onPointerMove={pointerMove}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
      >
        <div
          className="absolute top-1/2 left-1/2 overflow-hidden"
          style={{
            width: fitted.width || "100%",
            height: fitted.height || "100%",
            transform: "translate(-50%, -50%)",
          }}
        >
          {/* 사용자가 고른 사진이라 next/image로 최적화할 주소가 없어요. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={previewUrl} alt="선택한 학습 자료" className="h-full w-full object-cover" />
          <div
            className="absolute border-2 border-white"
            style={{
              left: `${crop.x * 100}%`,
              top: `${crop.y * 100}%`,
              width: `${crop.w * 100}%`,
              height: `${crop.h * 100}%`,
              boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.55)",
            }}
            onPointerDown={(event) => begin(event, "move")}
          >
            <span className="sr-only">
              자를 영역. 안쪽을 끌면 이동하고, 모서리를 끌면 크기가 바뀌어요.
            </span>
            {HANDLES.map((handle) => (
              <button
                key={handle.id}
                type="button"
                aria-label={handle.label}
                className={cn("absolute z-10 size-11", handle.className)}
                onPointerDown={(event) => {
                  event.stopPropagation();
                  begin(event, handle.id);
                }}
                onKeyDown={(event) => {
                  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key))
                    return;
                  event.preventDefault();
                  nudge(handle.id, event.key);
                }}
              >
                <span className="mx-auto block size-4 rounded-full border-2 border-ink bg-white" />
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="rounded-t-xl bg-page px-5 pt-4 text-ink pb-[max(16px,env(safe-area-inset-bottom))]">
        {blurry ? (
          <p role="status" className="mb-3 text-t6 text-secondary">
            사진이 조금 흐려요. 문제가 틀릴 수 있어요
          </p>
        ) : null}
        <div className="flex items-center justify-between gap-3">
          <span className="text-t7 text-secondary" id="count-label">
            문제 수
          </span>
          <div
            role="radiogroup"
            aria-labelledby="count-label"
            className="grid w-36 grid-cols-2 rounded-md bg-subtle p-1"
          >
            {[5, 10].map((value) => {
              const selected = count === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onCount(value as 5 | 10)}
                  className={cn(
                    "pressable min-h-11 rounded-sm text-t7",
                    selected ? "bg-page font-semibold text-ink shadow-card" : "text-secondary",
                  )}
                >
                  {value}
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-3 flex gap-2" role="group" aria-label="문제 유형">
          {(
            [
              ["multiple_choice", "객관식"],
              ["ox", "OX"],
              ["fill_blank", "빈칸"],
            ] as const
          ).map(([type, label]) => {
            const pressed = types.includes(type);
            return (
              <button
                key={type}
                type="button"
                aria-pressed={pressed}
                onClick={() => onToggleType(type)}
                className={cn(
                  "pressable min-h-12 flex-1 rounded-md border text-t7",
                  pressed
                    ? "border-brand-strong bg-brand-tint text-ink"
                    : "border-line bg-page text-secondary",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
        <Button className="mt-4" onClick={onCreate} disabled={busy || types.length === 0}>
          {blurry ? "그래도 만들기" : "문제 만들기"}
        </Button>
      </div>
    </div>
  );
}

export function initialCrop(): RelCrop {
  return clampCrop(DEFAULT_CROP);
}
