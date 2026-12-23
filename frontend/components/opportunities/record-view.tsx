"use client";

import { useEffect } from "react";
import { apiSend } from "@/lib/api";

/** Adds the page to "Recently viewed". Losing one entry does not matter, so errors are ignored. */
export function RecordView({ slug }: { slug: string }) {
  useEffect(() => {
    apiSend("POST", `/me/viewed/${slug}`).catch(() => {});
  }, [slug]);
  return null;
}
