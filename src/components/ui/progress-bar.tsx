export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const safeMax = Math.max(1, max);
  const ratio = Math.min(1, Math.max(0, value / safeMax));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={safeMax}
      aria-valuenow={Math.min(safeMax, Math.max(1, value))}
      className="h-2 overflow-hidden rounded-full bg-subtle"
    >
      <div
        className="bar-fill h-full w-full bg-brand-strong"
        style={{ transform: `scaleX(${ratio})` }}
      />
    </div>
  );
}
