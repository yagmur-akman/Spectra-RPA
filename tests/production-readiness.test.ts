import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, stat, utimes, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { SettingsService, normalizeSettings } from "../apps/desktop/src/settings-service.js";
import { createBackup, restoreBackup } from "../apps/desktop/src/backup-service.js";
import { cleanupArtifacts } from "../apps/desktop/src/maintenance-service.js";

const sampleMacro = {
  name: "Production Test",
  version: "1.0.0",
  commands: [{ id: "open", command: "open", target: "https://example.com" }]
};

test("settings are normalized and persisted", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "spectra-settings-"));
  const service = new SettingsService(path.join(root, "storage"));
  await service.initialize();
  const saved = await service.save({
    browserChannel: "msedge",
    slowMo: 240,
    defaultTimeout: 15000,
    retentionDays: 14,
    maxRunReports: 45,
    maxScreenshots: 80,
    autoCleanup: true,
    headless: true,
    debugEnabled: false
  });
  assert.equal(saved.browserChannel, "msedge");
  assert.equal(saved.retentionDays, 14);
  const disk = JSON.parse(await readFile(service.filePath, "utf8"));
  assert.equal(disk.defaultTimeout, 15000);
  assert.equal(normalizeSettings({ retentionDays: -5 }).retentionDays, 1);
});

test("backup exports and restores macros, sessions and settings", async () => {
  const source = await mkdtemp(path.join(os.tmpdir(), "spectra-backup-source-"));
  const destination = await mkdtemp(path.join(os.tmpdir(), "spectra-backup-target-"));
  const macrosRoot = path.join(source, "macros");
  const sessionsPath = path.join(source, "storage", "recorder-sessions.json");
  await mkdir(path.join(macrosRoot, "library"), { recursive: true });
  await mkdir(path.dirname(sessionsPath), { recursive: true });
  await writeFile(path.join(macrosRoot, "library", "test.json"), JSON.stringify(sampleMacro), "utf8");
  await writeFile(sessionsPath, JSON.stringify([{ id: "session-1" }]), "utf8");
  const backupPath = path.join(source, "test.spectra-backup");
  const settings = normalizeSettings({ browserChannel: "chrome", retentionDays: 7 });
  const created = await createBackup({ outputPath: backupPath, appVersion: "1.0.0", macrosRoot, sessionsPath, settings });
  assert.equal(created.macroCount, 1);
  const restored = await restoreBackup({
    inputPath: backupPath,
    macrosRoot: path.join(destination, "macros"),
    sessionsPath: path.join(destination, "storage", "recorder-sessions.json")
  });
  assert.equal(restored.macroCount, 1);
  assert.equal(restored.sourceVersion, "1.0.0");
  const restoredMacro = JSON.parse(await readFile(path.join(destination, "macros", "library", "test.json"), "utf8"));
  assert.equal(restoredMacro.name, "Production Test");
});

test("retention cleanup removes expired and over-limit artifacts", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "spectra-cleanup-"));
  const runs = path.join(root, "runs");
  const screenshots = path.join(root, "screenshots");
  await mkdir(runs, { recursive: true });
  await mkdir(screenshots, { recursive: true });
  const old = new Date(Date.now() - 40 * 24 * 60 * 60 * 1000);
  const oldReport = path.join(runs, "old.json");
  await writeFile(oldReport, "{}", "utf8");
  await utimes(oldReport, old, old);
  for (let index = 0; index < 12; index += 1) {
    await writeFile(path.join(screenshots, `${index}.png`), Buffer.alloc(20), "utf8");
  }
  const result = await cleanupArtifacts(root, normalizeSettings({ retentionDays: 30, maxRunReports: 10, maxScreenshots: 10 }));
  assert.equal(result.deletedReports, 1);
  assert.equal(result.deletedScreenshots, 2);
  await assert.rejects(stat(oldReport));
});

test("packaging metadata includes Windows installer, portable target and extension resources", async () => {
  const root = path.resolve(import.meta.dirname, "..");
  const pkg = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));
  assert.equal(pkg.version, "1.0.0");
  assert.equal(pkg.build.appId, "com.spectra.rpa");
  assert.deepEqual(pkg.build.win.target, ["nsis", "portable"]);
  assert.ok(pkg.build.extraResources.some((item: { to?: string }) => item.to === "recorder-extension"));
  const main = await readFile(path.join(root, "apps", "desktop", "src", "main.ts"), "utf8");
  assert.match(main, /PORTABLE_EXECUTABLE_DIR/);
  const preload = await readFile(path.join(root, "apps", "desktop", "preload.cjs"), "utf8");
  assert.match(preload, /createBackup/);
  assert.match(preload, /cleanupNow/);
  const html = await readFile(path.join(root, "apps", "desktop", "renderer", "index.html"), "utf8");
  assert.match(html, /settings-page/);
  assert.match(html, /release-mode-pill/);
});
