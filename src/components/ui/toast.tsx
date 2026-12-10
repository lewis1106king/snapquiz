export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="pointer-events-none absolute inset-x-5 top-[max(12px,env(safe-area-inset-top))] z-30 flex justify-center">
      <p
        role="status"
        aria-live="polite"
        className="rounded-full bg-ink px-4 py-3 text-center text-t7 text-white shadow-card"
      >
        {message}
      </p>
    </div>
  );
}
