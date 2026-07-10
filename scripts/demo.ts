import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runMacro } from "../packages/automation-engine/src/index.js";
import { validateMacro } from "../packages/macro-schema/src/index.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(currentDirectory, "..");

async function main(): Promise<void> {
  const html = await readFile(
    path.join(projectRoot, "fixtures", "demo", "index.html"),
    "utf8"
  );
  const rawMacro = JSON.parse(
    await readFile(path.join(projectRoot, "macros", "demo.json"), "utf8")
  ) as unknown;
  const macro = validateMacro(rawMacro);
  macro.variables = { ...(macro.variables ?? {}), demoHtml: html };

  const result = await runMacro(macro);
  process.exitCode = result.status === "success" ? 0 : 1;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
