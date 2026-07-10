import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { runMacro } from "../packages/automation-engine/src/index.js";
import { DesktopDebugController } from "../apps/runner/src/debug-controller.js";

const projectRoot = path.resolve(import.meta.dirname, "..");
function waitFor(predicate: () => boolean, timeoutMs = 1000): Promise<void> {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const timer = setInterval(() => {
      if (predicate()) { clearInterval(timer); resolve(); }
      else if (Date.now() - startedAt > timeoutMs) { clearInterval(timer); reject(new Error("Beklenen debugger olayı oluşmadı.")); }
    }, 5);
  });
}
function context(id: string, index: number) {
  return { macroName: "Debugger Test", commandId: id, displayId: id, command: { id, command: "store" as const, target: "value", value: "1" }, commandIndex: index, prefix: "", variables: { counter: index } };
}

test("Debugger pause-on-start, step ve resume akışını kontrol eder", async () => {
  const messages: Array<Record<string, unknown>> = [];
  const controller = new DesktopDebugController((message) => messages.push(message as Record<string, unknown>), { enabled: true, pauseOnStart: true }, new AbortController());
  const first = controller.beforeCommand(context("first", 0));
  await waitFor(() => messages.some((message) => message.event === "paused"));
  controller.handleMessage({ type: "debug:step" });
  await first;
  const second = controller.beforeCommand(context("second", 1));
  await waitFor(() => messages.filter((message) => message.event === "paused").length === 2);
  controller.handleMessage({ type: "debug:resume" });
  await second;
  assert.equal(messages.filter((message) => message.event === "paused").length, 2);
});

test("Debugger başarısız komut için retry kararını döndürür", async () => {
  const messages: Array<Record<string, unknown>> = [];
  const controller = new DesktopDebugController((message) => messages.push(message as Record<string, unknown>), { enabled: true }, new AbortController());
  const decision = controller.onCommandFailure({ ...context("broken", 2), error: "Element bulunamadı", attempts: 2 });
  await waitFor(() => messages.some((message) => message.event === "failure"));
  controller.handleMessage({ type: "debug:retry" });
  assert.equal(await decision, "retry");
});

test("Debugger manuel ekran görüntüsünü timeline olayı olarak gönderir", async () => {
  const messages: Array<Record<string, unknown>> = [];
  const controller = new DesktopDebugController((message) => messages.push(message as Record<string, unknown>), { enabled: true }, new AbortController());
  controller.attachRuntime({ captureScreenshot: async (label) => `/tmp/${label ?? "debug"}.png` });
  controller.handleMessage({ type: "debug:capture", label: "manual-shot" });
  await waitFor(() => messages.some((message) => message.event === "screenshot"));
  assert.equal(messages.find((message) => message.event === "screenshot")?.screenshotPath, "/tmp/manual-shot.png");
});

test("Runner seçilen komuttan başlayabilir", async () => {
  const result = await runMacro({
    name: "Start From Command Test", version: "1.0.0", settings: { headless: true, browserChannel: "chromium" },
    commands: [
      { id: "skip-me", command: "store", target: "skipped", value: "yes" },
      { id: "start-here", command: "store", target: "started", value: "yes" }
    ]
  }, { startCommandId: "start-here", artifactRoot: path.join(projectRoot, "artifacts", "test-runs") });
  assert.equal(result.status, "success");
  assert.equal(result.variables.skipped, undefined);
  assert.equal(result.variables.started, "yes");
  assert.equal(result.commands[0]?.status, "skipped");
});

test("Desktop debugger kontrolleri ve IPC bağlantıları pakette bulunur", async () => {
  const [html, renderer, preload, main] = await Promise.all([
    readFile(path.join(projectRoot, "apps", "desktop", "renderer", "index.html"), "utf8"),
    readFile(path.join(projectRoot, "apps", "desktop", "renderer", "renderer.js"), "utf8"),
    readFile(path.join(projectRoot, "apps", "desktop", "preload.cjs"), "utf8"),
    readFile(path.join(projectRoot, "apps", "desktop", "src", "main.ts"), "utf8")
  ]);
  for (const id of ["pause-run", "resume-run", "step-run", "debug-failure-panel", "screenshot-timeline", "run-history"]) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(renderer, /debug:retry/);
  assert.match(renderer, /breakpoints: \[\.\.\.state\.breakpoints\]/);
  assert.match(preload, /spectra:debug-command/);
  assert.match(main, /spectra:list-run-history/);
});
