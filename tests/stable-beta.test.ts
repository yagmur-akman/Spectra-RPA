import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { normalizeSettings } from "../apps/desktop/src/settings-service.js";
import { createDiagnosticsReport } from "../apps/desktop/src/diagnostics-service.js";

test("v1 settings default to Graphite Studio and preserve onboarding state", () => {
  const defaults = normalizeSettings({});
  assert.equal(defaults.theme, "graphite");
  assert.equal(defaults.onboardingComplete, false);

  const customized = normalizeSettings({ theme: "warm", onboardingComplete: true });
  assert.equal(customized.theme, "warm");
  assert.equal(customized.onboardingComplete, true);
});

test("diagnostics report summarizes local health without exposing runtime internals", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "spectra-v1-"));
  const recorderPath = path.join(root, "recorder");
  const macrosRoot = path.join(root, "macros");
  const artifactRoot = path.join(root, "artifacts");
  await Promise.all([mkdir(recorderPath), mkdir(macrosRoot), mkdir(artifactRoot)]);

  const report = await createDiagnosticsReport({
    version: "1.0.0",
    packaged: false,
    portable: false,
    platform: process.platform,
    arch: process.arch,
    dataRoot: root,
    recorderPath,
    macrosRoot,
    artifactRoot,
    bridge: { online: true, port: 47651, url: "http://127.0.0.1:47651" },
    settings: { theme: "graphite" },
    macroCount: 3,
    recentRunCount: 2
  });

  assert.equal(report.healthy, true);
  assert.deepEqual(report.counts, { macros: 3, recentRuns: 2 });
  assert.equal(Array.isArray(report.checks), true);
});

test("stable beta UI includes onboarding, diagnostics and extension version", async () => {
  const root = path.resolve(process.cwd());
  const [html, renderer, popup, manifest] = await Promise.all([
    readFile(path.join(root, "apps/desktop/renderer/index.html"), "utf8"),
    readFile(path.join(root, "apps/desktop/renderer/renderer.js"), "utf8"),
    readFile(path.join(root, "apps/recorder-extension/popup/popup.html"), "utf8"),
    readFile(path.join(root, "apps/recorder-extension/manifest.json"), "utf8")
  ]);

  assert.match(html, /id="onboarding"/);
  assert.match(html, /id="export-diagnostics"/);
  assert.match(renderer, /maybeShowOnboarding/);
  assert.match(popup, /Recorder v1\.0\.0/);
  assert.equal(JSON.parse(manifest).version, "1.0.0");
});
