export default function Spinner({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`animate-spin ${className}`}
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" opacity="0.25" />
      <path
        d="M22 12a10 10 0 0 1-10 10"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Full-cover overlay with a spinner — place inside a `relative` container. */
export function ProcessingOverlay({ label = "Processing…" }: { label?: string }) {
  return (
    <div className="absolute inset-0 z-10 grid place-items-center rounded-[inherit] bg-[var(--surface)]/70 backdrop-blur-sm">
      <div className="flex items-center gap-2 text-sm font-medium text-[var(--fg)]">
        <Spinner className="text-[var(--brand)]" />
        {label}
      </div>
    </div>
  );
}
