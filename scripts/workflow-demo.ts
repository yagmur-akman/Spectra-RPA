import path from "node:path";
import { fileURLToPath } from "node:url";
import { runMacroFile } from "../packages/automation-engine/src/index.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(currentDirectory, "..");

const result = await runMacroFile(path.join(projectRoot, "macros", "workflow-demo.json"));
process.exitCode = result.status === "success" ? 0 : 1;
