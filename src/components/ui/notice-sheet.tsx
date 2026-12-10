"use client";

import { Button } from "@/components/ui/button";
import { useEffect, useRef } from "react";

export function NoticeSheet({
  title,
  message,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}: {
  title: string;
  message: string;
  actionLabel: string;
  onAction: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}) {
  const actionRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    actionRef.current?.focus();
  }, []);

  return (
    <div className="absolute inset-0 z-20 flex items-end bg-ink/40">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="notice-title"
        aria-describedby="notice-message"
        className="w-full rounded-t-xl bg-page px-5 pt-5 shadow-sheet pb-[max(16px,env(safe-area-inset-bottom))]"
      >
        <h2 id="notice-title" className="text-t4 text-ink">
          {title}
        </h2>
        <p id="notice-message" className="mt-2 text-t6 text-secondary">
          {message}
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <Button ref={actionRef} onClick={onAction}>
            {actionLabel}
          </Button>
          {secondaryLabel && onSecondary ? (
            <Button variant="secondary" onClick={onSecondary}>
              {secondaryLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
