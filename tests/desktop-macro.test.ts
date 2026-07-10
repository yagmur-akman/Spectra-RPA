import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { readMacroSummary } from "../apps/desktop/src/macro-library.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(currentDirectory, "..");

test("masaüstü arayüzü demo makrosunun özetini okur", async () => {
  const summary = await readMacroSummary(path.join(projectRoot, "macros", "demo.json"));

  assert.equal(summary.name, "Spectra Local Demo");
  assert.equal(summary.commandCount, 5);
  assert.equal(summary.commands[0]?.command, "open");
  assert.match(summary.commands[1]?.target ?? "", /testId/);
});
