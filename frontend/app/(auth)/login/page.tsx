import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/forms/login-form";

export const metadata: Metadata = { title: "Log in" };

export default function Page() {
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Log in</h1>
      <p className="mt-2 text-ink-muted">
        New here?{" "}
        <Link href="/register" className="font-semibold text-brand underline">
          Create an account
        </Link>
      </p>
      <div className="mt-6">
        <LoginForm />
      </div>
    </>
  );
}
