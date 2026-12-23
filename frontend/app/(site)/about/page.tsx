import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "About" };

const sections = [
  [
    "What we do",
    "TenderRadar brings tenders, jobs, scholarships, grants, internships and similar opportunities together in one place, starting with Rwanda. Each listing sets out who can apply, what to submit and when it closes.",
  ],
  [
    "Where listings come from",
    "Every listing comes from an original notice we link to, or from the organization itself. A person reviews each one before it is published.",
  ],
  [
    "When information is missing",
    "Some notices leave out a value, a deadline or a requirement. We say that it is not stated. We do not estimate it.",
  ],
  [
    "What “verified” means",
    "A verified listing has been checked against its source. A verified organization is one whose identity we have confirmed. Everything else is marked as not verified.",
  ],
  [
    "Independence",
    "TenderRadar is not part of the Government of Rwanda. The issuing organization makes every decision about an application, and its original notice always takes priority over ours.",
  ],
];

export default function AboutPage() {
  return (
    <div className="page-width pt-12">
      <h1 className="text-3xl font-bold tracking-tight">About TenderRadar</h1>
      <div className="mt-8 divide-y divide-line border-y border-line">
        {sections.map(([title, text]) => (
          <section key={title} className="grid gap-x-16 gap-y-2 py-6 md:grid-cols-[1fr_2fr]">
            <h2 className="text-xl font-bold">{title}</h2>
            <p className="max-w-prose">{text}</p>
          </section>
        ))}
      </div>
      <ButtonLink href="/opportunities" className="mt-8">
        See all opportunities
      </ButtonLink>
    </div>
  );
}
