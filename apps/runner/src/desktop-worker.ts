import { runMacroFile, type RunnerOverrides } from "../../../packages/automation-engine/src/index.js";
import { DesktopDebugController, type WorkerControlMessage, type WorkerDebugOptions } from "./debug-controller.js";

interface WorkerStartOptions {
  headless?: boolean;
  slowMo?: number;
  defaultTimeout?: number;
  browserChannel?: "chrome" | "msedge" | "chromium";
  variables?: Record<string, string | number | boolean>;
  artifactRoot?: string;
  debug?: WorkerDebugOptions;
}

function send(message: unknown): void { if (process.send) process.send(message); }
function parseOptions(raw: string | undefined): WorkerStartOptions {
  if (!raw) return {};
  const parsed = JSON.parse(raw) as unknown;
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error("Runner ayarları geçerli bir nesne olmalıdır.");
  return parsed as WorkerStartOptions;
}

async function main(): Promise<void> {
  const macroPath = process.argv[2];
  if (!macroPath) throw new Error("Çalıştırılacak makro dosyası belirtilmedi.");
  const options = parseOptions(process.argv[3]);
  const abortController = new AbortController();
  const debugController = new DesktopDebugController(send, options.debug ?? {}, abortController);

  process.on("message", (message: WorkerControlMessage) => {
    if (message?.type === "stop") { debugController.stop(); return; }
    debugController.handleMessage(message);
  });

  const overrides: RunnerOverrides = {
    ...(options.headless !== undefined ? { headless: options.headless } : {}),
    ...(options.slowMo !== undefined ? { slowMo: options.slowMo } : {}),
    ...(options.defaultTimeout !== undefined ? { defaultTimeout: options.defaultTimeout } : {}),
    ...(options.browserChannel ? { browserChannel: options.browserChannel } : {}),
    ...(options.variables ? { variables: options.variables } : {}),
    ...(options.artifactRoot ? { artifactRoot: options.artifactRoot } : {}),
    signal: abortController.signal,
    ...(options.debug?.enabled ? { debugController } : {}),
    ...(options.debug?.startCommandId ? { startCommandId: options.debug.startCommandId } : {}),
    logListener: (entry) => send({ type: "log", entry })
  };
  const result = await runMacroFile(macroPath, overrides);
  send({ type: "complete", result });
}

main().catch((error: unknown) => {
  send({ type: "error", message: error instanceof Error ? error.message : String(error) });
  process.exitCode = 1;
}).finally(() => { setTimeout(() => process.exit(process.exitCode ?? 0), 10).unref(); });
