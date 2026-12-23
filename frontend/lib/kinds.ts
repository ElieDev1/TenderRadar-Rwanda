/** Labels for one listing, and the kinds that have their own page. */
const singular: Record<string, string> = {
  tender: "Tender",
  job: "Job",
  internship: "Internship",
  scholarship: "Scholarship",
  grant: "Grant",
  fellowship: "Fellowship",
  competition: "Competition",
  business: "Business opportunity",
};

/** A kind added in the backend still gets a readable label before it is listed here. */
export function kindLabel(kind: string) {
  return singular[kind] ?? kind.charAt(0).toUpperCase() + kind.slice(1).replaceAll("_", " ");
}

export const kindPages = {
  tender: { path: "/tenders", title: "Tenders" },
  job: { path: "/jobs", title: "Jobs" },
  scholarship: { path: "/scholarships", title: "Scholarships" },
  grant: { path: "/grants", title: "Grants and funding" },
  internship: { path: "/internships", title: "Internships" },
} as const;

export function kindPath(kind: string) {
  return kind in kindPages
    ? kindPages[kind as keyof typeof kindPages].path
    : `/opportunities?kind=${kind}`;
}
