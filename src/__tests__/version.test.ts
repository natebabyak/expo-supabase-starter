import { isOlder } from "@/lib/version";

test.each([
  ["1.0.0", "1.0.1", true],
  ["1.9.0", "1.10.0", true],
  ["2.0", "2.0.0", false],
  ["2.1.0", "2.0.9", false],
])("isOlder(%s, %s) is %s", (current, minimum, expected) => {
  expect(isOlder(current, minimum)).toBe(expected);
});
