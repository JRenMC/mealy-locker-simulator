import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const packageJson = JSON.parse(await readFile("package.json", "utf8"));
const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(packageJson.version);
if (!match) throw new Error(`Expected a numeric semantic version, received "${packageJson.version}".`);

const [, major, minor, patch] = match.map(Number);
const versionCode = major * 1_000_000 + minor * 1_000 + patch;
const appGradlePath = resolve("android", "app", "build.gradle");
const appGradle = await readFile(appGradlePath, "utf8");
if (!/versionCode\s+\d+/.test(appGradle) || !/versionName\s+"[^"]+"/.test(appGradle)) {
  throw new Error(`Could not find Android versionCode and versionName in ${appGradlePath}.`);
}

const updatedAppGradle = appGradle
  .replace(/versionCode\s+\d+/, `versionCode ${versionCode}`)
  .replace(/versionName\s+"[^"]+"/, `versionName "${packageJson.version}"`);
await writeFile(appGradlePath, updatedAppGradle);

const variablesGradlePath = resolve("android", "variables.gradle");
const variablesGradle = await readFile(variablesGradlePath, "utf8");
if (
  !/compileSdkVersion\s*=\s*\d+/.test(variablesGradle)
  || !/targetSdkVersion\s*=\s*\d+/.test(variablesGradle)
  || !/androidxCoreVersion\s*=\s*'[^']+'/.test(variablesGradle)
) {
  throw new Error(`Could not find Android SDK and AndroidX Core versions in ${variablesGradlePath}.`);
}
const updatedVariablesGradle = variablesGradle
  .replace(/compileSdkVersion\s*=\s*\d+/, "compileSdkVersion = 36")
  .replace(/targetSdkVersion\s*=\s*\d+/, "targetSdkVersion = 36")
  .replace(/androidxCoreVersion\s*=\s*'[^']+'/, "androidxCoreVersion = '1.18.0'");
await writeFile(variablesGradlePath, updatedVariablesGradle);
console.log(`Android version set to ${packageJson.version} (${versionCode}).`);
