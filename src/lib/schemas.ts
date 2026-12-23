import * as v from "valibot";

import { CATEGORY_IDS } from "./categories";

const EmailSchema = v.pipe(
  v.string(),
  v.trim(),
  v.nonEmpty("Please enter your email."),
  v.email("The email address is badly formatted."),
);

/** Supabase's default minimum length. Change it with the Auth setting. */
const NewPasswordSchema = v.pipe(
  v.string(),
  v.nonEmpty("Please enter a password."),
  v.minLength(6, "Your password must have 6 characters or more."),
);

export const LoginSchema = v.object({
  email: EmailSchema,
  // No length rule: an existing password only has to match.
  password: v.pipe(v.string(), v.nonEmpty("Please enter your password.")),
});

export const SignUpSchema = v.object({ email: EmailSchema, password: NewPasswordSchema });

export const ForgotPasswordSchema = v.object({ email: EmailSchema });

export const ResetPasswordSchema = v.object({ password: NewPasswordSchema });

export const VerifyCodeSchema = v.object({
  code: v.pipe(v.string(), v.trim(), v.regex(/^\d{6}$/, "Enter the 6-digit code.")),
});

// The list and item limits match the checks in the database.
export const ListSchema = v.object({
  name: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty("Please name your list."),
    v.maxLength(60, "Use 60 characters or fewer."),
  ),
});

export const JoinListSchema = v.object({
  code: v.pipe(
    v.string(),
    v.trim(),
    v.toUpperCase(),
    v.regex(/^[0-9A-F]{10}$/, "Invite codes are 10 letters and numbers."),
  ),
});

export const ItemSchema = v.object({
  name: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty("Please enter an item."),
    v.maxLength(120, "Use 120 characters or fewer."),
  ),
  category: v.picklist(CATEGORY_IDS),
});
