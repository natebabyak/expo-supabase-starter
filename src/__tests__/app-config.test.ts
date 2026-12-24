import appConfig from "../../app.config";
import base from "../../app.json";

const build = (variant?: string) => {
  process.env.APP_VARIANT = variant;
  if (!variant) delete process.env.APP_VARIANT;
  return appConfig({ config: base.expo } as never);
};

test("production keeps the IDs in app.json", () => {
  expect(build().ios?.bundleIdentifier).toBe(base.expo.ios.bundleIdentifier);
});

test("variants get their own IDs and scheme", () => {
  const config = build("development");

  expect(config.ios?.bundleIdentifier).toBe(`${base.expo.ios.bundleIdentifier}.dev`);
  expect(config.android?.package).toBe(`${base.expo.android.package}.dev`);
  expect(config.scheme).toBe(`${base.expo.scheme}-dev`);
});
