"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["/dashboard", "Overview"],
  ["/dashboard/saved", "Saved"],
  ["/dashboard/alerts", "Alerts"],
  ["/dashboard/notifications", "Notifications"],
  ["/dashboard/preferences", "Preferences"],
  ["/organization", "Organizations"],
  ["/account", "Account"],
];

export function SectionNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Dashboard">
      <ul className="flex gap-x-5 overflow-x-auto border-b border-line lg:flex-col lg:border-b-0">
        {links.map(([href, label]) => {
          const current = href === "/dashboard" ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={`block border-b-3 py-2.5 lg:border-b-0 lg:border-l-3 lg:pl-4 ${
                  current
                    ? "border-brand font-semibold text-brand"
                    : "border-transparent hover:text-brand hover:underline"
                }`}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
