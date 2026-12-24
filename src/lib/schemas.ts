import * as v from "valibot";

import { t } from "./i18n";

const trimmed = () => v.pipe(v.string(), v.trim());

export const EmailSchema = v.object({
  email: v.pipe(trimmed(), v.nonEmpty(t.validation.email), v.email(t.validation.emailFormat)),
});

export const CodeSchema = v.object({
  code: v.pipe(trimmed(), v.regex(/^\d{6}$/, t.validation.code)),
});

/** The app store review account signs in with a password in place of a code. */
export const PasswordSchema = v.object({
  code: v.pipe(v.string(), v.nonEmpty(t.auth.enterCode)),
});

// The limits match the checks in the database.
export const NoteSchema = v.object({
  title: v.pipe(
    trimmed(),
    v.nonEmpty(t.validation.title),
    v.maxLength(100, t.validation.titleLength),
  ),
  body: v.pipe(v.string(), v.maxLength(10_000, t.validation.bodyLength)),
});

export const ProfileSchema = v.object({
  name: v.pipe(trimmed(), v.nonEmpty(t.validation.name), v.maxLength(50, t.validation.nameLength)),
});
