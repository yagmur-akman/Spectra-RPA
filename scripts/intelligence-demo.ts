import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runMacro } from "../packages/automation-engine/src/index.js";
import { validateMacro } from "../packages/macro-schema/src/index.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(currentDirectory, "..");

const html = await readFile(
  path.join(projectRoot, "fixtures", "intelligence", "index.html"),
  "utf8"
);
const raw = JSON.parse(
  await readFile(path.join(projectRoot, "macros", "intelligence-demo.json"), "utf8")
) as unknown;
const macro = validateMacro(raw);
macro.variables = { ...(macro.variables ?? {}), demoHtml: html };
const result = await runMacro(macro);
process.exitCode = result.status === "success" ? 0 : 1;
