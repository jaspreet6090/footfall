"use server";

import { redirect } from "next/navigation";
import { resetPassword } from "@/lib/auth/reset";
import { newPasswordRule } from "@/lib/auth/rules";
import { createSession } from "@/lib/auth/session";

export type ResetState = { error?: string; expired?: boolean } | undefined;

/** Sets the new password for whoever holds a working reset link, and signs them in. */
export async function choosePassword(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const parsed = newPasswordRule.safeParse(formData.get("password"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const userId = await resetPassword(String(formData.get("token") ?? ""), parsed.data);
  if (!userId) return { expired: true };

  await createSession(userId);
  redirect("/sites");
}
