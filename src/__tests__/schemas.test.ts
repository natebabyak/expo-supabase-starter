import * as v from "valibot";

import { JoinListSchema, SignUpSchema, VerifyCodeSchema } from "@/lib/schemas";

test("sign-up trims the email and rejects a short password", () => {
  expect(v.parse(SignUpSchema, { email: " a@example.com ", password: "123456" }).email).toBe(
    "a@example.com",
  );
  expect(v.safeParse(SignUpSchema, { email: "a@example.com", password: "12345" }).success).toBe(
    false,
  );
});

test("invite codes are upper-cased", () => {
  expect(v.parse(JoinListSchema, { code: " abcdef0123 " }).code).toBe("ABCDEF0123");
});

test("verification codes are 6 digits", () => {
  expect(v.safeParse(VerifyCodeSchema, { code: "123456" }).success).toBe(true);
  expect(v.safeParse(VerifyCodeSchema, { code: "12345a" }).success).toBe(false);
});
