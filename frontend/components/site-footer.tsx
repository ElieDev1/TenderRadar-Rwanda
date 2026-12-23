import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-surface-sunken">
      <div className="page-width py-8 text-sm text-ink-muted">
        <p className="font-semibold text-ink">TenderRadar Rwanda</p>
        <p className="mt-1 max-w-prose">
          TenderRadar is an independent service and is not part of the Government of Rwanda. Always
          check the original notice before you apply.
        </p>
        <nav aria-label="Footer" className="mt-4 flex gap-6">
          <Link href="/organizations" className="font-semibold text-ink underline">
            Organizations
          </Link>
          <Link href="/about" className="font-semibold text-ink underline">
            About
          </Link>
          <Link href="/contact" className="font-semibold text-ink underline">
            Contact
          </Link>
        </nav>
      </div>
    </footer>
  );
}
