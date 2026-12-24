// Makes the starter yours: renames the app everywhere and creates .env.
//
//   bun run setup
//   bun run setup --name "My App" --id com.company.myapp
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    name: { type: "string" },
    id: { type: "string" },
    url: { type: "string" },
    key: { type: "string" },
  },
});

const interactive = !values.name || !values.id;
const readline = interactive
  ? createInterface({ input: process.stdin, output: process.stdout })
  : null;
const ask = async (value, question) => value ?? (await readline?.question(question))?.trim() ?? "";

const name = await ask(values.name, "App name: ");
const id = await ask(values.id, "Bundle ID (like com.company.app): ");
const url = await ask(values.url, "Supabase URL (Enter to skip): ");
const key = await ask(values.key, "Supabase publishable key (Enter to skip): ");
readline?.close();

const slug = name
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "");
function fail(message) {
  console.error(message);
  process.exit(1);
}
if (!slug) fail("The name needs at least one letter or number.");
// Valid on both platforms: no hyphens or underscores.
if (!/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/i.test(id)) {
  fail("The bundle ID needs two or more dot-separated words of letters and numbers.");
}

function editJson(path, edit) {
  const json = JSON.parse(readFileSync(path, "utf8"));
  edit(json);
  writeFileSync(path, `${JSON.stringify(json, null, 2)}\n`);
}

// A URL scheme has to start with a letter.
const scheme = /^[a-z]/.test(slug) ? slug : `app-${slug}`;
const oldScheme = JSON.parse(readFileSync("app.json", "utf8")).expo.scheme;

editJson("app.json", ({ expo }) => {
  Object.assign(expo, { name, slug, scheme });
  expo.ios.bundleIdentifier = id;
  expo.android.package = id;
  // Belongs to whoever ran `eas init` before.
  delete expo.extra?.eas;
});
editJson("package.json", (json) => {
  json.name = slug;
});

const configPath = "supabase/config.toml";
writeFileSync(
  configPath,
  readFileSync(configPath, "utf8")
    .replace(/^project_id = .*$/m, `project_id = "${slug}"`)
    .replace(new RegExp(`"${oldScheme}(-dev|-preview)?://`, "g"), `"${scheme}$1://`),
);

if (!existsSync(".env")) {
  let env = readFileSync(".env.example", "utf8");
  if (url) env = env.replace("EXPO_PUBLIC_SUPABASE_URL=", `$&${url}`);
  if (key) env = env.replace("EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=", `$&${key}`);
  writeFileSync(".env", env);
  console.log("Created .env");
} else {
  console.log(".env already exists, so it was left alone.");
}

console.log(`Done. ${name} is ${id}, with the URL scheme ${scheme}://
Next: see "Connect Supabase" in README.md.`);
