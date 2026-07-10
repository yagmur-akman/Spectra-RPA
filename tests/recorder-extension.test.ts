import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(currentDirectory, "..");
const extensionRoot = path.join(projectRoot, "apps", "recorder-extension");

test("Recorder extension Manifest V3 paket yapısı geçerlidir", async () => {
  const manifest = JSON.parse(
    await readFile(path.join(extensionRoot, "manifest.json"), "utf8")
  ) as {
    manifest_version: number;
    version: string;
    background: { service_worker: string };
    action: { default_popup: string };
    content_scripts: Array<{ js: string[]; css: string[] }>;
    permissions: string[];
  };

  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.version, "1.0.0");
  assert.equal(manifest.background.service_worker, "background/background.js");
  assert.equal(manifest.action.default_popup, "popup/popup.html");
  assert.ok(manifest.permissions.includes("storage"));
  assert.ok(manifest.permissions.includes("downloads"));

  const referencedFiles = [
    manifest.background.service_worker,
    manifest.action.default_popup,
    ...manifest.content_scripts.flatMap((entry) => [...entry.js, ...entry.css])
  ];

  for (const relativePath of referencedFiles) {
    const contents = await readFile(path.join(extensionRoot, relativePath), "utf8");
    assert.ok(contents.length > 0, `${relativePath} boş olmamalıdır.`);
  }
});

test("Recorder popup uzaktan script veya inline script kullanmaz", async () => {
  const popup = await readFile(path.join(extensionRoot, "popup", "popup.html"), "utf8");
  assert.doesNotMatch(popup, /https?:\/\//i);
  assert.doesNotMatch(popup, /<script(?![^>]+src=)[^>]*>/i);
  assert.match(popup, /src="popup\.js"/);
});
