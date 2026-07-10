#!/usr/bin/env node
import path from "node:path";
import { runMacroFile } from "../../../packages/automation-engine/src/index.js";

interface CliOptions {
  macroPath?: string;
  headless?: boolean;
  slowMo?: number;
  defaultTimeout?: number;
  browserChannel?: "chrome" | "msedge" | "chromium";
  executablePath?: string;
  help: boolean;
}

function printHelp(): void {
  console.log(`
Spectra Runner v0.4.0

Kullanım:
  npm run run -- <makro.json> [seçenekler]

Seçenekler:
  --headless               Tarayıcıyı görünmeden çalıştırır.
  --headed                 Tarayıcıyı görünür çalıştırır.
  --slow-mo <ms>           Komutlar arasında Playwright yavaşlatması uygular.
  --timeout <ms>           Varsayılan komut zaman aşımını belirler.
  --browser <kanal>        chrome, msedge veya chromium.
  --executable <yol>       Tarayıcı executable dosyasının tam yolu.
  --help                   Bu yardımı gösterir.

Örnek:
  npm run run -- macros/google-search.json --headed --slow-mo 250
`);
}

function parsePositiveNumber(raw: string | undefined, flag: string): number {
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${flag} için geçerli bir sayı verilmelidir.`);
  }
  return value;
}

function parseArgs(args: string[]): CliOptions {
  const options: CliOptions = { help: false };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];

    if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg === "--headless") {
      options.headless = true;
    } else if (arg === "--headed") {
      options.headless = false;
    } else if (arg === "--slow-mo") {
      options.slowMo = parsePositiveNumber(args[++index], "--slow-mo");
    } else if (arg === "--timeout") {
      options.defaultTimeout = parsePositiveNumber(args[++index], "--timeout");
    } else if (arg === "--browser") {
      const channel = args[++index];
      if (!channel || !["chrome", "msedge", "chromium"].includes(channel)) {
        throw new Error("--browser değeri chrome, msedge veya chromium olmalıdır.");
      }
      options.browserChannel = channel as NonNullable<CliOptions["browserChannel"]>;
    } else if (arg === "--executable") {
      const executable = args[++index];
      if (!executable) {
        throw new Error("--executable için dosya yolu verilmelidir.");
      }
      options.executablePath = executable;
    } else if (arg?.startsWith("--")) {
      throw new Error(`Bilinmeyen seçenek: ${arg}`);
    } else if (!options.macroPath && arg) {
      options.macroPath = path.resolve(arg);
    } else if (arg) {
      throw new Error(`Beklenmeyen argüman: ${arg}`);
    }
  }

  return options;
}

async function main(): Promise<void> {
  try {
    const options = parseArgs(process.argv.slice(2));
    if (options.help || !options.macroPath) {
      printHelp();
      process.exitCode = options.help ? 0 : 1;
      return;
    }

    const result = await runMacroFile(options.macroPath, {
      ...(options.headless !== undefined ? { headless: options.headless } : {}),
      ...(options.slowMo !== undefined ? { slowMo: options.slowMo } : {}),
      ...(options.defaultTimeout !== undefined
        ? { defaultTimeout: options.defaultTimeout }
        : {}),
      ...(options.browserChannel ? { browserChannel: options.browserChannel } : {}),
      ...(options.executablePath ? { executablePath: options.executablePath } : {})
    });

    process.exitCode = result.status === "success" ? 0 : 1;
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}

await main();
