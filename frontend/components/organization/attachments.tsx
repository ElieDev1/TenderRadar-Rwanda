"use client";

import { useRouter } from "next/navigation";
import { ApiError, apiSend } from "@/lib/api";
import { formatFileSize } from "@/lib/format";
import type { Submission } from "@/lib/types";
import { useApiForm } from "../forms/use-api-form";
import { ActionButton } from "../ui/action-button";
import { Button } from "../ui/button";
import { Field } from "../ui/field";
import { Notice } from "../ui/notice";

const MAX_BYTES = 20 * 1024 * 1024; // Same limit as Django.

/** `path` is the API path of the opportunity. */
export function Attachments({
  item,
  path,
  canEdit,
}: {
  item: Submission;
  path: string;
  canEdit: boolean;
}) {
  const router = useRouter();
  const { formRef, onSubmit, pending, error, fields } = useApiForm(async (_values, form) => {
    const data = new FormData(form);
    if ((data.get("file") as File).size > MAX_BYTES) {
      throw new ApiError(400, "invalid", "The file is too large.", {
        file: ["The file is larger than 20 MB."],
      });
    }
    await apiSend("POST", `${path}/attachments`, data);
    form.reset();
    router.refresh();
  });
  return (
    <div className="max-w-2xl">
      {item.attachments.length === 0 && <p className="text-ink-muted">No documents added.</p>}
      <ul>
        {item.attachments.map((file) => (
          <li key={file.id} className="flex flex-wrap items-center gap-x-6 border-b border-line">
            <a
              href={`/api/v1/opportunities/${item.slug}/attachments/${file.id}`}
              className="min-w-0 py-2 font-semibold break-words text-brand underline"
            >
              {file.original_name}
            </a>
            <span className="text-sm text-ink-muted">{formatFileSize(file.size)}</span>
            {canEdit && (
              <ActionButton
                method="DELETE"
                path={`${path}/attachments/${file.id}`}
                confirm={`Remove ${file.original_name}?`}
                look="link"
              >
                Remove
              </ActionButton>
            )}
          </li>
        ))}
      </ul>
      {canEdit && (
        <form ref={formRef} onSubmit={onSubmit} className="mt-6 space-y-4">
          {error && !fields.file && <Notice tone="danger">{error.message}</Notice>}
          <Field
            label="Add a document"
            name="file"
            type="file"
            accept=".pdf,.docx,.xlsx"
            hint="PDF, Word or Excel, up to 20 MB"
            required
            errors={fields.file}
          />
          <Button type="submit" variant="secondary" pending={pending} pendingLabel="Uploading…">
            Upload
          </Button>
        </form>
      )}
    </div>
  );
}
