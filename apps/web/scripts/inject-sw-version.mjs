import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(__dirname, "..");
const pkg = JSON.parse(readFileSync(path.join(appDir, "package.json"), "utf8"));
const outSw = path.join(appDir, "out", "sw.js");

if (!existsSync(outSw)) {
  console.error(`inject-sw-version: ${outSw} not found — was 'next build' run?`);
  process.exit(1);
}

const version = pkg.version;
const src = readFileSync(outSw, "utf8");
const DEV_NAME = "cardpin-dev";
if (!src.includes(`"${DEV_NAME}"`)) {
  console.error(`inject-sw-version: dev cache name "${DEV_NAME}" not found in ${outSw}`);
  process.exit(1);
}

writeFileSync(outSw, src.replace(`"${DEV_NAME}"`, `"cardpin-v${version}"`));
console.log(`inject-sw-version: out/sw.js cache name stamped with v${version}`);
