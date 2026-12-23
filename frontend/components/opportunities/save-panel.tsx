import Link from "next/link";
import { getAsUser, getCurrentUser } from "@/lib/session";
import { ActionButton } from "../ui/action-button";
import { ButtonLink } from "../ui/button";
import { RecordView } from "./record-view";

/** Save button for logged-in people, and an invitation to log in for everyone else. */
export async function SavePanel({ slug }: { slug: string }) {
  // The listing itself must stay readable when this fails.
  const user = await getCurrentUser().catch(() => null);
  if (!user) {
    return (
      <ButtonLink
        href={`/login?next=${encodeURIComponent(`/opportunities/${slug}`)}`}
        variant="secondary"
        className="w-full"
      >
        Log in to save
      </ButtonLink>
    );
  }
  const { saved } = await getAsUser<{ saved: boolean }>(`/me/saved/${slug}`);
  return (
    <div>
      <RecordView slug={slug} />
      {saved ? (
        <div>
          <p>
            In your{" "}
            <Link href="/dashboard/saved" className="font-semibold text-brand underline">
              saved opportunities
            </Link>
            . We will remind you before the deadline.
          </p>
          <ActionButton method="DELETE" path={`/me/saved/${slug}`} look="link">
            Remove
          </ActionButton>
        </div>
      ) : (
        <ActionButton method="PUT" path={`/me/saved/${slug}`} pendingLabel="Saving…">
          Save and get reminders
        </ActionButton>
      )}
    </div>
  );
}
