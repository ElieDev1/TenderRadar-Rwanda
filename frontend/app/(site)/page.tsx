import { ButtonLink } from "@/components/ui/button";

const categories = [
  ["Government tenders", "Public procurement by ministries, districts and agencies"],
  ["Private-sector tenders", "Supply, works and service contracts from companies"],
  ["International tenders", "Cross-border procurement open to Rwandan bidders"],
  ["Business opportunities", "Partnerships, expressions of interest and concessions"],
  ["Grants and funding", "Programme funding for businesses, NGOs and researchers"],
  ["Scholarships", "Undergraduate, postgraduate and short-course awards"],
  ["Jobs", "Vacancies in the public, private and NGO sectors"],
  ["Internships", "Placements for students and recent graduates"],
  ["Fellowships and competitions", "Time-limited programmes, prizes and challenges"],
  ["NGO opportunities", "Calls from NGOs and international organizations"],
];

const noticeFields = [
  ["Who issued it", "The organization behind the notice, and whether we have verified it."],
  ["Who can apply", "Eligibility rules, registration requirements and experience."],
  ["What to submit", "Required documents and how to send them."],
  ["When it closes", "The submission deadline in Kigali time."],
  ["Where it came from", "A link to the original notice, so you can check it yourself."],
];

export default function HomePage() {
  return (
    <>
      <section className="border-b border-line bg-brand-strong text-white">
        <div className="page-width py-16 sm:py-24">
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl sm:leading-[1.1]">
            Discover opportunities. Understand requirements. Never miss a deadline.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-brand-tint">
            TenderRadar will bring tenders, jobs, grants and scholarships in Rwanda into one place.
            We are still building it, and no listings are published yet. You can create your
            account today.
          </p>
          <ButtonLink href="/register" variant="secondary" className="mt-8 border-white">
            Create account
          </ButtonLink>
        </div>
      </section>

      <section className="page-width grid gap-x-16 gap-y-8 pt-16 lg:grid-cols-[1fr_2fr]">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">What each listing will tell you</h2>
          <p className="mt-3 text-ink-muted">
            If the original notice leaves something out, the listing will say so. We do not fill gaps
            with guesses.
          </p>
        </div>
        <dl className="divide-y divide-line border-y border-line">
          {noticeFields.map(([term, detail]) => (
            <div key={term} className="grid gap-1 py-4 sm:grid-cols-[12rem_1fr] sm:gap-6">
              <dt className="font-semibold">{term}</dt>
              <dd className="text-ink-muted">{detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="page-width pt-16">
        <h2 className="text-2xl font-bold tracking-tight">What we will cover</h2>
        <ul className="mt-6 grid gap-x-16 border-t border-line sm:grid-cols-2">
          {categories.map(([name, detail]) => (
            <li key={name} className="border-b border-line py-4">
              <p className="font-semibold">{name}</p>
              <p className="text-ink-muted">{detail}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
