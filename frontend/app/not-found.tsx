import { Logo } from "@/components/logo";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main" className="page-width py-16">
      <Logo />
      <h1 className="mt-12 text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-3 text-ink-muted">Check the address, or start again from the home page.</p>
      <ButtonLink href="/" className="mt-6">
        Go to the home page
      </ButtonLink>
    </main>
  );
}
