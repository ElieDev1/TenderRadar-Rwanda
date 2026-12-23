import Link from "next/link";
import { PAGE_SIZE } from "@/lib/opportunities";

/** Previous and next links for a paginated list. `query` holds the parameters to keep. */
export function PageLinks({
  path,
  query = {},
  current,
  count,
}: {
  path: string;
  query?: Record<string, string>;
  current: number;
  count: number;
}) {
  const pages = Math.ceil(count / PAGE_SIZE);
  if (pages <= 1) return null;
  const href = (page: number) =>
    `${path}?${new URLSearchParams({ ...query, page: String(page) })}`;
  const link = "font-semibold text-brand underline";
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between">
      {current > 1 ? <Link href={href(current - 1)} className={link}>Previous page</Link> : <span />}
      <p>
        Page {current} of {pages}
      </p>
      {current < pages ? <Link href={href(current + 1)} className={link}>Next page</Link> : <span />}
    </nav>
  );
}

export function pageNumber(value: string | string[] | undefined) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}
