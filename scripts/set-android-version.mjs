import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const packageJson = JSON.parse(await readFile("package.json", "utf8"));
const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(packageJson.version);
if (!match) throw new Error(`Expected a numeric semantic version, received "${packageJson.version}".`);

const [, major, minor, patch] = match.map(Number);
const versionCode = major * 1_000_000 + minor * 1_000 + patch;
const gradlePath = resolve("android", "app", "build.gradle");
const original = await readFile(gradlePath, "utf8");
if (!/versionCode\s+\d+/.test(original) || !/versionName\s+"[^"]+"/.test(original)) {
  throw new Error(`Could not find Android versionCode and versionName in ${gradlePath}.`);
}

const updated = original
  .replace(/versionCode\s+\d+/, `versionCode ${versionCode}`)
  .replace(/versionName\s+"[^"]+"/, `versionName "${packageJson.version}"`);
await writeFile(gradlePath, updated);
console.log(`Android version set to ${packageJson.version} (${versionCode}).`);
