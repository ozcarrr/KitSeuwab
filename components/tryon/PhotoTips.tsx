export const PHOTO_TIPS = [
  "Exactly one adult in the photo",
  "Face visible, standing full-length, facing the camera",
  "Plain background and good light",
  "JPEG or PNG, up to 4 MB",
];

export function PhotoTips({ className = "" }: { className?: string }) {
  return (
    <ul className={`grid gap-1.5 text-sm text-ink-soft ${className}`}>
      {PHOTO_TIPS.map((t) => (
        <li key={t} className="flex gap-2">
          <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden="true" focusable="false">
            <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {t}
        </li>
      ))}
    </ul>
  );
}
