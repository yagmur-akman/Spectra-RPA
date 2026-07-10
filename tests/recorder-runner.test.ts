import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runMacro } from "../packages/automation-engine/src/index.js";
import type { SpectraMacro } from "../packages/macro-schema/src/index.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(currentDirectory, "..");

function browserOverrides() {
  return {
    headless: true,
    artifactRoot: path.join(projectRoot, "artifacts", "test-runs"),
    ...(process.env.SPECTRA_BROWSER_PATH
      ? { executablePath: process.env.SPECTRA_BROWSER_PATH }
      : {})
  };
}

test("Recorder select komutunu ve locator fallback zincirini Runner'da çalıştırır", async () => {
  const html = `
    <!doctype html>
    <html><body>
      <label for="city">Şehir</label>
      <select id="city">
        <option value="budva">Budva</option>
        <option value="podgorica">Podgorica</option>
      </select>
      <button type="button" onclick="document.querySelector('#result').textContent = 'Kaydedildi: ' + document.querySelector('#city').value">Kaydet</button>
      <p id="result"></p>
    </body></html>`;

  const macro: SpectraMacro = {
    name: "Recorder Compatibility Test",
    version: "1.0",
    commands: [
      { id: "001-open", command: "open", target: "about:blank", value: html },
      {
        id: "002-select",
        command: "select",
        target: {
          strategy: "css",
          value: "#missing-primary",
          fallbacks: [
            { strategy: "label", value: "Şehir", exact: true },
            { strategy: "css", value: "#city" }
          ]
        },
        value: "podgorica"
      },
      {
        id: "003-click",
        command: "click",
        target: {
          strategy: "role",
          role: "button",
          name: "Kaydet",
          exact: true,
          fallbacks: [{ strategy: "text", value: "Kaydet", exact: true }]
        }
      },
      {
        id: "004-wait",
        command: "wait",
        target: { strategy: "text", value: "Kaydedildi: podgorica", exact: true },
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
