import type {
  DebugCommandContext,
  DebugFailureAction,
  DebugFailureContext,
  DebugRuntimeBinding,
  RunnerDebugController
} from "../../../packages/automation-engine/src/index.js";
import type { MacroVariable } from "../../../packages/macro-schema/src/index.js";

export interface WorkerDebugOptions {
  enabled?: boolean;
  pauseOnStart?: boolean;
  breakpoints?: string[];
  startCommandId?: string;
}

export interface WorkerControlMessage {
  type?: string;
  action?: string;
  label?: string;
}

type SendFn = (message: unknown) => void;
type ResumeAction = "resume" | "step" | "stop";

export class DesktopDebugController implements RunnerDebugController {
  private readonly enabled: boolean;
  private readonly breakpoints: Set<string>;
  private pauseRequested: boolean;
  private pauseAfterOne = false;
  private commandResolver: ((action: ResumeAction) => void) | undefined;
  private failureResolver: ((action: DebugFailureAction) => void) | undefined;
  private binding: DebugRuntimeBinding | undefined;
  private current: DebugCommandContext | undefined;
  private stopped = false;

  constructor(
    private readonly send: SendFn,
    options: WorkerDebugOptions,
    private readonly abortController: AbortController
  ) {
    this.enabled = Boolean(options.enabled);
    this.pauseRequested = Boolean(options.enabled && options.pauseOnStart);
    this.breakpoints = new Set(options.breakpoints ?? []);
  }

  handleMessage(message: WorkerControlMessage): void {
    if (!message || typeof message !== "object") return;
    if (message.type === "debug:pause") {
      if (!this.enabled || this.stopped) return;
      this.pauseRequested = true;
      this.send({ type: "debug", event: "pause-requested" });
      return;
    }
    if (message.type === "debug:resume") {
      if (!this.enabled || this.stopped) return;
      this.pauseRequested = false;
      this.pauseAfterOne = false;
      this.commandResolver?.("resume");
      this.commandResolver = undefined;
      return;
    }
    if (message.type === "debug:step") {
      if (!this.enabled || this.stopped) return;
      this.pauseRequested = false;
      this.pauseAfterOne = true;
      this.commandResolver?.("step");
      this.commandResolver = undefined;
      return;
    }
    if (message.type === "debug:retry") {
      this.failureResolver?.("retry");
      this.failureResolver = undefined;
      return;
    }
    if (message.type === "debug:continue") {
      this.failureResolver?.("continue");
      this.failureResolver = undefined;
      return;
    }
    if (message.type === "debug:stop") {
      this.stop();
      return;
    }
    if (message.type === "debug:capture") void this.capture(message.label);
  }

  async beforeCommand(context: DebugCommandContext): Promise<void> {
    this.current = context;
    const summary = {
      macroName: context.macroName,
      commandId: context.commandId,
      displayId: context.displayId,
      commandIndex: context.commandIndex,
      command: context.command.command,
      description: context.command.description ?? "",
      prefix: context.prefix
    };
    this.send({ type: "debug", event: "current", context: summary, variables: context.variables });
    if (!this.enabled || this.stopped) return;

    const hasBreakpoint = this.breakpoints.has(context.displayId) || this.breakpoints.has(context.commandId);
    const shouldPause = this.pauseRequested || this.pauseAfterOne || hasBreakpoint;
    if (!shouldPause) return;

    const reason = this.pauseAfterOne ? "step" : hasBreakpoint ? "breakpoint" : "manual";
    this.pauseAfterOne = false;
    this.pauseRequested = true;
    this.send({ type: "debug", event: "paused", reason, context: summary, variables: context.variables });
    const action = await new Promise<ResumeAction>((resolve) => { this.commandResolver = resolve; });
    if (action === "stop" || this.stopped) throw new Error("Makro kullanıcı tarafından durduruldu.");
    this.pauseRequested = false;
    this.send({ type: "debug", event: "running", mode: action });
  }

  async onCommandFailure(context: DebugFailureContext): Promise<DebugFailureAction> {
    if (!this.enabled || this.stopped) return "stop";
    this.send({
      type: "debug",
      event: "failure",
      context: {
        macroName: context.macroName,
        commandId: context.commandId,
        displayId: context.displayId,
        commandIndex: context.commandIndex,
        command: context.command.command,
        description: context.command.description ?? "",
        prefix: context.prefix
      },
      variables: context.variables,
      error: context.error,
      attempts: context.attempts,
      screenshotPath: context.screenshotPath
    });
    const action = await new Promise<DebugFailureAction>((resolve) => { this.failureResolver = resolve; });
    if (this.stopped) return "stop";
    this.send({ type: "debug", event: "failure-resolved", action });
    return action;
  }

  onVariables(variables: Record<string, MacroVariable>): void {
    this.send({ type: "debug", event: "variables", variables });
  }

  attachRuntime(binding: DebugRuntimeBinding): void { this.binding = binding; }
  detachRuntime(): void { this.binding = undefined; }

  stop(): void {
    if (this.stopped) return;
    this.stopped = true;
    this.abortController.abort();
    this.commandResolver?.("stop");
    this.failureResolver?.("stop");
    this.commandResolver = undefined;
    this.failureResolver = undefined;
    this.send({ type: "debug", event: "stopped" });
  }

  private async capture(label?: string): Promise<void> {
    if (!this.binding) {
      this.send({ type: "debug", event: "capture-error", message: "Tarayıcı henüz ekran görüntüsü almaya hazır değil." });
      return;
    }
    try {
      const fallback = this.current?.displayId ?? "debug";
      const screenshotPath = await this.binding.captureScreenshot(label?.trim() || fallback);
      this.send({ type: "debug", event: "screenshot", screenshotPath, commandId: this.current?.displayId ?? null, capturedAt: new Date().toISOString() });
    } catch (error) {
      this.send({ type: "debug", event: "capture-error", message: error instanceof Error ? error.message : String(error) });
    }
  }
}
