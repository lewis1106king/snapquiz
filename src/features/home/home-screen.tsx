"use client";

import { Button } from "@/components/ui/button";
import { useHistory } from "@/features/home/use-history";
import { formatWhen } from "@/lib/format";
import { historyScore, type StoredAttempt } from "@/lib/storage";
import { Camera, ImagePlus } from "lucide-react";

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#1B64DA" />
        <circle cx="16" cy="16" r="7" fill="none" stroke="white" strokeWidth="2" />
        <circle cx="16" cy="16" r="2.4" fill="white" />
      </svg>
      <span className="text-t5 font-semibold text-ink">찍퀴</span>
    </div>
  );
}

function StudyIllustration() {
  return (
    <div className="rise-once relative mx-auto mt-8 h-44 w-full max-w-[280px]" aria-hidden="true">
      <div className="absolute top-3 left-4 h-36 w-44 overflow-hidden rounded-lg border border-line bg-page shadow-card">
        <div className="mx-4 mt-4 h-2 w-20 rounded-full bg-brand-tint" />
        <div className="mx-4 mt-4 h-2 rounded-full bg-subtle" />
        <div className="mx-4 mt-2 h-2 w-4/5 rounded-full bg-subtle" />
        <div className="mx-4 mt-2 h-2 w-3/5 rounded-full bg-subtle" />
        <div className="mx-4 mt-2 h-2 w-2/3 rounded-full bg-subtle" />
        <div className="scan-once pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-transparent via-brand/25 to-transparent" />
      </div>
      <div className="absolute top-8 right-3 h-[132px] w-[92px] rounded-[20px] border-2 border-ink bg-page shadow-card">
        <div className="mx-auto mt-2 h-1 w-8 rounded-full bg-line" />
        <div className="mx-2 mt-3 h-16 rounded-md bg-subtle" />
        <div className="mx-auto mt-3 size-3 rounded-full border-2 border-ink" />
      </div>
    </div>
  );
}

export function HomeScreen({
  notice,
  onCamera,
  onAlbum,
  onSample,
  onHistory,
}: {
  notice: string | null;
  onCamera: () => void;
  onAlbum: () => void;
  onSample: (id: "math" | "science") => void;
  onHistory: (item: StoredAttempt) => void;
}) {
  const historyState = useHistory();
  const history = historyState.items;
  const now = historyState.now;
  return (
    <div className="h-full overflow-y-auto px-5 pt-[max(20px,env(safe-area-inset-top))] pb-8">
      <Logo />
      <h1 className="mt-8 text-t1 whitespace-pre-line text-ink">{"사진 한 장이면\n퀴즈가 돼요"}</h1>
      <p className="mt-3 text-t5 text-secondary">
        교과서나 필기를 찍으면 AI가 문제를 만들어 드려요
      </p>
      <StudyIllustration />
      <div className="mt-8 flex flex-col gap-3">
        <Button onClick={onCamera}>
          <Camera aria-hidden="true" size={20} strokeWidth={2} />
          사진 찍기
        </Button>
        <Button variant="secondary" onClick={onAlbum}>
          <ImagePlus aria-hidden="true" size={20} strokeWidth={2} />
          앨범에서 고르기
        </Button>
        <Button variant="text" onClick={() => onSample("math")}>
          예시 페이지로 체험하기
        </Button>
        <Button variant="text" onClick={() => onSample("science")}>
          광합성 노트 예시
        </Button>
      </div>
      {notice ? (
        <p role="status" className="mt-4 text-center text-t6 text-wrong">
          {notice}
        </p>
      ) : null}
      <p className="mt-6 text-center text-t7 text-tertiary">
        사진은 문제를 만드는 데만 쓰고 저장하지 않아요
      </p>
      <p className="mt-2 text-center text-t7 text-tertiary">
        무료 AI를 쓸 때는 이름 같은 개인정보가 보이지 않게 찍어 주세요
      </p>
      {history.length > 0 ? (
        <section className="mt-8" aria-labelledby="recent-heading">
          <h2 id="recent-heading" className="text-t4 text-ink">
            최근 퀴즈
          </h2>
          <ul className="mt-3 flex flex-col gap-2">
            {history.map((item) => {
              const score = historyScore(item);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onHistory(item)}
                    className="pressable flex min-h-16 w-full items-center justify-between rounded-lg border border-line bg-page px-4 py-3 text-left shadow-card"
                  >
                    <span>
                      <span className="block text-t5 font-semibold text-ink">{item.title}</span>
                      <span className="mt-1 block text-t7 text-tertiary">
                        {item.subject ? `${item.subject} · ` : ""}
                        {formatWhen(item.createdAt, now)}
                      </span>
                    </span>
                    <span className="text-t5 font-semibold text-ink">
                      {score.correct}/{score.total}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
