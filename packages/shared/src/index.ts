import { mkdir } from "node:fs/promises";
import path from "node:path";

export type LogLevel = "info" | "success" | "warn" | "error";

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  commandId?: string;
}

export type LogListener = (entry: LogEntry) => void;

export class SpectraLogger {
  constructor(private readonly listener?: LogListener) {}

  log(level: LogLevel, message: string, commandId?: string): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      ...(commandId ? { commandId } : {})
    };

    const labels: Record<LogLevel, string> = {
      info: "INFO",
      success: "OK",
      warn: "WARN",
      error: "ERROR"
    };

    const commandPart = commandId ? ` [${commandId}]` : "";
    console.log(`[${labels[level]}]${commandPart} ${message}`);
    this.listener?.(entry);
  }

  info(message: string, commandId?: string): void {
    this.log("info", message, commandId);
  }

  success(message: string, commandId?: string): void {
    this.log("success", message, commandId);
  }

  warn(message: string, commandId?: string): void {
    this.log("warn", message, commandId);
  }

  error(message: string, commandId?: string): void {
    this.log("error", message, commandId);
  }
}

export function interpolate(
  input: string,
  variables: Record<string, string | number | boolean>
): string {
  return input.replace(/\$\{([^}]+)\}/g, (fullMatch, rawKey: string) => {
    const key = rawKey.trim();

    if (key.startsWith("ENV:")) {
      const envKey = key.slice(4);
      return process.env[envKey] ?? fullMatch;
    }

    const value = variables[key];
    return value === undefined ? fullMatch : String(value);
  });
}

export function sanitizeFileName(value: string): string {
  return value
    .trim()
    .replace(/[^a-zA-Z0-9-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || "spectra-run";
}

export async function ensureDirectory(directoryPath: string): Promise<void> {
  await mkdir(directoryPath, { recursive: true });
}

export function resolveArtifactRoot(customRoot?: string): string {
  return path.resolve(customRoot ?? "artifacts");
}
