import * as v from "valibot";

import { CodeSchema, EmailSchema, NoteSchema } from "@/lib/schemas";

test("trims emails", () => {
  expect(v.parse(EmailSchema, { email: " a@example.com " })).toEqual({ email: "a@example.com" });
});

test.each(["12345", "1234567", "abcdef"])("rejects the code %s", (code) => {
  expect(v.safeParse(CodeSchema, { code }).success).toBe(false);
});

test("needs a title that isn't blank", () => {
  expect(v.safeParse(NoteSchema, { title: "  ", body: "" }).success).toBe(false);
});
