import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
      <svg viewBox="0 0 28 28" className="size-7 text-brand" aria-hidden>
        <rect width="28" height="28" rx="4" fill="currentColor" />
        <path
          d="M7 21a14 14 0 0 1 14-14M12 21a9 9 0 0 1 9-9"
          fill="none"
          stroke="#fff"
          strokeWidth="2.25"
          strokeLinecap="round"
        />
        <circle cx="19.5" cy="19.5" r="2.25" fill="#fff" />
      </svg>
      <span>
        TenderRadar <span className="font-normal text-ink-muted">Rwanda</span>
      </span>
    </Link>
  );
}
