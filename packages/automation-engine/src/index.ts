import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  chromium,
  type Browser,
  type BrowserContext,
  type LaunchOptions,
  type Page
} from "playwright";
import {
  validateMacro,
  type MacroCommand,
  type MacroVariable,
  type SpectraMacro
} from "../../macro-schema/src/index.js";
import { executeCommand } from "../../command-handlers/src/index.js";
import {
  evaluateCondition,
  parseIterationCount,
  type VariableBag
} from "../../variable-engine/src/index.js";
import {
  ensureDirectory,
  interpolate,
  resolveArtifactRoot,
  sanitizeFileName,
  SpectraLogger,
  type LogListener
} from "../../shared/src/index.js";

export interface DebugCommandContext {
  macroName: string;
  commandId: string;
  displayId: string;
  command: MacroCommand;
  commandIndex: number;
  prefix: string;
  variables: Record<string, MacroVariable>;
}

export type DebugFailureAction = "retry" | "continue" | "stop";

export interface DebugFailureContext extends DebugCommandContext {
  error: string;
  attempts: number;
  screenshotPath?: string;
}

export interface DebugRuntimeBinding {
  captureScreenshot(label?: string): Promise<string>;
}

export interface RunnerDebugController {
  beforeCommand(context: DebugCommandContext): Promise<void>;
  onCommandFailure?(context: DebugFailureContext): Promise<DebugFailureAction>;
  onVariables?(variables: Record<string, MacroVariable>): void;
  attachRuntime?(binding: DebugRuntimeBinding): void;
  detachRuntime?(): void;
}

export interface RunnerOverrides {
  headless?: boolean;
  slowMo?: number;
  defaultTimeout?: number;
  browserChannel?: "chrome" | "msedge" | "chromium";
  executablePath?: string;
  artifactRoot?: string;
  variables?: Record<string, MacroVariable>;
  logListener?: LogListener;
  signal?: AbortSignal;
  macroBaseDirectory?: string;
  maxSubMacroDepth?: number;
  macroStack?: string[];
  startCommandId?: string;
  debugController?: RunnerDebugController;
}

export interface CommandRunResult {
  id: string;
  command: string;
  status: "success" | "failed" | "stopped" | "skipped";
  startedAt: string;
  endedAt: string;
  durationMs: number;
  attempts: number;
  message: string;
  screenshotPath?: string;
}

export interface MacroRunResult {
  macroName: string;
  status: "success" | "failed" | "stopped";
  startedAt: string;
  endedAt: string;
  durationMs: number;
  commands: CommandRunResult[];
  variables: Record<string, MacroVariable>;
  reportPath: string;
}

interface BlockMap {
  ifBlocks: Map<number, { elseIndex?: number; endIndex: number }>;
  elseToEnd: Map<number, number>;
  whileToEnd: Map<number, number>;
  endWhileToStart: Map<number, number>;
  timesToEnd: Map<number, number>;
  endTimesToStart: Map<number, number>;
}

interface WorkflowRuntime {
  page: Page;
  context: BrowserContext;
  variables: VariableBag;
  defaultTimeout: number;
  artifactRoot: string;
  logger: SpectraLogger;
  signal?: AbortSignal;
  results: CommandRunResult[];
  failureState: { count: number };
  screenshotOnError: boolean;
  macroStack: string[];
  maxSubMacroDepth: number;
  startCommandId?: string;
  debugController?: RunnerDebugController;
}

interface WorkflowExecutionResult {
  status: "success" | "failed" | "stopped";
}

function formatError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function throwIfStopped(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new Error("Makro kullanıcı tarafından durduruldu.");
  }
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

  throwIfStopped(overrides.signal);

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
    throwIfStopped(overrides.signal);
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

async function capturePageScreenshot(
  macroName: string,
  label: string,
  page: Page,
  artifactRoot: string
): Promise<string> {
  const screenshotDirectory = path.join(artifactRoot, "screenshots");
  await ensureDirectory(screenshotDirectory);
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const fileName = `${sanitizeFileName(macroName)}-${sanitizeFileName(label)}-${timestamp}.png`;
  const screenshotPath = path.join(screenshotDirectory, fileName);
  await page.screenshot({ path: screenshotPath, fullPage: true });
  return screenshotPath;
}

async function captureFailureScreenshot(
  macroName: string,
  command: MacroCommand,
  page: Page,
  artifactRoot: string
): Promise<string> {
  return capturePageScreenshot(macroName, command.id, page, artifactRoot);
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

function buildBlockMap(commands: MacroCommand[]): BlockMap {
  const map: BlockMap = {
    ifBlocks: new Map(),
    elseToEnd: new Map(),
    whileToEnd: new Map(),
    endWhileToStart: new Map(),
    timesToEnd: new Map(),
    endTimesToStart: new Map()
  };
  const stack: Array<{ type: "if" | "while" | "times"; index: number; elseIndex?: number }> = [];

  commands.forEach((command, index) => {
    if (command.command === "if" || command.command === "while" || command.command === "times") {
      stack.push({ type: command.command, index });
      return;
    }

    if (command.command === "else") {
      const current = stack.at(-1);
      if (current?.type === "if") current.elseIndex = index;
      return;
    }

    if (command.command === "endIf") {
      const current = stack.pop();
      if (current?.type === "if") {
        map.ifBlocks.set(current.index, {
          ...(current.elseIndex !== undefined ? { elseIndex: current.elseIndex } : {}),
          endIndex: index
        });
        if (current.elseIndex !== undefined) map.elseToEnd.set(current.elseIndex, index);
      }
      return;
    }

    if (command.command === "endWhile") {
      const current = stack.pop();
      if (current?.type === "while") {
        map.whileToEnd.set(current.index, index);
        map.endWhileToStart.set(index, current.index);
      }
      return;
    }

    if (command.command === "endTimes") {
      const current = stack.pop();
      if (current?.type === "times") {
        map.timesToEnd.set(current.index, index);
        map.endTimesToStart.set(index, current.index);
      }
    }
  });

  return map;
}

function resultId(prefix: string, commandId: string): string {
  return prefix ? `${prefix}/${commandId}` : commandId;
}

function createDebugContext(
  macroName: string,
  command: MacroCommand,
  commandIndex: number,
  prefix: string,
  variables: VariableBag
): DebugCommandContext {
  return {
    macroName,
    commandId: command.id,
    displayId: resultId(prefix, command.id),
    command,
    commandIndex,
    prefix,
    variables: { ...variables }
  };
}

function addInstantResult(
  runtime: WorkflowRuntime,
  prefix: string,
  command: MacroCommand,
  status: CommandRunResult["status"],
  message: string
): void {
  const now = new Date().toISOString();
  runtime.results.push({
    id: resultId(prefix, command.id),
    command: command.command,
    status,
    startedAt: now,
    endedAt: now,
    durationMs: 0,
    attempts: status === "skipped" ? 0 : 1,
    message
  });

  if (status === "success") runtime.logger.success(message, resultId(prefix, command.id));
  if (status === "skipped") runtime.logger.info(message, resultId(prefix, command.id));
}

function addSkippedRange(
  runtime: WorkflowRuntime,
  commands: MacroCommand[],
  from: number,
  toExclusive: number,
  prefix: string,
  reason: string
): void {
  for (let index = from; index < toExclusive; index += 1) {
    const command = commands[index];
    if (command) addInstantResult(runtime, prefix, command, "skipped", reason);
  }
}

function errorPolicy(command: MacroCommand): "stop" | "continue" {
  if (command.onError) return command.onError;
  return command.continueOnError ? "continue" : "stop";
}

async function executeWithRetry(
  macroName: string,
  command: MacroCommand,
  runtime: WorkflowRuntime,
  prefix: string,
  debugContext: DebugCommandContext,
  action: () => Promise<string>
): Promise<{ succeeded: boolean; shouldContinue: boolean; stopped: boolean }> {
  const commandStartedAt = new Date();
  const automaticAttempts = (command.retry ?? 0) + 1;
  let attempts = 0;
  let allowedAttempts = automaticAttempts;
  let lastError: unknown;
  const displayId = resultId(prefix, command.id);

  runtime.logger.info(`Komut çalışıyor: ${command.command}`, displayId);

  while (true) {
    while (attempts < allowedAttempts) {
      attempts += 1;
      try {
        throwIfStopped(runtime.signal);
        const message = await action();
        throwIfStopped(runtime.signal);
        const endedAt = new Date();
        runtime.results.push({
          id: displayId,
          command: command.command,
          status: "success",
          startedAt: commandStartedAt.toISOString(),
          endedAt: endedAt.toISOString(),
          durationMs: endedAt.getTime() - commandStartedAt.getTime(),
          attempts,
          message
        });
        runtime.logger.success(message, displayId);
        runtime.debugController?.onVariables?.({ ...runtime.variables });
        return { succeeded: true, shouldContinue: true, stopped: false };
      } catch (error) {
        lastError = error;
        if (runtime.signal?.aborted) {
          const endedAt = new Date();
          runtime.results.push({
            id: displayId,
            command: command.command,
            status: "stopped",
            startedAt: commandStartedAt.toISOString(),
            endedAt: endedAt.toISOString(),
            durationMs: endedAt.getTime() - commandStartedAt.getTime(),
            attempts,
            message: "Makro kullanıcı tarafından durduruldu."
          });
          runtime.logger.warn("Komut kullanıcı tarafından durduruldu.", displayId);
          return { succeeded: false, shouldContinue: false, stopped: true };
        }
        if (attempts < allowedAttempts) {
          runtime.logger.warn(
            `Deneme ${attempts}/${allowedAttempts} başarısız. Tekrar deneniyor: ${formatError(error)}`,
            displayId
          );
        }
      }
    }

    let screenshotPath: string | undefined;
    if (runtime.screenshotOnError) {
      try {
        screenshotPath = await captureFailureScreenshot(
          macroName,
          { ...command, id: displayId },
          runtime.page,
          runtime.artifactRoot
        );
        runtime.logger.info(`Hata ekran görüntüsü: ${screenshotPath}`, displayId);
      } catch (screenshotError) {
        runtime.logger.warn(
          `Hata ekran görüntüsü alınamadı: ${formatError(screenshotError)}`,
          displayId
        );
      }
    }

    const message = formatError(lastError);
    const decision = runtime.debugController?.onCommandFailure
      ? await runtime.debugController.onCommandFailure({
          ...debugContext,
          variables: { ...runtime.variables },
          error: message,
          attempts,
          ...(screenshotPath ? { screenshotPath } : {})
        })
      : undefined;

    if (decision === "retry") {
      runtime.logger.warn("Debugger yeniden deneme isteği gönderdi.", displayId);
      allowedAttempts = attempts + 1;
      continue;
    }

    const endedAt = new Date();
    runtime.results.push({
      id: displayId,
      command: command.command,
      status: "failed",
      startedAt: commandStartedAt.toISOString(),
      endedAt: endedAt.toISOString(),
      durationMs: endedAt.getTime() - commandStartedAt.getTime(),
      attempts,
      message,
      ...(screenshotPath ? { screenshotPath } : {})
    });
    runtime.failureState.count += 1;
    runtime.logger.error(message, displayId);
    runtime.debugController?.onVariables?.({ ...runtime.variables });

    return {
      succeeded: false,
      shouldContinue:
        decision === "continue"
          ? true
          : decision === "stop"
            ? false
            : errorPolicy(command) === "continue",
      stopped: false
    };
  }
}

function mergeMacroDefaults(macro: SpectraMacro, variables: VariableBag): void {
  for (const [key, value] of Object.entries(macro.variables ?? {})) {
    if (variables[key] === undefined) variables[key] = value;
  }
}

async function selectPageForCommand(
  command: MacroCommand,
  runtime: WorkflowRuntime
): Promise<Page> {
  const timeout = command.timeout ?? runtime.defaultTimeout;
  const requested = interpolate(
    typeof command.target === "string" ? command.target : "last",
    runtime.variables
  );
  const mode = (command.value ?? "auto").toLowerCase();
  const deadline = Date.now() + timeout;

  while (Date.now() <= deadline) {
    const pages = runtime.context.pages().filter((page) => !page.isClosed());
    let selected: Page | undefined;

    if (!requested || requested === "last") {
      selected = pages.filter((page) => page !== runtime.page).at(-1);
    } else if (requested === "first") {
      selected = pages.find((page) => page !== runtime.page) ?? pages[0];
    } else if (mode === "title") {
      for (const page of pages) {
        const title = await page.title().catch(() => "");
        if (title.includes(requested)) {
          selected = page;
          break;
        }
      }
    } else {
      selected = pages.find((page) => page.url().includes(requested));
      if (!selected && mode === "auto") {
        for (const page of pages) {
          const title = await page.title().catch(() => "");
          if (title.includes(requested)) {
            selected = page;
            break;
          }
        }
      }
    }

    if (selected) {
      await selected.waitForLoadState("domcontentloaded", { timeout: Math.min(2500, timeout) }).catch(() => undefined);
      selected.setDefaultTimeout(runtime.defaultTimeout);
      return selected;
    }

    await new Promise((resolve) => setTimeout(resolve, 120));
  }

  throw new Error(`Sekme veya popup bulunamadı: ${requested || "last"}`);
}

async function executeWorkflow(
  macro: SpectraMacro,
  runtime: WorkflowRuntime,
  baseDirectory: string,
  prefix = ""
): Promise<WorkflowExecutionResult> {
  mergeMacroDefaults(macro, runtime.variables);
  const failureCountAtStart = runtime.failureState.count;
  const commands = macro.commands;
  const blocks = buildBlockMap(commands);
  const whileIterations = new Map<number, number>();
  const timesStates = new Map<number, { count: number; current: number; variable: string }>();
  let index = 0;

  if (!prefix && runtime.startCommandId) {
    const requestedIndex = commands.findIndex((command) => command.id === runtime.startCommandId);
    if (requestedIndex < 0) {
      throw new Error(`Başlangıç komutu bulunamadı: ${runtime.startCommandId}`);
    }
    if (requestedIndex > 0) {
      addSkippedRange(
        runtime,
        commands,
        0,
        requestedIndex,
        prefix,
        `Çalıştırma ${runtime.startCommandId} komutundan başlatıldığı için atlandı.`
      );
    }
    index = requestedIndex;
  }

  while (index < commands.length) {
    if (runtime.signal?.aborted) return { status: "stopped" };
    const command = commands[index];
    if (!command) break;
    const debugContext = createDebugContext(macro.name, command, index, prefix, runtime.variables);
    await runtime.debugController?.beforeCommand(debugContext);
    if (runtime.signal?.aborted) return { status: "stopped" };

    if (command.command === "if") {
      let matches = false;
      const outcome = await executeWithRetry(macro.name, command, runtime, prefix, debugContext, async () => {
        matches = evaluateCondition(command.condition!, runtime.variables);
        return `Koşul sonucu: ${matches ? "true" : "false"}`;
      });
      if (outcome.stopped) return { status: "stopped" };
      if (!outcome.succeeded) {
        if (!outcome.shouldContinue) return { status: "failed" };
        const block = blocks.ifBlocks.get(index)!;
        addSkippedRange(
          runtime,
          commands,
          index + 1,
          block.endIndex + 1,
          prefix,
          "if koşulu değerlendirilemediği için blok atlandı."
        );
        index = block.endIndex + 1;
        continue;
      }

      if (matches) {
        index += 1;
      } else {
        const block = blocks.ifBlocks.get(index)!;
        const destination = block.elseIndex !== undefined ? block.elseIndex + 1 : block.endIndex + 1;
        addSkippedRange(
          runtime,
          commands,
          index + 1,
          block.elseIndex !== undefined ? block.elseIndex + 1 : block.endIndex + 1,
          prefix,
          "Koşul false olduğu için atlandı."
        );
        index = destination;
      }
      continue;
    }

    if (command.command === "else") {
      const endIndex = blocks.elseToEnd.get(index)!;
      addInstantResult(runtime, prefix, command, "success", "if dalı çalıştığı için else dalı atlandı.");
      addSkippedRange(
        runtime,
        commands,
        index + 1,
        endIndex + 1,
        prefix,
        "else dalı atlandı."
      );
      index = endIndex + 1;
      continue;
    }

    if (command.command === "endIf") {
      addInstantResult(runtime, prefix, command, "success", "if bloğu tamamlandı.");
      index += 1;
      continue;
    }

    if (command.command === "while") {
      const endIndex = blocks.whileToEnd.get(index)!;
      const nextIteration = (whileIterations.get(index) ?? 0) + 1;
      const maximum = command.maxIterations ?? 1000;
      let matches = false;
      const outcome = await executeWithRetry(macro.name, command, runtime, prefix, debugContext, async () => {
        matches = evaluateCondition(command.condition!, runtime.variables);
        if (matches && nextIteration > maximum) {
          throw new Error(`while güvenlik sınırı aşıldı (${maximum} iterasyon).`);
        }
        return `while koşulu: ${matches ? "true" : "false"}`;
      });
      if (outcome.stopped) return { status: "stopped" };
      if (!outcome.succeeded) {
        if (!outcome.shouldContinue) return { status: "failed" };
        index = endIndex + 1;
        continue;
      }

      if (!matches) {
        whileIterations.delete(index);
        addSkippedRange(
          runtime,
          commands,
          index + 1,
          endIndex + 1,
          prefix,
          "while koşulu false olduğu için atlandı."
        );
        index = endIndex + 1;
        continue;
      }

      whileIterations.set(index, nextIteration);
      index += 1;
      continue;
    }

    if (command.command === "endWhile") {
      addInstantResult(runtime, prefix, command, "success", "while iterasyonu tamamlandı.");
      index = blocks.endWhileToStart.get(index)!;
      continue;
    }

    if (command.command === "times") {
      const endIndex = blocks.timesToEnd.get(index)!;
      let state = timesStates.get(index);
      if (!state) {
        let count = 0;
        const outcome = await executeWithRetry(macro.name, command, runtime, prefix, debugContext, async () => {
          count = parseIterationCount(command.value ?? "0", runtime.variables);
          return `times döngüsü ${count} kez çalışacak.`;
        });
        if (outcome.stopped) return { status: "stopped" };
        if (!outcome.succeeded) {
          if (!outcome.shouldContinue) return { status: "failed" };
          index = endIndex + 1;
          continue;
        }

        state = {
          count,
          current: 1,
          variable: command.variable?.trim() || "INDEX"
        };
        if (count === 0) {
          addSkippedRange(
            runtime,
            commands,
            index + 1,
            endIndex + 1,
            prefix,
            "times tekrar sayısı 0 olduğu için atlandı."
          );
          index = endIndex + 1;
          continue;
        }
        timesStates.set(index, state);
      }

      runtime.variables[state.variable] = state.current;
      index += 1;
      continue;
    }

    if (command.command === "endTimes") {
      const startIndex = blocks.endTimesToStart.get(index)!;
      const state = timesStates.get(startIndex)!;
      addInstantResult(
        runtime,
        prefix,
        command,
        "success",
        `times iterasyonu ${state.current}/${state.count} tamamlandı.`
      );
      state.current += 1;
      if (state.current <= state.count) {
        runtime.variables[state.variable] = state.current;
        index = startIndex + 1;
      } else {
        timesStates.delete(startIndex);
        index += 1;
      }
      continue;
    }

    if (command.command === "switchPage") {
      const outcome = await executeWithRetry(macro.name, command, runtime, prefix, debugContext, async () => {
        const selected = await selectPageForCommand(command, runtime);
        runtime.page = selected;
        return `Aktif sekme değiştirildi: ${selected.url() || "about:blank"}`;
      });

      if (outcome.stopped) return { status: "stopped" };
      if (!outcome.succeeded && !outcome.shouldContinue) return { status: "failed" };
      index += 1;
      continue;
    }

    if (command.command === "runMacro") {
      const outcome = await executeWithRetry(macro.name, command, runtime, prefix, debugContext, async () => {
        const requestedPath = interpolate(command.target as string, runtime.variables);
        const childPath = path.isAbsolute(requestedPath)
          ? requestedPath
          : path.resolve(baseDirectory, requestedPath);
        const normalizedPath = path.normalize(childPath);

        if (runtime.macroStack.includes(normalizedPath)) {
          throw new Error(`Döngüsel alt makro çağrısı engellendi: ${normalizedPath}`);
        }
        if (runtime.macroStack.length >= runtime.maxSubMacroDepth) {
          throw new Error(`Alt makro derinlik sınırı aşıldı (${runtime.maxSubMacroDepth}).`);
        }

        const childMacro = await loadMacroFromFile(normalizedPath);
        runtime.logger.info(`Alt makro başlatıldı: ${childMacro.name}`, resultId(prefix, command.id));
        runtime.macroStack.push(normalizedPath);
        try {
          const childPrefix = resultId(prefix, command.id);
          const childResult = await executeWorkflow(
            childMacro,
            runtime,
            path.dirname(normalizedPath),
            childPrefix
          );
          if (childResult.status === "stopped") {
            throwIfStopped(runtime.signal);
          }
          if (childResult.status === "failed") {
            throw new Error(`Alt makro başarısız: ${childMacro.name}`);
          }
        } finally {
          runtime.macroStack.pop();
        }
        return `Alt makro tamamlandı: ${childMacro.name}`;
      });

      if (outcome.stopped) return { status: "stopped" };
      if (!outcome.succeeded && !outcome.shouldContinue) return { status: "failed" };
      index += 1;
      continue;
    }

    const outcome = await executeWithRetry(macro.name, command, runtime, prefix, debugContext, async () => {
      const output = await executeCommand(command, {
        page: runtime.page,
        variables: runtime.variables,
        defaultTimeout: runtime.defaultTimeout
      });
      return output.message;
    });

    if (outcome.stopped) return { status: "stopped" };
    if (!outcome.succeeded && !outcome.shouldContinue) return { status: "failed" };
    index += 1;
  }

  return {
    status: runtime.failureState.count > failureCountAtStart ? "failed" : "success"
  };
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
  const variables: VariableBag = {
    ...(macro.variables ?? {}),
    ...(overrides.variables ?? {})
  };
  let browser: Browser | undefined;
  let stopped = overrides.signal?.aborted ?? false;
  let stopLogged = false;

  const markStopped = (): void => {
    stopped = true;
    if (!stopLogged) {
      logger.warn("Durdurma isteği alındı. Tarayıcı kapatılıyor.");
      stopLogged = true;
    }
    if (browser) void browser.close().catch(() => undefined);
  };

  overrides.signal?.addEventListener("abort", markStopped, { once: true });
  logger.info(`Makro başlatıldı: ${macro.name}`);

  try {
    throwIfStopped(overrides.signal);
    browser = await launchSpectraBrowser(macro, overrides, logger);
    throwIfStopped(overrides.signal);

    const context = await browser.newContext({
      viewport: macro.settings?.viewport ?? { width: 1440, height: 900 }
    });
    const page = await context.newPage();
    page.setDefaultTimeout(defaultTimeout);
    const runtime: WorkflowRuntime = {
      page,
      context,
      variables,
      defaultTimeout,
      artifactRoot,
      logger,
      ...(overrides.signal ? { signal: overrides.signal } : {}),
      results: commandResults,
      failureState: { count: 0 },
      screenshotOnError: macro.settings?.screenshotOnError ?? true,
      macroStack: [...(overrides.macroStack ?? [])],
      maxSubMacroDepth: overrides.maxSubMacroDepth ?? 10,
      ...(overrides.startCommandId ? { startCommandId: overrides.startCommandId } : {}),
      ...(overrides.debugController ? { debugController: overrides.debugController } : {})
    };
    overrides.debugController?.attachRuntime?.({
      captureScreenshot: (label = "debug") =>
        capturePageScreenshot(macro.name, label, runtime.page, artifactRoot)
    });
    overrides.debugController?.onVariables?.({ ...variables });

    const execution = await executeWorkflow(
      macro,
      runtime,
      path.resolve(overrides.macroBaseDirectory ?? process.cwd())
    );
    stopped = execution.status === "stopped" || stopped;
  } catch (error) {
    if (overrides.signal?.aborted) {
      stopped = true;
    } else {
      throw error;
    }
  } finally {
    overrides.debugController?.detachRuntime?.();
    overrides.signal?.removeEventListener("abort", markStopped);
    if (browser && (stopped || (macro.settings?.closeBrowser ?? true))) {
      try {
        await browser.close();
        logger.info("Tarayıcı kapatıldı.");
      } catch {
        logger.info("Tarayıcı zaten kapalı.");
      }
    }
  }

  const endedAtDate = new Date();
  const status: MacroRunResult["status"] = stopped
    ? "stopped"
    : commandResults.some((result) => result.status === "failed")
      ? "failed"
      : "success";
  const partialResult = {
    macroName: macro.name,
    status,
    startedAt: startedAtDate.toISOString(),
    endedAt: endedAtDate.toISOString(),
    durationMs: endedAtDate.getTime() - startedAtDate.getTime(),
    commands: commandResults,
    variables: { ...variables }
  };
  const reportPath = await writeRunReport(partialResult, artifactRoot);
  const result: MacroRunResult = { ...partialResult, reportPath };

  if (result.status === "success") {
    logger.success(`Makro tamamlandı. Rapor: ${reportPath}`);
  } else if (result.status === "stopped") {
    logger.warn(`Makro durduruldu. Rapor: ${reportPath}`);
  } else {
    logger.error(`Makro başarısız tamamlandı. Rapor: ${reportPath}`);
  }

  return result;
}

export async function runMacroFile(
  filePath: string,
  overrides: RunnerOverrides = {}
): Promise<MacroRunResult> {
  const absolutePath = path.resolve(filePath);
  const macro = await loadMacroFromFile(absolutePath);
  return runMacro(macro, {
    ...overrides,
    macroBaseDirectory: path.dirname(absolutePath),
    macroStack: [absolutePath]
  });
}
