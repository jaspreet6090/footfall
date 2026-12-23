import { z } from "zod";

// The rules every form that takes an email address or a new password shares.

export const emailRule = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email("Enter a valid email address."));

export const MIN_PASSWORD = 10;

export const newPasswordRule = z
  .string()
  .min(MIN_PASSWORD, `Use at least ${MIN_PASSWORD} characters for your password.`)
  .max(200, "That password is too long.");
