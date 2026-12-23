"use server";

import { unsubscribeByToken } from "@/lib/account";

export type UnsubscribeState = { done?: boolean; error?: string } | undefined;

export async function unsubscribe(_prev: UnsubscribeState, formData: FormData): Promise<UnsubscribeState> {
  const done = await unsubscribeByToken(String(formData.get("token") ?? ""));
  return done
    ? { done: true }
    : { error: "This link is no longer valid. You can turn update emails off on your account page." };
}
