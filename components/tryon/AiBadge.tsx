/** Permanent "AI-generated" label shown on every try-on result image. */
export function AiBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-ink/90 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-paper shadow-sm ${className}`}
    >
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-mustard" aria-hidden="true" focusable="false">
        <path
          fill="currentColor"
          d="M8 0l1.6 4.8L14.4 6.4 9.6 8 8 12.8 6.4 8 1.6 6.4l4.8-1.6zM13 10.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"
        />
      </svg>
      AI-generated
    </span>
  );
}
