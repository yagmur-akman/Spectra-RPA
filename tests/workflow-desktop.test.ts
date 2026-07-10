import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(currentDirectory, "..");

test("Desktop Workflow Designer ve save IPC bağlantılarını içerir", async () => {
  const html = await readFile(
    path.join(projectRoot, "apps", "desktop", "renderer", "index.html"),
    "utf8"
  );
  const renderer = await readFile(
    path.join(projectRoot, "apps", "desktop", "renderer", "renderer.js"),
    "utf8"
  );
  const preload = await readFile(
    path.join(projectRoot, "apps", "desktop", "preload.cjs"),
    "utf8"
  );

  assert.match(html, /id="workflow-page"/);
  assert.match(html, /id="run-variables"/);
  assert.match(html, /id="flow-canvas"/);
  assert.match(html, /id="command-inspector"/);
  assert.match(renderer, /"runMacro"/);
  assert.match(renderer, /saveMacro/);
  assert.match(preload, /spectra:save-macro/);
});
