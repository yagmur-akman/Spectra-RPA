import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  runMacro,
  runMacroFile
} from "../packages/automation-engine/src/index.js";
import { validateMacro } from "../packages/macro-schema/src/index.js";
import type { SpectraMacro } from "../packages/macro-schema/src/index.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(currentDirectory, "..");

function browserOverrides() {
  return {
    headless: true,
    browserChannel: "chromium" as const,
    artifactRoot: path.join(projectRoot, "artifacts", "test-runs"),
    ...(process.env.SPECTRA_BROWSER_PATH
      ? { executablePath: process.env.SPECTRA_BROWSER_PATH }
      : {})
  };
}

test("Workflow Engine store, while, if/else, times ve alt makroyu birlikte çalıştırır", async () => {
  const result = await runMacroFile(
    path.join(projectRoot, "macros", "workflow-demo.json"),
    browserOverrides()
  );

  assert.equal(result.status, "success");
  assert.equal(result.variables.counter, "3");
  assert.equal(result.variables.status, "ready");
  assert.equal(result.variables.LOOP_INDEX, 2);
  assert.equal(result.variables.lastTypedName, "Yağmur-2");
  assert.equal(result.variables.finalMessage, "Workflow complete: ready");
  assert.ok(result.commands.some((entry) => entry.id === "run-finalizer/write-status"));
  assert.ok(result.commands.some((entry) => entry.status === "skipped"));
  assert.ok(existsSync(result.reportPath));
});

test("onError continue hatalı komuttan sonra akışı sürdürür ama sonucu failed yapar", async () => {
  const macro: SpectraMacro = {
    name: "Continue Policy Test",
    version: "0.4.0",
    settings: { defaultTimeout: 250, screenshotOnError: false },
    commands: [
      {
        id: "open",
        command: "open",
        target: "about:blank",
        value: "<button id='ok'>OK</button>"
      },
      {
        id: "missing",
        command: "click",
        target: "css=#missing",
        onError: "continue"
      },
      {
        id: "after-error",
        command: "store",
        target: "continued",
        value: "yes"
      }
    ]
  };

  const result = await runMacro(macro, browserOverrides());
  assert.equal(result.status, "failed");
  assert.equal(result.variables.continued, "yes");
  assert.equal(result.commands.at(-1)?.id, "after-error");
  assert.equal(result.commands.at(-1)?.status, "success");
});

test("şema eşleşmeyen workflow bloklarını reddeder", () => {
  assert.throws(
    () =>
      validateMacro({
        name: "Invalid Workflow",
        version: "0.4.0",
        commands: [
          {
            id: "if-open",
            command: "if",
            condition: { left: "1", operator: "equals", right: "1" }
          },
          { id: "wrong-close", command: "endWhile" }
        ]
      }),
    /endWhile eşleşen bir while|if bloğu kapatılmamış/
  );
});
