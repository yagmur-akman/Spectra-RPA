import { fork, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { cp, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  shell,
  type OpenDialogOptions,
  type SaveDialogOptions
} from "electron";
import type { MacroVariable, SpectraMacro } from "../../../packages/macro-schema/src/index.js";
import { validateMacro } from "../../../packages/macro-schema/src/index.js";
import { ensureDirectory, sanitizeFileName } from "../../../packages/shared/src/index.js";
import {
  createMacroSummary,
  readMacroSummary,
  type MacroSummary
} from "./macro-library.js";
import { MacroLibraryService, type RecorderImportResult } from "./library-service.js";
import { RecorderBridgeServer } from "./recorder-bridge.js";
import { SettingsService, type SpectraSettings } from "./settings-service.js";
import { cleanupArtifacts, type CleanupResult } from "./maintenance-service.js";
import { createBackup, restoreBackup } from "./backup-service.js";
import { createDiagnosticsReport } from "./diagnostics-service.js";

interface DebugRunOptions {
  enabled?: boolean;
  pauseOnStart?: boolean;
  breakpoints?: string[];
  startCommandId?: string;
}

interface RunOptions {
  headless?: boolean;
  slowMo?: number;
  defaultTimeout?: number;
  browserChannel?: "chrome" | "msedge" | "chromium";
  variables?: Record<string, MacroVariable>;
  debug?: DebugRunOptions;
}

interface RunRequest {
  macroPath: string;
  options?: RunOptions;
}

interface SaveMacroRequest {
  macro: SpectraMacro | unknown;
  currentPath?: string;
  saveAs?: boolean;
}

interface WorkerEnvelope {
  type?: string;
  entry?: unknown;
  result?: unknown;
  message?: string;
  event?: string;
  [key: string]: unknown;
}

interface RunHistoryItem {
  reportPath: string;
  fileName: string;
  macroName: string;
  status: "success" | "failed" | "stopped" | "unknown";
  startedAt: string;
  endedAt: string;
  durationMs: number;
  failedCommands: number;
  screenshotCount: number;
  modifiedAt: string;
}

interface ActiveRun {
  runId: string;
  worker: ChildProcess;
  macroPath: string;
  terminalEventReceived: boolean;
}

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const developmentRoot = path.resolve(currentDirectory, "../../../..");

interface RuntimePaths {
  appRoot: string;
  dataRoot: string;
  macrosRoot: string;
  artifactRoot: string;
  storageRoot: string;
  recorderPath: string;
  seedMacrosPath: string;
  rendererPath: string;
  preloadPath: string;
  workerPath: string;
}

let runtimePaths: RuntimePaths;
let mainWindow: BrowserWindow | null = null;
let activeRun: ActiveRun | null = null;
let libraryService: MacroLibraryService;
let recorderBridge: RecorderBridgeServer;
let settingsService: SettingsService;

function resolveRuntimePaths(): RuntimePaths {
  const appRoot = app.isPackaged ? app.getAppPath() : developmentRoot;
  const portableRoot = process.env.PORTABLE_EXECUTABLE_DIR;
  const dataRoot = app.isPackaged
    ? portableRoot
      ? path.join(portableRoot, "Spectra-Data")
      : app.getPath("userData")
    : developmentRoot;
  return {
    appRoot,
    dataRoot,
    macrosRoot: path.join(dataRoot, "macros"),
    artifactRoot: path.join(dataRoot, "artifacts"),
    storageRoot: path.join(dataRoot, "storage"),
    recorderPath: app.isPackaged
      ? path.join(process.resourcesPath, "recorder-extension")
      : path.join(developmentRoot, "apps", "recorder-extension"),
    seedMacrosPath: app.isPackaged
      ? path.join(process.resourcesPath, "seed-macros")
      : path.join(developmentRoot, "macros"),
    rendererPath: path.join(appRoot, "apps", "desktop", "renderer", "index.html"),
    preloadPath: path.join(appRoot, "apps", "desktop", "preload.cjs"),
    workerPath: path.join(appRoot, "dist", "apps", "runner", "src", "desktop-worker.js")
  };
}

async function seedPackagedData(): Promise<void> {
  await ensureDirectory(runtimePaths.macrosRoot);
  await ensureDirectory(path.join(runtimePaths.artifactRoot, "runs"));
  await ensureDirectory(path.join(runtimePaths.artifactRoot, "screenshots"));
  await ensureDirectory(runtimePaths.storageRoot);
  if (!app.isPackaged) return;
  const current = await readdir(runtimePaths.macrosRoot).catch(() => [] as string[]);
  if (current.length === 0) {
    await cp(runtimePaths.seedMacrosPath, runtimePaths.macrosRoot, { recursive: true, force: false });
  }
}

function sendRunEvent(payload: unknown): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("spectra:run-event", payload);
  }
}


function sendLibraryEvent(channel: string, payload: unknown): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

async function broadcastLibraryChanged(): Promise<void> {
  if (!libraryService) return;
  sendLibraryEvent("spectra:library-changed", {
    macros: await libraryService.list(),
    sessions: await libraryService.recentSessions()
  });
}

function handleRecorderImported(result: RecorderImportResult): void {
  sendLibraryEvent("spectra:recorder-imported", {
    summary: result.summary,
    session: result.session
  });
  void broadcastLibraryChanged();
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 920,
    minWidth: 1120,
    minHeight: 740,
    backgroundColor: "#111214",
    icon: path.join(runtimePaths.appRoot, "apps", "desktop", "assets", "icon.ico"),
    show: false,
    title: "Spectra",
    webPreferences: {
      preload: runtimePaths.preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.setMenuBarVisibility(false);
  void mainWindow.loadFile(runtimePaths.rendererPath);

  mainWindow.once("ready-to-show", () => mainWindow?.show());
  mainWindow.webContents.on("render-process-gone", (_event, details) => {
    console.error("Spectra renderer stopped", details);
    if (mainWindow && !mainWindow.isDestroyed()) {
      void dialog.showMessageBox(mainWindow, {
        type: "error",
        title: "Spectra yeniden başlatılmalı",
        message: "Arayüz işlemi beklenmedik şekilde kapandı.",
        detail: "Uygulamayı güvenli şekilde yeniden yüklemek için Tamam'a basın. Makro dosyalarınız etkilenmez.",
        buttons: ["Tamam"]
      }).then(() => mainWindow?.reload());
    }
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

async function chooseMacro(): Promise<MacroSummary | null> {
  const options: OpenDialogOptions = {
    title: "Spectra makrosu seç",
    properties: ["openFile"],
    filters: [
      { name: "Spectra Macro", extensions: ["json"] },
      { name: "Tüm Dosyalar", extensions: ["*"] }
    ]
  };
  const result = mainWindow
    ? await dialog.showOpenDialog(mainWindow, options)
    : await dialog.showOpenDialog(options);
  const selectedPath = result.filePaths[0];
  return result.canceled || !selectedPath ? null : readMacroSummary(selectedPath);
}

async function loadDemoMacro(): Promise<MacroSummary> {
  return readMacroSummary(path.join(runtimePaths.macrosRoot, "workflow-demo.json"));
}

async function saveMacro(request: SaveMacroRequest): Promise<MacroSummary | null> {
  const macro = validateMacro(request.macro);
  let targetPath = request.currentPath ? path.resolve(request.currentPath) : undefined;

  if (!targetPath || request.saveAs) {
    const suggestedName = `${sanitizeFileName(macro.name)}.json`;
    const options: SaveDialogOptions = {
      title: "Spectra makrosunu kaydet",
      defaultPath: targetPath ?? path.join(runtimePaths.macrosRoot, suggestedName),
      filters: [{ name: "Spectra Macro", extensions: ["json"] }]
    };
    const result = mainWindow
      ? await dialog.showSaveDialog(mainWindow, options)
      : await dialog.showSaveDialog(options);
    if (result.canceled || !result.filePath) return null;
    targetPath = result.filePath;
  }

  await writeFile(targetPath, `${JSON.stringify(macro, null, 2)}\n`, "utf8");
  return createMacroSummary(targetPath, macro);
}

function finishRun(runId: string): void {
  if (activeRun?.runId === runId) activeRun = null;
}

function startWorker(request: RunRequest): { accepted: true; runId: string } {
  if (activeRun) throw new Error("Başka bir makro hâlen çalışıyor.");
  if (!request.macroPath) throw new Error("Çalıştırılacak makro dosyası belirtilmedi.");

  const runId = randomUUID();
  const workerPath = runtimePaths.workerPath;
  const worker = fork(
    workerPath,
    [request.macroPath, JSON.stringify({ ...(request.options ?? {}), artifactRoot: runtimePaths.artifactRoot })],
    {
      cwd: runtimePaths.dataRoot,
      env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
      stdio: ["ignore", "ignore", "ignore", "ipc"]
    }
  );

  activeRun = {
    runId,
    worker,
    macroPath: request.macroPath,
    terminalEventReceived: false
  };

  sendRunEvent({ type: "state", state: "running", runId });

  worker.on("message", (rawMessage: WorkerEnvelope) => {
    if (!activeRun || activeRun.runId !== runId) return;

    if (rawMessage.type === "log") {
      sendRunEvent({ type: "log", runId, entry: rawMessage.entry });
      return;
    }

    if (rawMessage.type === "debug") {
      sendRunEvent({ ...rawMessage, type: "debug", runId });
      return;
    }

    if (rawMessage.type === "complete") {
      activeRun.terminalEventReceived = true;
      sendRunEvent({ type: "complete", runId, result: rawMessage.result });
      finishRun(runId);
      return;
    }

    if (rawMessage.type === "error") {
      activeRun.terminalEventReceived = true;
      sendRunEvent({
        type: "error",
        runId,
        message: rawMessage.message ?? "Runner bilinmeyen bir hata verdi."
      });
      finishRun(runId);
    }
  });

  worker.on("error", (error) => {
    if (activeRun?.runId !== runId) return;
    activeRun.terminalEventReceived = true;
    sendRunEvent({ type: "error", runId, message: error.message });
    finishRun(runId);
  });

  worker.on("exit", (code, signal) => {
    if (activeRun?.runId !== runId) return;
    if (!activeRun.terminalEventReceived) {
      sendRunEvent({
        type: "error",
        runId,
        message: `Runner beklenmedik şekilde kapandı (kod: ${code ?? "—"}, sinyal: ${signal ?? "—"}).`
      });
    }
    finishRun(runId);
  });

  return { accepted: true, runId };
}

function stopWorker(): { requested: boolean } {
  if (!activeRun) return { requested: false };

  const run = activeRun;
  sendRunEvent({ type: "state", state: "stopping", runId: run.runId });
  run.worker.send?.({ type: "stop" });

  const forceStopTimer = setTimeout(() => {
    if (activeRun?.runId === run.runId && !run.worker.killed) run.worker.kill("SIGTERM");
  }, 3_000);
  forceStopTimer.unref();

  return { requested: true };
}

function sendDebugCommand(message: { type: string; label?: string }): { requested: boolean } {
  if (!activeRun) return { requested: false };
  activeRun.worker.send?.(message);
  return { requested: true };
}

async function listRunHistory(): Promise<RunHistoryItem[]> {
  const runsDirectory = path.join(runtimePaths.artifactRoot, "runs");
  await ensureDirectory(runsDirectory);
  const names = await readdir(runsDirectory);
  const items: RunHistoryItem[] = [];
  for (const name of names.filter((entry) => entry.toLowerCase().endsWith(".json"))) {
    const reportPath = path.join(runsDirectory, name);
    try {
      const [raw, fileStat] = await Promise.all([readFile(reportPath, "utf8"), stat(reportPath)]);
      const parsed = JSON.parse(raw) as {
        macroName?: unknown; status?: unknown; startedAt?: unknown; endedAt?: unknown; durationMs?: unknown;
        commands?: Array<{ status?: unknown; screenshotPath?: unknown }>;
      };
      const status = ["success", "failed", "stopped"].includes(String(parsed.status))
        ? (String(parsed.status) as "success" | "failed" | "stopped") : "unknown";
      const commands = Array.isArray(parsed.commands) ? parsed.commands : [];
      items.push({
        reportPath, fileName: name,
        macroName: typeof parsed.macroName === "string" ? parsed.macroName : name,
        status,
        startedAt: typeof parsed.startedAt === "string" ? parsed.startedAt : fileStat.birthtime.toISOString(),
        endedAt: typeof parsed.endedAt === "string" ? parsed.endedAt : fileStat.mtime.toISOString(),
        durationMs: typeof parsed.durationMs === "number" ? parsed.durationMs : 0,
        failedCommands: commands.filter((command) => command.status === "failed").length,
        screenshotCount: commands.filter((command) => typeof command.screenshotPath === "string").length,
        modifiedAt: fileStat.mtime.toISOString()
      });
    } catch { /* bozuk raporlar listeyi engellemez */ }
  }
  return items.sort((left, right) => right.modifiedAt.localeCompare(left.modifiedAt)).slice(0, 30);
}

async function openRunReport(reportPath: string): Promise<void> {
  const runsDirectory = path.resolve(runtimePaths.artifactRoot, "runs");
  const resolved = path.resolve(reportPath);
  if (!resolved.startsWith(`${runsDirectory}${path.sep}`)) throw new Error("Yalnızca Spectra çalışma raporları açılabilir.");
  const error = await shell.openPath(resolved);
  if (error) throw new Error(error);
}

async function openArtifactFolder(kind: "runs" | "screenshots"): Promise<void> {
  const target = path.join(runtimePaths.artifactRoot, kind);
  await ensureDirectory(target);
  const error = await shell.openPath(target);
  if (error) throw new Error(error);
}


async function chooseBackupDestination(): Promise<string | null> {
  const options: SaveDialogOptions = {
    title: "Spectra yedeğini kaydet",
    defaultPath: path.join(app.getPath("documents"), `Spectra-Backup-${new Date().toISOString().slice(0, 10)}.spectra-backup`),
    filters: [{ name: "Spectra Backup", extensions: ["spectra-backup"] }]
  };
  const result = mainWindow
    ? await dialog.showSaveDialog(mainWindow, options)
    : await dialog.showSaveDialog(options);
  return result.canceled || !result.filePath ? null : result.filePath;
}

async function chooseBackupSource(): Promise<string | null> {
  const options: OpenDialogOptions = {
    title: "Spectra yedeğini geri yükle",
    properties: ["openFile"],
    filters: [{ name: "Spectra Backup", extensions: ["spectra-backup"] }]
  };
  const result = mainWindow
    ? await dialog.showOpenDialog(mainWindow, options)
    : await dialog.showOpenDialog(options);
  return result.canceled || !result.filePaths[0] ? null : result.filePaths[0];
}

async function createUserBackup(): Promise<null | { filePath: string; macroCount: number; sizeBytes: number }> {
  const outputPath = await chooseBackupDestination();
  if (!outputPath) return null;
  return createBackup({
    outputPath,
    appVersion: app.getVersion(),
    macrosRoot: runtimePaths.macrosRoot,
    sessionsPath: libraryService.sessionsPath,
    settings: settingsService.get()
  });
}

async function restoreUserBackup(): Promise<null | { macroCount: number; sourceVersion: string }> {
  const inputPath = await chooseBackupSource();
  if (!inputPath) return null;
  const restored = await restoreBackup({
    inputPath,
    macrosRoot: runtimePaths.macrosRoot,
    sessionsPath: libraryService.sessionsPath
  });
  await settingsService.save(restored.settings);
  await broadcastLibraryChanged();
  return { macroCount: restored.macroCount, sourceVersion: restored.sourceVersion };
}

async function cleanupNow(): Promise<CleanupResult> {
  return cleanupArtifacts(runtimePaths.artifactRoot, settingsService.get());
}

async function openDataFolder(): Promise<void> {
  await ensureDirectory(runtimePaths.dataRoot);
  const error = await shell.openPath(runtimePaths.dataRoot);
  if (error) throw new Error(error);
}

async function exportDiagnostics(): Promise<null | { filePath: string; healthy: boolean }> {
  const options: SaveDialogOptions = {
    title: "Spectra tanılama raporunu kaydet",
    defaultPath: path.join(app.getPath("documents"), `Spectra-Diagnostics-${new Date().toISOString().slice(0, 10)}.json`),
    filters: [{ name: "JSON", extensions: ["json"] }]
  };
  const result = mainWindow
    ? await dialog.showSaveDialog(mainWindow, options)
    : await dialog.showSaveDialog(options);
  if (result.canceled || !result.filePath) return null;
  const [macros, runs] = await Promise.all([libraryService.list(), listRunHistory()]);
  const report = await createDiagnosticsReport({
    version: app.getVersion(),
    packaged: app.isPackaged,
    portable: Boolean(process.env.PORTABLE_EXECUTABLE_DIR),
    platform: process.platform,
    arch: process.arch,
    dataRoot: runtimePaths.dataRoot,
    recorderPath: runtimePaths.recorderPath,
    macrosRoot: runtimePaths.macrosRoot,
    artifactRoot: runtimePaths.artifactRoot,
    bridge: {
      online: recorderBridge.status.online,
      port: recorderBridge.status.port,
      url: recorderBridge.status.url
    },
    settings: settingsService.get() as unknown as Record<string, unknown>,
    macroCount: macros.length,
    recentRunCount: runs.length
  });
  await writeFile(result.filePath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  return { filePath: result.filePath, healthy: Boolean(report.healthy) };
}

function registerIpcHandlers(): void {
  ipcMain.handle("spectra:get-app-info", () => ({
    name: "Spectra",
    version: app.getVersion(),
    projectRoot: runtimePaths.dataRoot,
    dataRoot: runtimePaths.dataRoot,
    isPackaged: app.isPackaged,
    isPortable: Boolean(process.env.PORTABLE_EXECUTABLE_DIR),
    isRunning: activeRun !== null,
    recorderPath: runtimePaths.recorderPath,
    macrosPath: runtimePaths.macrosRoot,
    artifactPath: runtimePaths.artifactRoot,
    bridge: recorderBridge?.status ?? { online: false, port: null, url: null, startedAt: null }
  }));
  ipcMain.handle("spectra:select-macro", chooseMacro);
  ipcMain.handle("spectra:list-library", () => libraryService.list());
  ipcMain.handle("spectra:get-recorder-sessions", () => libraryService.recentSessions());
  ipcMain.handle("spectra:get-bridge-status", () => recorderBridge.status);
  ipcMain.handle("spectra:refresh-library", async () => ({
    macros: await libraryService.list(),
    sessions: await libraryService.recentSessions()
  }));
  ipcMain.handle("spectra:open-macros-folder", async () => {
    await ensureDirectory(runtimePaths.macrosRoot);
    const error = await shell.openPath(runtimePaths.macrosRoot);
    if (error) throw new Error(error);
  });
  ipcMain.handle("spectra:load-demo", loadDemoMacro);
  ipcMain.handle("spectra:read-macro", (_event, filePath: string) =>
    readMacroSummary(filePath)
  );
  ipcMain.handle("spectra:save-macro", (_event, request: SaveMacroRequest) =>
    saveMacro(request)
  );
  ipcMain.handle("spectra:run-macro", (_event, request: RunRequest) => startWorker(request));
  ipcMain.handle("spectra:stop-macro", stopWorker);
  ipcMain.handle("spectra:debug-command", (_event, message: { type: string; label?: string }) => sendDebugCommand(message));
  ipcMain.handle("spectra:list-run-history", listRunHistory);
  ipcMain.handle("spectra:open-run-report", (_event, reportPath: string) => openRunReport(reportPath));
  ipcMain.handle("spectra:open-recorder-folder", async () => {
    const error = await shell.openPath(runtimePaths.recorderPath);
    if (error) throw new Error(error);
  });
  ipcMain.handle(
    "spectra:open-artifacts",
    (_event, kind: "runs" | "screenshots") => openArtifactFolder(kind)
  );
  ipcMain.handle("spectra:get-settings", () => settingsService.get());
  ipcMain.handle("spectra:save-settings", (_event, value: unknown) => settingsService.save(value));
  ipcMain.handle("spectra:create-backup", createUserBackup);
  ipcMain.handle("spectra:restore-backup", restoreUserBackup);
  ipcMain.handle("spectra:cleanup-now", cleanupNow);
  ipcMain.handle("spectra:open-data-folder", openDataFolder);
  ipcMain.handle("spectra:export-diagnostics", exportDiagnostics);
  ipcMain.handle("spectra:get-release-info", () => ({
    version: app.getVersion(),
    packaged: app.isPackaged,
    portable: Boolean(process.env.PORTABLE_EXECUTABLE_DIR),
    platform: process.platform,
    arch: process.arch,
    dataRoot: runtimePaths.dataRoot,
    recorderPath: runtimePaths.recorderPath
  }));
}

process.on("uncaughtException", (error) => {
  console.error("Spectra uncaught exception", error);
});
process.on("unhandledRejection", (reason) => {
  console.error("Spectra unhandled rejection", reason);
});

app.setAppUserModelId("com.spectra.rpa");
registerIpcHandlers();

app.whenReady().then(async () => {
  runtimePaths = resolveRuntimePaths();
  await seedPackagedData();
  settingsService = new SettingsService(runtimePaths.storageRoot);
  const settings = await settingsService.initialize();
  libraryService = new MacroLibraryService(runtimePaths.dataRoot, () => { void broadcastLibraryChanged(); });
  await libraryService.initialize();
  recorderBridge = new RecorderBridgeServer({
    version: app.getVersion(),
    importRecording: (request, port) => libraryService.importRecording(request, port),
    onImported: handleRecorderImported
  });
  try {
    await recorderBridge.start();
  } catch (error) {
    console.error(error);
  }
  if (settings.autoCleanup) {
    void cleanupArtifacts(runtimePaths.artifactRoot, settings).catch((error) => console.error(error));
  }
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("before-quit", () => {
  activeRun?.worker.send?.({ type: "stop" });
  libraryService?.close();
  void recorderBridge?.stop();
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
