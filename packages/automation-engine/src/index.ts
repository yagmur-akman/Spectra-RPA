import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium, type Browser, type LaunchOptions } from "playwright";
import {
  validateMacro,
  type MacroCommand,
  type SpectraMacro
} from "../../macro-schema/src/index.js";
import { executeCommand } from "../../command-handlers/src/index.js";
import {
  ensureDirectory,
  resolveArtifactRoot,
  sanitizeFileName,
  SpectraLogger,
  type LogListener
} from "../../shared/src/index.js";

export interface RunnerOverrides {
  headless?: boolean;
  slowMo?: number;
  defaultTimeout?: number;
  browserChannel?: "chrome" | "msedge" | "chromium";
  executablePath?: string;
  artifactRoot?: string;
  logListener?: LogListener;
}

export interface CommandRunResult {
  id: string;
  command: string;
  status: "success" | "failed";
  startedAt: string;
  endedAt: string;
  durationMs: number;
  attempts: number;
  message: string;
  screenshotPath?: string;
}

export interface MacroRunResult {
  macroName: string;
  status: "success" | "failed";
  startedAt: string;
  endedAt: string;
  durationMs: number;
  commands: CommandRunResult[];
  reportPath: string;
}

function formatError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function loadMacroFromFile(filePath: string): Promise<SpectraMacro> {
  const absolutePath = path.resolve(filePath);
  const contents = await readFile(absolutePath, "utf8");

  let parsed: unknown;
  try {
    parsed = JSON.parse(contents);
  } catch (error) {
    throw new Error(`JSON okunamadı (${absolutePath}): ${formatError(error)}`);
  }

  return validateMacro(parsed);
}

async function launchSpectraBrowser(
  macro: SpectraMacro,
  overrides: RunnerOverrides,
  logger: SpectraLogger
): Promise<Browser> {
  const requestedChannel = overrides.browserChannel ?? macro.settings?.browserChannel;
  const executablePath = overrides.executablePath ?? process.env.SPECTRA_BROWSER_PATH;
  const commonOptions: LaunchOptions = {
    headless: overrides.headless ?? macro.settings?.headless ?? false,
    slowMo: overrides.slowMo ?? macro.settings?.slowMo ?? 0,
    ...(executablePath ? { executablePath } : {})
  };

  if (executablePath) {
    logger.info(`Tarayıcı özel yoldan başlatılıyor: ${executablePath}`);
    return chromium.launch(commonOptions);
  }

  if (requestedChannel && requestedChannel !== "chromium") {
    logger.info(`Tarayıcı kanalı kullanılıyor: ${requestedChannel}`);
    return chromium.launch({ ...commonOptions, channel: requestedChannel });
  }

  if (requestedChannel === "chromium") {
    logger.info("Playwright Chromium başlatılıyor.");
    return chromium.launch(commonOptions);
  }

  try {
    logger.info("Yüklü Google Chrome aranıyor.");
    return await chromium.launch({ ...commonOptions, channel: "chrome" });
  } catch (chromeError) {
    logger.warn(`Google Chrome başlatılamadı: ${formatError(chromeError)}`);
    logger.info("Playwright Chromium ile tekrar deneniyor.");
    try {
      return await chromium.launch(commonOptions);
    } catch (chromiumError) {
      throw new Error(
        "Tarayıcı başlatılamadı. Google Chrome kurulu olmalı veya `npm run install:browser` çalıştırılmalıdır. " +
          `Ayrıntı: ${formatError(chromiumError)}`
      );
    }
  }
}

async function captureFailureScreenshot(
  macroName: string,
  command: MacroCommand,
  page: import("playwright").Page,
  artifactRoot: string
): Promise<string> {
  const screenshotDirectory = path.join(artifactRoot, "screenshots");
  await ensureDirectory(screenshotDirectory);
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const fileName = `${sanitizeFileName(macroName)}-${sanitizeFileName(command.id)}-${timestamp}.png`;
  const screenshotPath = path.join(screenshotDirectory, fileName);
  await page.screenshot({ path: screenshotPath, fullPage: true });
  return screenshotPath;
}

async function writeRunReport(
  result: Omit<MacroRunResult, "reportPath">,
  artifactRoot: string
): Promise<string> {
  const reportDirectory = path.join(artifactRoot, "runs");
  await ensureDirectory(reportDirectory);
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const reportPath = path.join(
    reportDirectory,
    `${sanitizeFileName(result.macroName)}-${timestamp}.json`
  );
  await writeFile(reportPath, JSON.stringify(result, null, 2), "utf8");
  return reportPath;
}

export async function runMacro(
  macroInput: SpectraMacro | unknown,
  overrides: RunnerOverrides = {}
): Promise<MacroRunResult> {
  const macro = validateMacro(macroInput);
  const logger = new SpectraLogger(overrides.logListener);
  const artifactRoot = resolveArtifactRoot(overrides.artifactRoot);
  const defaultTimeout =
    overrides.defaultTimeout ?? macro.settings?.defaultTimeout ?? 10_000;
  const startedAtDate = new Date();
  const commandResults: CommandRunResult[] = [];
  let browser: Browser | undefined;

  logger.info(`Makro başlatıldı: ${macro.name}`);

  try {
    browser = await launchSpectraBrowser(macro, overrides, logger);
    const context = await browser.newContext({
      viewport: macro.settings?.viewport ?? { width: 1440, height: 900 }
    });
    const page = await context.newPage();
    page.setDefaultTimeout(defaultTimeout);

    for (const command of macro.commands) {
      const commandStartedAt = new Date();
      const maximumAttempts = (command.retry ?? 0) + 1;
      let attempts = 0;
      let completed = false;
      let lastError: unknown;

      logger.info(`Komut çalışıyor: ${command.command}`, command.id);

      while (attempts < maximumAttempts && !completed) {
        attempts += 1;
        try {
          const output = await executeCommand(command, {
            page,
            variables: { ...(macro.variables ?? {}) },
            defaultTimeout
          });
          completed = true;
          const endedAt = new Date();
          commandResults.push({
            id: command.id,
            command: command.command,
            status: "success",
            startedAt: commandStartedAt.toISOString(),
            endedAt: endedAt.toISOString(),
            durationMs: endedAt.getTime() - commandStartedAt.getTime(),
            attempts,
            message: output.message
          });
          logger.success(output.message, command.id);
        } catch (error) {
          lastError = error;
          if (attempts < maximumAttempts) {
            logger.warn(
              `Deneme ${attempts}/${maximumAttempts} başarısız. Tekrar deneniyor: ${formatError(error)}`,
              command.id
            );
          }
        }
      }

      if (!completed) {
        const endedAt = new Date();
        let screenshotPath: string | undefined;
        if (macro.settings?.screenshotOnError ?? true) {
          try {
            screenshotPath = await captureFailureScreenshot(
              macro.name,
              command,
              page,
              artifactRoot
            );
            logger.info(`Hata ekran görüntüsü: ${screenshotPath}`, command.id);
          } catch (screenshotError) {
            logger.warn(
              `Hata ekran görüntüsü alınamadı: ${formatError(screenshotError)}`,
              command.id
            );
          }
        }

        const message = formatError(lastError);
        commandResults.push({
          id: command.id,
          command: command.command,
          status: "failed",
          startedAt: commandStartedAt.toISOString(),
          endedAt: endedAt.toISOString(),
          durationMs: endedAt.getTime() - commandStartedAt.getTime(),
          attempts,
          message,
          ...(screenshotPath ? { screenshotPath } : {})
        });
        logger.error(message, command.id);

        if (!command.continueOnError) {
          break;
        }
      }
    }
  } finally {
    if (browser && (macro.settings?.closeBrowser ?? true)) {
      await browser.close();
      logger.info("Tarayıcı kapatıldı.");
    }
  }

  const endedAtDate = new Date();
  const partialResult = {
    macroName: macro.name,
    status: commandResults.some((result) => result.status === "failed")
      ? ("failed" as const)
      : ("success" as const),
    startedAt: startedAtDate.toISOString(),
    endedAt: endedAtDate.toISOString(),
    durationMs: endedAtDate.getTime() - startedAtDate.getTime(),
    commands: commandResults
  };
  const reportPath = await writeRunReport(partialResult, artifactRoot);
  const result: MacroRunResult = { ...partialResult, reportPath };

  if (result.status === "success") {
    logger.success(`Makro tamamlandı. Rapor: ${reportPath}`);
  } else {
    logger.error(`Makro başarısız tamamlandı. Rapor: ${reportPath}`);
  }

  return result;
}

export async function runMacroFile(
  filePath: string,
  overrides: RunnerOverrides = {}
): Promise<MacroRunResult> {
  const macro = await loadMacroFromFile(filePath);
  return runMacro(macro, overrides);
}
