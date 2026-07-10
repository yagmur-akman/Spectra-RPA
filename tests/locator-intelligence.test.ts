import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { runMacro } from "../packages/automation-engine/src/index.js";
import { validateMacro, type SpectraMacro } from "../packages/macro-schema/src/index.js";

const root = path.resolve(process.cwd());
const artifactRoot = path.join(root, "artifacts", "test-runs");

function baseMacro(name: string, commands: SpectraMacro["commands"]): SpectraMacro {
  return {
    name,
    version: "1.0.0",
    settings: {
      headless: true,
      browserChannel: "chromium",
      defaultTimeout: 1200,
      screenshotOnError: true,
      closeBrowser: true
    },
    commands
  };
}

test("şema confidence, fingerprint, frame ve switchPage alanlarını kabul eder", () => {
  const macro = baseMacro("Schema Intelligence", [
    {
      id: "switch",
      command: "switchPage",
      target: "last",
      value: "auto"
    },
    {
      id: "frame-click",
      command: "click",
      frame: { urlIncludes: "about:srcdoc" },
      target: {
        strategy: "css",
        value: "#inside",
        confidence: 95,
        fingerprint: {
          tag: "button",
          role: "button",
          text: "Frame action",
          attributes: { name: "frameAction" }
        }
      }
    }
  ]);

  assert.equal(validateMacro(macro).commands.length, 2);
});

test("akıllı locator onarımı kırık selector yerine fingerprint ile elementi bulur", async () => {
  const macro = baseMacro("Self Healing Locator", [
    {
      id: "open",
      command: "open",
      target: "about:blank",
      value: `<!doctype html><button id="changed-id" name="saveAction">Kaydet</button><p id="result"></p><script>document.querySelector('button').onclick=()=>document.querySelector('#result').textContent='saved';</script>`
    },
    {
      id: "heal-click",
      command: "click",
      timeout: 500,
      target: {
        strategy: "css",
        value: "#old-id-that-no-longer-exists",
        confidence: 40,
        fingerprint: {
          tag: "button",
          role: "button",
          text: "Kaydet",
          attributes: { name: "saveAction" }
        }
      }
    },
    {
      id: "wait-result",
      command: "wait",
      target: { strategy: "text", value: "saved", exact: true },
      value: "visible"
    }
  ]);

  const result = await runMacro(macro, { artifactRoot });
  assert.equal(result.status, "success");
  const healed = result.commands.find((command) => command.id === "heal-click");
  assert.match(healed?.message ?? "", /Akıllı locator onarımı/);
});

test("iframe içindeki element frame hedefiyle çalıştırılır", async () => {
  const frameHtml = `<button id="inside">Frame action</button><p id="done"></p><script>document.querySelector('#inside').onclick=()=>document.querySelector('#done').textContent='frame-done';</script>`;
  const macro = baseMacro("Iframe Intelligence", [
    {
      id: "open",
      command: "open",
      target: "about:blank",
      value: `<!doctype html><iframe name="spectraFrame" srcdoc="${frameHtml.replaceAll('"', '&quot;')}"></iframe>`
    },
    {
      id: "frame-click",
      command: "click",
      frame: { name: "spectraFrame" },
      target: { strategy: "css", value: "#inside" }
    },
    {
      id: "frame-wait",
      command: "wait",
      frame: { name: "spectraFrame" },
      target: { strategy: "text", value: "frame-done", exact: true },
      value: "visible"
    }
  ]);

  const result = await runMacro(macro, { artifactRoot });
  assert.equal(result.status, "success");
});

test("switchPage yeni sekmeye geçer", async () => {
  const macro = baseMacro("Popup Intelligence", [
    {
      id: "open",
      command: "open",
      target: "about:blank",
      value: `<!doctype html><button id="launch">Popup aç</button><script>document.querySelector('#launch').onclick=()=>{const popup=window.open('', '_blank'); popup.document.write('<!doctype html><title>Spectra Popup</title><h1 id="popup-ready">popup-ready</h1>'); popup.document.close();};</script>`
    },
    {
      id: "launch",
      command: "click",
      target: { strategy: "css", value: "#launch" }
    },
    {
      id: "switch",
      command: "switchPage",
      target: "last",
      value: "auto",
      timeout: 2500
    },
    {
      id: "wait-popup",
      command: "wait",
      target: { strategy: "css", value: "#popup-ready" },
      value: "visible"
    }
  ]);

  const result = await runMacro(macro, { artifactRoot });
  assert.equal(result.status, "success");
});

test("extension tüm framelerde kayıt ve locator fingerprint desteği içerir", async () => {
  const manifest = JSON.parse(await readFile(path.join(root, "apps/recorder-extension/manifest.json"), "utf8"));
  const locator = await readFile(path.join(root, "apps/recorder-extension/content/locator.js"), "utf8");
  const content = await readFile(path.join(root, "apps/recorder-extension/content/content.js"), "utf8");
  const background = await readFile(path.join(root, "apps/recorder-extension/background/background.js"), "utf8");

  assert.equal(manifest.content_scripts[0].all_frames, true);
  assert.match(locator, /confidence/);
  assert.match(locator, /fingerprint/);
  assert.doesNotMatch(content, /window\.top !== window/);
  assert.match(background, /switchPage/);
});
