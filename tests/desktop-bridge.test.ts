import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { MacroLibraryService } from "../apps/desktop/src/library-service.js";
import { RecorderBridgeServer } from "../apps/desktop/src/recorder-bridge.js";

test("Recorder bridge makroyu Desktop kütüphanesine aktarır", async () => {
  const projectRoot = await mkdtemp(path.join(os.tmpdir(), "spectra-bridge-"));
  const library = new MacroLibraryService(projectRoot);
  await library.initialize();
  const bridge = new RecorderBridgeServer({
    version: "0.5.0-test",
    importRecording: (request, port) => library.importRecording(request, port)
  });

  try {
    const status = await bridge.start();
    assert.equal(status.online, true);
    assert.ok(status.url);

    const health = await fetch(`${status.url}/api/health`);
    assert.equal(health.status, 200);
    assert.equal((await health.json() as { product: string }).product, "Spectra Desktop");

    const response = await fetch(`${status.url}/api/recordings/import`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        macro: {
          name: "Bridge Import Test",
          version: "1.0",
          source: "Spectra Recorder v0.5.0",
          variables: {},
          commands: [
            { id: "001-open", command: "open", target: "https://example.com", value: "" }
          ]
        },
        session: {
          sessionId: "session-test-1",
          name: "Bridge Import Test",
          sourceUrl: "https://example.com"
        }
      })
    });

    assert.equal(response.status, 201);
    const imported = await response.json() as { ok: boolean; filePath: string; commandCount: number };
    assert.equal(imported.ok, true);
    assert.equal(imported.commandCount, 1);
    assert.match(await readFile(imported.filePath, "utf8"), /Bridge Import Test/);

    const macros = await library.list();
    assert.ok(macros.some((item) => item.name === "Bridge Import Test" && item.valid));
    const sessions = await library.recentSessions();
    assert.equal(sessions[0]?.id, "session-test-1");
  } finally {
    await bridge.stop();
    library.close();
    await rm(projectRoot, { recursive: true, force: true });
  }
});

test("Desktop ve extension bridge UI bağlantılarını içerir", async () => {
  const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const html = await readFile(path.join(projectRoot, "apps/desktop/renderer/index.html"), "utf8");
  const preload = await readFile(path.join(projectRoot, "apps/desktop/preload.cjs"), "utf8");
  const popup = await readFile(path.join(projectRoot, "apps/recorder-extension/popup/popup.html"), "utf8");
  const background = await readFile(path.join(projectRoot, "apps/recorder-extension/background/background.js"), "utf8");

  assert.match(html, /id="library-page"/);
  assert.match(html, /id="library-grid"/);
  assert.match(preload, /spectra:list-library/);
  assert.match(preload, /spectra:recorder-imported/);
  assert.match(popup, /id="send-desktop-button"/);
  assert.match(background, /SPECTRA_SEND_TO_DESKTOP/);
  assert.match(background, /127\.0\.0\.1/);
});
