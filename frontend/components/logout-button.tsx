"use client";

import { useState } from "react";
import { apiSend } from "@/lib/api";
import { hardNavigate } from "@/lib/hard-navigate";
import { Button } from "./ui/button";

export function LogoutButton() {
  const [state, setState] = useState<"idle" | "pending" | "failed">("idle");

  async function logout() {
    setState("pending");
    try {
      await apiSend("POST", "/auth/logout");
      hardNavigate("/");
    } catch {
      setState("failed");
    }
  }

  return (
    <Button variant="secondary" onClick={logout} pending={state === "pending"} pendingLabel="Logging out…">
      {state === "failed" ? "Try logging out again" : "Log out"}
    </Button>
  );
}
