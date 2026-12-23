import type { Metadata } from "next";
import { ContactForm } from "@/components/forms/contact-form";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <div className="page-width pt-12">
      <h1 className="text-3xl font-bold tracking-tight">Contact us</h1>
      <p className="mt-3 max-w-prose text-ink-muted">
        Report a mistake in a listing, or ask about TenderRadar. For questions about an application,
        contact the organization that issued the notice.
      </p>
      <div className="mt-8 max-w-lg">
        <ContactForm />
      </div>
    </div>
  );
}
