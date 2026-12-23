"use server";

import { revalidatePath } from "next/cache";
import { setProductUpdates } from "@/lib/account";
import { requireUser } from "@/lib/auth/session";
import { DEMO_READ_ONLY } from "@/lib/demo";

export type AccountState = { error?: string; saved?: boolean } | undefined;

export async function saveEmailPreferences(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const user = await requireUser();
  if (user.isDemo) return { error: DEMO_READ_ONLY };
  await setProductUpdates(user.id, formData.get("updates") === "on");
  revalidatePath("/account");
  return { saved: true };
}
