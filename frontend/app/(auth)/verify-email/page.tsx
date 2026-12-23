import type { Metadata } from "next";
import { VerifyEmailForm } from "@/components/forms/verify-email-form";

export const metadata: Metadata = { title: "Confirm your email address" };

export default function Page() {
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Confirm your email address</h1>
      <div className="mt-6">
        <VerifyEmailForm />
      </div>
    </>
  );
}
