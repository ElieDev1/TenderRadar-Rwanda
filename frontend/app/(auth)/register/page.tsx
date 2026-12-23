import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/forms/register-form";

export const metadata: Metadata = { title: "Create an account" };

export default function Page() {
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Create an account</h1>
      <p className="mt-2 text-ink-muted">
        Already registered?{" "}
        <Link href="/login" className="font-semibold text-brand underline">
          Log in
        </Link>
      </p>
      <div className="mt-6">
        <RegisterForm />
      </div>
    </>
  );
}
