import type { MemberRole, SubmissionStatus } from "./types";

export const roleLabels: Record<MemberRole, string> = { owner: "Owner", editor: "Editor" };

export const statusLabels: Record<SubmissionStatus, string> = {
  draft: "Draft",
  pending: "Waiting for review",
  published: "Published",
  rejected: "Not accepted",
  expired: "Closed",
  archived: "Taken down",
};
