import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runMacro } from "../packages/automation-engine/src/index.js";
import type { SpectraMacro } from "../packages/macro-schema/src/index.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(currentDirectory, "..");
const artifactRoot = path.join(projectRoot, "artifacts", "test-runs");

async function getFixtureHtml(): Promise<string> {
  return readFile(
    path.join(projectRoot, "fixtures", "demo", "index.html"),
    "utf8"
  );
}

function browserOverrides() {
  return {
    headless: true,
    artifactRoot,
    ...(process.env.SPECTRA_BROWSER_PATH
      ? { executablePath: process.env.SPECTRA_BROWSER_PATH }
      : {})
  };
}

test.before(async () => {
  await rm(artifactRoot, { recursive: true, force: true });
});

test("open, type, click ve wait komutlarını sırayla çalıştırır", async () => {
  const fixtureHtml = await getFixtureHtml();
  const macro: SpectraMacro = {
    name: "Runner Success Test",
    version: "0.1.0",
    variables: { fixtureHtml, name: "Spectra" },
    settings: { screenshotOnError: true },
    commands: [
      {
        id: "open",
        command: "open",
        target: "about:blank",
        value: "${fixtureHtml}"
      },
      {
        id: "type",
        command: "type",
        target: "testid=automation-name",
        value: "${name}"
      },
      {
        id: "click",
        command: "click",
        target: "testid=run-button"
      },
      {
        id: "wait",
        command: "wait",
        target: "text=Automation complete: Spectra",
        value: "visible"
      }
    ]
  };

  const result = await runMacro(macro, browserOverrides());
  assert.equal(result.status, "success");
  assert.equal(result.commands.length, 4);
  assert.ok(result.commands.every((command) => command.status === "success"));
  assert.ok(existsSync(result.reportPath));
});

test("başarısız komutta ekran görüntüsü ve rapor üretir", async () => {
  const fixtureHtml = await getFixtureHtml();
  const macro: SpectraMacro = {
    name: "Runner Failure Test",
    version: "0.1.0",
    settings: {
      defaultTimeout: 500,
      screenshotOnError: true
    },
    commands: [
      {
        id: "open",
        command: "open",
        target: "about:blank",
        value: fixtureHtml
      },
      {
        id: "missing-button",
        command: "click",
        target: "css=#does-not-exist",
        retry: 1
      }
    ]
  };

  const result = await runMacro(macro, browserOverrides());
  assert.equal(result.status, "failed");
  const failedCommand = result.commands.find(
    (command) => command.id === "missing-button"
  );
  assert.ok(failedCommand);
  assert.equal(failedCommand.status, "failed");
  assert.equal(failedCommand.attempts, 2);
  assert.ok(failedCommand.screenshotPath);
  assert.ok(existsSync(failedCommand.screenshotPath));
  assert.ok(existsSync(result.reportPath));
});

test("aktif makroyu AbortSignal ile durdurur ve rapor üretir", async () => {
  const fixtureHtml = await getFixtureHtml();
  const abortController = new AbortController();
  const macro: SpectraMacro = {
    name: "Runner Stop Test",
    version: "0.2.0",
    commands: [
      {
        id: "open",
        command: "open",
        target: "about:blank",
        value: fixtureHtml
      },
      {
        id: "long-wait",
        command: "wait",
        value: "10000"
      }
    ]
  };

  setTimeout(() => abortController.abort(), 250).unref();
  const result = await runMacro(macro, {
    ...browserOverrides(),
    signal: abortController.signal
  });

  assert.equal(result.status, "stopped");
  assert.ok(existsSync(result.reportPath));
});
